/**
 * The unified parser contract and base class.
 *
 * Every site parser extends {@link Parser} and overrides a small, well-defined
 * set of methods (`getChapterUrls`, `findContent`, and optional metadata,
 * cleanup, and error-handling hooks).
 *
 * See ADR-0002.
 */
import { resolveUrl, type ChapterLink } from "../util/dom";
import { util } from "./util";
import { HttpClient, type WrapOptions, type WrappedResponse } from "./http-client";
import {
    ImageCollector,
    VariableSizeImageCollector,
    makeParserPreferences,
    type ParserPreferences,
} from "./image-collector";
import { ChapterEpubItem, EpubItemSupplier, EpubMetaInfo } from "./epub-items";
import type { EpubItem } from "./epub-items";
import { ChapterUrlsUI, CoverImageUI, ErrorLog, Imgur, ProgressBar, UIText, main } from "./runtime";
import { peekParserServices } from "./services-context";

/**
 * The selectors that name the page's cover image, in order of confidence.
 *
 * These are the conventions sites use to point at their own cover: the Open
 * Graph image, the Twitter card image, and the `link` element some sites
 * still use. The content element's first image is the fallback, and it is not
 * in this list, because it is a guess rather than a statement.
 */
const COVER_IMAGE_SELECTORS = [
    'meta[property="og:image"]',
    'meta[name="og:image"]',
    'meta[name="twitter:image"]',
    'meta[property="twitter:image"]',
    'link[rel="image_src"]',
];

/** The chapter object a parser produces and the EPUB pipeline consumes. */
export interface WebPage {
    /** The absolute URL of the chapter. */
    sourceUrl: string;
    /** The chapter's title, as it should appear in the book. */
    title?: string;
    /** The arc the chapter starts, if any. */
    newArc?: unknown;
    /**
     * Whether the chapter should be included by default.
     *
     * `false` marks a locked or paywalled chapter: it appears unchecked in
     * the UI, so a run does not fail on it, but the user can still select it.
     */
    isIncludeable?: boolean;
    /** The fetched DOM, once the chapter has been loaded. */
    rawDom?: Document | null;
    /** The failure, if the chapter could not be loaded. */
    error?: Error | null;
    /** The next and previous chapter URLs, for the "remove navigation links" step. */
    nextPrevChapters?: Set<string>;
    /** Extra data a parser wants to carry through to the EPUB stage. */
    data?: Record<string, unknown>;
}

/** A chapter as handled by site parsers and the EPUB pipeline. */
export interface Chapter {
    /** The chapter's absolute URL. */
    sourceUrl: string;
    /** The chapter's title. */
    title?: string;
    /** The arc the chapter starts, if any. */
    newArc?: unknown;
    /** Whether the chapter is included by default. */
    isIncludeable?: boolean;
    /** The chapter's DOM, once fetched. */
    rawDom?: Document | null;
    /** The failure, if the chapter could not be fetched. */
    error?: Error | null;
    /** The "next" and "previous" chapter URLs. */
    nextPrevChapters?: Set<string>;
    /** The parser that will fetch this chapter. */
    parser?: Parser;
    /** The chapter's row in the chapter table. */
    row?: unknown;
    /** The index of the chapter. */
    index?: number;
}

/** The progress reporter the TOC helpers call. */
export interface TocProgress {
    /** Report the chapters found so far. */
    showTocProgress(chapters: ChapterLink[]): void;
}

/**
 * A progress reporter that records nothing.
 *
 * Parsers often dereference the reporter they are given without a guard.
 * The runtime supplies a real reporter when available; this fallback keeps
 * missing-reporter callers from throwing halfway through listing chapters.
 */
export const NULL_TOC_PROGRESS: TocProgress = {
    showTocProgress: () => undefined,
};

/**
 * Build a parser's chapter list, with a reporter that is always present.
 *
 * This is the supported way for runtime callers to ask a parser for its
 * chapter list.
 *
 * @param parser The parser to ask.
 * @param dom The table-of-contents page.
 * @param chapterUrlsUI The reporter, if the caller has one.
 * @returns The chapters.
 */
export async function listChapterUrls<T extends ChapterLink>(
    parser: Parser,
    dom: Document,
    chapterUrlsUI?: TocProgress,
): Promise<T[]> {
    return ((await parser.getChapterUrls(dom, chapterUrlsUI ?? NULL_TOC_PROGRESS)) ?? []) as T[];
}

/** The minimal image collector service passed through {@link ParserServices}. */
export interface ImageCollectorService {
    /** Add an image to the collection. */
    addImage(url: string, context?: { isCover?: boolean }): Promise<void>;
    /** The images collected so far. */
    readonly images: Map<string, unknown>;
}

/** The services a parser may use. */
export interface ParserServices {
    /** Fetch a page and parse it as HTML. */
    fetchHtml(
        url: string,
        options?: { signal?: AbortSignal },
    ): Promise<{ dom: Document; url: string }>;
    /** Fetch a JSON body. */
    fetchJson(url: string, options?: { signal?: AbortSignal }): Promise<{ json: unknown }>;
    /** The utility functions. */
    util: ParserUtilities;
    /** The image collector. */
    imageCollector: ImageCollectorService;
    /** Report progress to the UI. */
    progress?: TocProgress;
    /** The user's preferences. */
    preferences?: unknown;
}

/** The utility functions a parser may call through services. */
export interface ParserUtilities {
    hyperlinksToChapterList(element: Element): ChapterLink[];
    hyperLinkToChapter(anchor: Element): ChapterLink | null;
    removeChildElementsMatchingSelector(element: Element, selector: string): void;
    removeElements(nodes: ArrayLike<Element> | null | undefined): void;
    removeComments(node: Node): void;
    removeUnwantedWordpressElements(element: Element): void;
    removeShareLinkElements(element: Element): void;
    removeEmptyDivElements(element: Element): void;
    removeLeadingWhiteSpace(element: Element): void;
    removeTrailingWhiteSpace(element: Element): void;
    moveChildElements(source: Element, target: Element): void;
    getFirstImgSrc(dom: Document, containerSelector: string): string | null;
    convertPreTagToPTags(dom: Document, preElement: Element, delimiter?: string): void;
    normalizeUrlForCompare(url: string): string;
    safeForFileName(title: string, maxLength?: number): string;
    isNullOrEmpty(value: string | null | undefined): boolean;
}

/** The parser state carried between listing chapters and building content. */
export class ParserState {
    /** The chapters to fetch, keyed by URL. */
    webPages = new Map<string, Chapter>();
    /** The URL of the table of contents. */
    chapterListUrl: string | null = null;
    /** The first page's DOM. */
    firstPageDom: Document | null = null;

    /**
     * Set the chapters to fetch.
     *
     * Each chapter records the URLs of its neighbours, so that the "remove
     * the next and previous chapter links" step can find them.
     */
    setPagesToFetch(urls: Chapter[]): void {
        let nextPrevChapters = new Set<string>();
        this.webPages = new Map();
        for (let i = 0; i < urls.length; ++i) {
            const page = urls[i] as Chapter;
            if (i < urls.length - 1) {
                nextPrevChapters.add(util.normalizeUrlForCompare(urls[i + 1]?.sourceUrl ?? ""));
            }
            page.nextPrevChapters = nextPrevChapters;
            this.webPages.set(page.sourceUrl, page);
            nextPrevChapters = new Set<string>();
            nextPrevChapters.add(util.normalizeUrlForCompare(page.sourceUrl));
        }
    }
}

/**
 * The base class every parser extends.
 */
export class Parser {
    /** The class name used for constructed content. */
    static readonly WEB_TO_EPUB_CLASS_NAME = "webToEpubContent";

    /**
     * The minimum delay between HTTP requests, in milliseconds.
     *
     * Raise this for heavily rate-limited or Cloudflare-protected sites.
     */
    minimumThrottle = 500;

    /**
     * The number of concurrent chapter fetches.
     *
     * This must stay at 1. Concurrent fetching gets users rate-limited.
     */
    maxSimultanousFetchSize = 1;

    /** The services this parser uses. */
    protected readonly services: ParserServices;

    /** Whether explicit services were supplied to the constructor. */
    readonly #hasExplicitServices: boolean;

    /** The signal that aborts an in-flight download. */
    signal?: AbortSignal;

    /** The URL of the story the parser was chosen for. */
    storyUrl?: string;

    /** The parser's state. */
    state: ParserState = new ParserState();

    /** The image collector. */
    imageCollector: ImageCollector;

    /** The user's preferences. */
    userPreferences: ParserPreferences = makeParserPreferences();

    /** Whether this parser supplies information page nodes. */
    #getInformationNodesFn(): ((dom: Document) => Node[]) | undefined {
        const fn = (this as { getInformationEpubItemChildNodes?: (dom: Document) => Node[] })
            .getInformationEpubItemChildNodes;
        return typeof fn === "function" ? fn : undefined;
    }

    /** Optional hook lookup for removing chapter-link parent wrappers. */
    #findParentNodeOfChapterLinkFn(): ((link: Element) => Element | null) | undefined {
        const fn = (
            this as { findParentNodeOfChapterLinkToRemoveAt?: (link: Element) => Element | null }
        ).findParentNodeOfChapterLinkToRemoveAt;
        return typeof fn === "function" ? fn : undefined;
    }

    constructor(servicesOrImageCollector?: ParserServices | ImageCollector) {
        const isServices =
            servicesOrImageCollector !== undefined &&
            typeof (servicesOrImageCollector as ParserServices).fetchHtml === "function";
        this.#hasExplicitServices = isServices;
        const services = isServices
            ? (servicesOrImageCollector as ParserServices)
            : peekParserServices();
        this.services = services ?? makeFallbackServices();

        this.imageCollector = isServices
            ? new ImageCollector()
            : ((servicesOrImageCollector as ImageCollector | undefined) ?? new ImageCollector());

        const preferences = this.services.preferences;
        if (isParserPreferences(preferences)) {
            this.onUserPreferencesUpdate(preferences);
        }

        this.#guardTocProgress();
    }

    /** Ensure callers that omit `chapterUrlsUI` still pass {@link NULL_TOC_PROGRESS}. */
    #guardTocProgress(): void {
        const original = this.getChapterUrls.bind(this);
        this.getChapterUrls = (dom, chapterUrlsUI) =>
            original(dom, chapterUrlsUI ?? NULL_TOC_PROGRESS);
    }

    /** The utility functions from services, for parsers that use them. */
    protected get util(): ParserUtilities {
        return this.services.util;
    }

    /** The image collector service from services. */
    protected get collector(): ImageCollectorService {
        return this.services.imageCollector;
    }

    /* ------------------------------------------------------------------
     * Core overrides
     * ------------------------------------------------------------------ */

    /** Extract the chapter list from the table of contents. */
    getChapterUrls(
        _dom: Document,
        _chapterUrlsUI?: TocProgress,
    ): Promise<Chapter[] | null | undefined> | Chapter[] | null | undefined {
        return [];
    }

    /** Find the element holding the chapter's content. */
    findContent(_dom: Document): Element | null {
        return null;
    }

    /** The story's title. */
    extractTitleImpl(dom: Document): Element | string | null | undefined {
        return Parser.extractTitleDefault(dom);
    }

    /** The story's title as a string, falling back to {@link extractTitleDefault}. */
    extractTitle(dom: Document): string {
        let title: Element | string | null | undefined = this.extractTitleImpl(dom);
        if (title === null || title === undefined) {
            title = Parser.extractTitleDefault(dom);
        }
        if (typeof title !== "string" && title.textContent !== undefined) {
            title = title.textContent;
        }
        return String(title).trim();
    }

    /** The default title extractor: the Open Graph title, or the document title. */
    static extractTitleDefault(dom: Document): string {
        const title = dom.querySelector("meta[property='og:title']");
        return title === null ? dom.title : (title.getAttribute("content") ?? dom.title);
    }

    /** The story's author. */
    extractAuthor(_dom?: Document): string | null | undefined {
        return "<unknown>";
    }

    /**
     * The story's language.
     *
     * The Open Graph locale comes first: sites that serve one language but
     * label the page in another set `og:locale` correctly.
     */
    extractLanguage(dom: Document): string | null | undefined {
        const locale = dom.querySelector("meta[property='og:locale']");
        if (locale !== null) {
            const content = locale.getAttribute("content");
            if (content) return content.substring(0, 2);
        }
        const html = dom.querySelector("html");
        const lang = html?.getAttribute("lang")?.trim() || "en";
        return lang.split("-")[0] || "en";
    }

    /** The story's subject. */
    extractSubject(_dom: Document): string | null | undefined {
        return "";
    }

    /**
     * The story's description.
     *
     * When the parser offers an information page, the description is that
     * page's text.
     */
    extractDescription(dom: Document): string | null | undefined {
        const infoDiv = document.createElement("div");
        if (this.#getInformationNodesFn() !== undefined) {
            this.populateInfoDiv(infoDiv, dom);
        }
        return blockText(infoDiv);
    }

    /** The story's publisher. */
    extractPublisher(dom: Document): string | null | undefined {
        const publisher = dom.querySelector("meta[property='og:site_name']");
        const content = publisher?.getAttribute("content")?.trim();
        if (content) return content;
        try {
            const url = new URL(dom.baseURI);
            return url.protocol === "http:" || url.protocol === "https:" ? url.hostname : "";
        } catch {
            return "";
        }
    }

    /** The story's publication date. */
    extractDatePublished(dom: Document): string | null | undefined {
        const published = dom.querySelector(
            "meta[property='article:published_time'], time[itemprop='datePublished']",
        );
        if (published === null) return null;
        return published.getAttribute("content") ?? published.getAttribute("datetime");
    }

    /**
     * The cover image URL.
     *
     * Checks Open Graph / Twitter card / `rel=image_src` metadata first, then
     * falls back to the first `<img>` in the content element.
     */
    findCoverImageUrl(dom: Document): string | null {
        if (dom === null || dom === undefined) return null;
        for (const selector of COVER_IMAGE_SELECTORS) {
            const element = dom.querySelector(selector);
            const source = element?.getAttribute("content") ?? element?.getAttribute("href");
            if (!source) continue;
            const resolved = resolveUrl(source, dom.baseURI);
            if (resolved) return resolved;
        }

        const content = this.findContent(dom);
        if (content === null) return null;
        const cover = content.querySelector("img");
        const source = cover?.getAttribute("src");
        if (!source) return null;
        return resolveUrl(source, dom.baseURI) ?? source;
    }

    /** The chapter's title, when it lives outside the content element. */
    findChapterTitle(_dom: Document, _webPage?: unknown): Element | string | null | undefined {
        return null;
    }

    /** Strip elements that do not belong in a chapter. */
    removeUnwantedElementsFromContentElement(element: Element): void {
        util.removeScriptableElements(element);
        util.removeComments(element);
        util.removeElements(element.querySelectorAll('noscript, input, [aria-hidden="true"]'));
        util.removeUnwantedWordpressElements(element);
        util.removeMicrosoftWordCrapElements(element);
        util.removeShareLinkElements(element);
        util.removeLeadingWhiteSpace(element);
    }

    /** A custom transformation applied to the content after extraction. */
    customRawDomToContentStep(_chapter: WebPage, _content: Element): void {
        // Overridden by parsers that need to reformat the content.
    }

    /** Whether the response represents a challenge or custom site failure. */
    isCustomError(_response: WrappedResponse): boolean {
        return false;
    }

    /** The custom response for a detected error. */
    setCustomErrorResponse(
        _url: string,
        _wrapOptions: WrapOptions,
        _checkedResponse: WrappedResponse,
    ): unknown {
        return undefined;
    }

    /** Whether an empty page should be treated as a 403. */
    isNoContentToError403AndContentNull(response: WrappedResponse | Document): boolean {
        if (!this.userPreferences.noContentToError403.value) return false;
        const dom = documentFromResponse(response);
        return dom === null ? false : this.findContent(dom) === null;
    }

    /** Modify the raw DOM before the content is extracted. */
    preprocessRawDom(_webPageDom: Document): void {
        // Overridden by parsers that need to reformat the raw page.
    }

    /** Clean up a node from the information page. */
    cleanInformationNode(_node: Element): void {
        // Overridden by parsers that need to.
    }

    /** The parser has been disabled (returns the refusal message, or null). */
    disabled(): string | (() => string) | null {
        return null;
    }

    /** Hook called when collection begins. */
    onStartCollecting(): void {
        // Overridden by parsers that need to.
    }

    /* ------------------------------------------------------------------
     * Stubs preserved for subclass `super` calls
     * ------------------------------------------------------------------ */

    /** Stub for subclasses calling `super.extractWrappingUrl`. */
    extractWrappingUrl(_element: Element): string | null {
        return null;
    }

    /** Stub for subclasses calling `super.isImageWrapperElement`. */
    isImageWrapperElement(_element: Element): boolean {
        return false;
    }

    /** Stub for subclasses calling `super.onResponseError`. */
    onResponseError(
        _url: string,
        _wrapOptions: unknown,
        _response: unknown,
        _errorMessage?: string,
    ): Promise<never> {
        return Promise.reject(new Error("The request failed."));
    }

    /** Stub for subclasses calling `super.setIndex`. */
    setIndex(_index: number): void {
        // Overridden by parsers that build their own EPUB items.
    }

    /* ------------------------------------------------------------------
     * State
     * ------------------------------------------------------------------ */

    /** Take over another parser's state. */
    copyState(otherParser: Parser): void {
        this.state = otherParser.state;
        this.imageCollector.copyState(otherParser.imageCollector);
        this.userPreferences = otherParser.userPreferences;
    }

    /** Set the chapters to fetch. */
    setPagesToFetch(urls: Chapter[]): void {
        this.state.setPagesToFetch(urls);
    }

    /** The chapters to fetch. */
    getPagesToFetch(): Map<string, Chapter> {
        return this.state.webPages;
    }

    /** Take the user's preferences into account. */
    onUserPreferencesUpdate(userPreferences: ParserPreferences): void {
        this.userPreferences = userPreferences;
        this.imageCollector.onUserPreferencesUpdate(userPreferences);
    }

    /** Refresh preferences from the parser's injected services. */
    refreshUserPreferences(): void {
        const preferences = this.services.preferences;
        if (isParserPreferences(preferences)) {
            this.onUserPreferencesUpdate(preferences);
        }
    }

    /* ------------------------------------------------------------------
     * Fetching & content processing
     * ------------------------------------------------------------------ */

    /** Fetch a chapter's DOM. */
    async fetchChapter(url: string): Promise<Document | null | undefined> {
        if (this.#hasExplicitServices && !this.userPreferences.noContentToError403.value) {
            const result = await this.services.fetchHtml(url, { signal: this.signal });
            return result.dom;
        }
        const fetchOptions = this.signal ? { signal: this.signal } : undefined;
        return (await HttpClient.wrapFetch(url, { parser: this, fetchOptions })).responseXML;
    }

    /** Turn a chapter's DOM into the content element that will be packed. */
    extractChapterContent(dom: Document, chapter: WebPage): Element | null {
        const webPage = chapter as Chapter;
        webPage.rawDom = dom;
        this.preprocessRawDom(dom);
        this.removeUnusedElementsToReduceMemoryConsumption(dom);
        return this.convertRawDomToContent(webPage);
    }

    /** Turn a chapter's raw DOM into its cleaned content element. */
    convertRawDomToContent(webPage: Chapter): Element | null {
        const rawDom = webPage.rawDom;
        if (!rawDom) return null;
        const content = this.findContent(rawDom);
        if (!content) return null;

        this.customRawDomToContentStep(webPage as WebPage, content);
        util.decodeCloudflareProtectedEmails(content);
        if (this.userPreferences.removeNextAndPreviousChapterHyperlinks.value) {
            this.removeNextAndPreviousChapterHyperlinks(webPage, content);
        }
        this.removeUnwantedElementsFromContentElement(content);
        this.replaceWpBlockSpacersWithHR(content);
        this.addTitleToContent(webPage, content);
        util.fixBlockTagsNestedInInlineTags(content);
        this.imageCollector.replaceImageTags(content);
        util.removeUnusedHeadingLevels(content);
        util.makeHyperlinksRelative(rawDom.baseURI, content);
        util.setStyleToDefault(content);
        util.prepForConvertToXhtml(content);
        util.removeEmptyAttributes(content);
        util.removeSpansWithNoAttributes(content);
        util.removeEmptyDivElements(content);
        util.removeTrailingWhiteSpace(content);
        if (util.isElementWhiteSpace(content)) {
            ErrorLog.showErrorMessage(UIText.Warning.warningNoVisibleContent(webPage.sourceUrl));
        }
        return content;
    }

    /** Add the chapter's title to the content, if it is not already there. */
    addTitleToContent(webPage: Chapter, content: Element): void {
        const rawDom = webPage.rawDom;
        if (!rawDom) return;
        const found = this.findChapterTitle(rawDom, webPage);
        if (found !== null && found !== undefined) {
            const title =
                typeof found === "object" && "textContent" in found
                    ? (found.textContent ?? "")
                    : String(found);
            if (webPage.title === "[placeholder]") {
                webPage.title = title.trim();
            }
            if (!this.titleAlreadyPresent(title, content)) {
                const titleElement = rawDom.createElement("h1");
                titleElement.appendChild(rawDom.createTextNode(title.trim()));
                content.insertBefore(titleElement, content.firstChild);
            }
        } else if (webPage.title === "[placeholder]") {
            webPage.title = rawDom.title;
        }
    }

    /** Whether the content already starts with the chapter's title. */
    titleAlreadyPresent(title: string, content: Element): boolean {
        const existingTitle = content.querySelector("h1, h2, h3, h4, h5, h6");
        return existingTitle !== null && title.trim() === (existingTitle.textContent ?? "").trim();
    }

    /** Replace WordPress block spacers with horizontal rules. */
    replaceWpBlockSpacersWithHR(content: Element): void {
        const owner = content.ownerDocument;
        [...content.querySelectorAll("div.wp-block-spacer")].forEach((element) => {
            element.replaceWith(owner.createElement("hr"));
        });
    }

    /** Remove the links to the next and previous chapters. */
    removeNextAndPreviousChapterHyperlinks(webPage: Chapter, element: Element): void {
        const parentHook = this.#findParentNodeOfChapterLinkFn();
        const elementToRemove = parentHook ? parentHook.bind(this) : (link: Element) => link;

        const chapterLinks = [...element.querySelectorAll("a")]
            .filter((link) =>
                webPage.nextPrevChapters?.has(
                    util.normalizeUrlForCompare((link as HTMLAnchorElement).href),
                ),
            )
            .map((link) => elementToRemove(link))
            .filter((node): node is Element => node !== null);
        util.removeElements(chapterLinks);
    }

    /** Mark the elements that are the author's notes. */
    tagAuthorNotes(elements: Iterable<Element>): void {
        for (const element of elements) {
            element.classList.add("webToEpub-author-note");
        }
    }

    /** Remove or mark the author's notes, depending on the user's preference. */
    tagAuthorNotesBySelector(element: Element, selector: string): void {
        const notes = element.querySelectorAll(selector);
        if (this.userPreferences.removeAuthorNotes.value) {
            util.removeElements(notes);
        } else {
            this.tagAuthorNotes(notes);
        }
    }

    /** Remove elements that are not needed once content is extracted. */
    removeUnusedElementsToReduceMemoryConsumption(webPageDom: Document): void {
        util.removeElements(webPageDom.querySelectorAll("select, iframe"));
    }

    /* ------------------------------------------------------------------
     * Table of contents & pagination
     * ------------------------------------------------------------------ */

    /** Walk a paginated table of contents, page by page. */
    async walkTocPages(
        dom: Document,
        chaptersFromDom: (dom: Document) => Chapter[],
        nextTocPageUrl: (dom: Document, chapters?: Chapter[], partial?: Chapter[]) => string | null,
        chapterUrlsUI?: TocProgress,
    ): Promise<Chapter[]> {
        let chapters = chaptersFromDom(dom);
        chapterUrlsUI?.showTocProgress(chapters as ChapterLink[]);

        let url = nextTocPageUrl(dom, chapters, chapters);
        let guard = 0;
        while (url !== null) {
            if (++guard > 1000) break;
            if (this.#hasExplicitServices) {
                const result = await this.services.fetchHtml(url, { signal: this.signal });
                const partial = chaptersFromDom(result.dom);
                chapters = chapters.concat(partial);
                chapterUrlsUI?.showTocProgress(chapters as ChapterLink[]);
                url = nextTocPageUrl(result.dom, chapters, partial);
            } else {
                await this.rateLimitDelay();
                const nextDom = (await HttpClient.wrapFetch(url, this.#wrapOptionsWithSignal()))
                    .responseXML;
                const partialList = chaptersFromDom(nextDom);
                chapterUrlsUI?.showTocProgress(partialList as ChapterLink[]);
                chapters = chapters.concat(partialList);
                url = nextTocPageUrl(nextDom, chapters, partialList);
            }
        }
        return chapters;
    }

    /** Fetch a known list of table-of-contents pages and gather their chapters. */
    async getChaptersFromAllTocPages(
        chapters: Chapter[],
        extractPartialChapterList: (dom: Document) => Chapter[],
        urlsOfTocPages: string[],
        chapterUrlsUI?: TocProgress,
        wrapOptions?: unknown,
    ): Promise<Chapter[]> {
        if (chapters.length > 0) {
            chapterUrlsUI?.showTocProgress(chapters as ChapterLink[]);
        }
        for (const url of urlsOfTocPages) {
            if (this.#hasExplicitServices) {
                const result = await this.services.fetchHtml(url, { signal: this.signal });
                const partial = extractPartialChapterList(result.dom);
                chapters = chapters.concat(partial);
                chapterUrlsUI?.showTocProgress(chapters as ChapterLink[]);
            } else {
                await this.rateLimitDelay();
                const newDom = (
                    await HttpClient.wrapFetch(
                        url,
                        this.#wrapOptionsWithSignal(wrapOptions as WrapOptions | undefined),
                    )
                ).responseXML;
                const partialList = extractPartialChapterList(newDom);
                chapterUrlsUI?.showTocProgress(partialList as ChapterLink[]);
                chapters = chapters.concat(partialList);
            }
        }
        return chapters;
    }

    /** Extract the table-of-contents page URLs, then fetch them all. */
    async getChapterUrlsFromMultipleTocPages(
        dom: Document,
        extractPartialChapterList: (dom: Document) => Chapter[],
        getUrlsOfTocPages: (dom: Document) => string[],
        chapterUrlsUI?: TocProgress,
    ): Promise<Chapter[]> {
        const chapters = extractPartialChapterList(dom);
        const urls = getUrlsOfTocPages(dom);
        return this.getChaptersFromAllTocPages(
            chapters,
            extractPartialChapterList,
            urls,
            chapterUrlsUI,
        );
    }

    /** Fetch a chapter that is split across several pages. */
    async walkPagesOfChapter(
        url: string,
        moreChapterTextUrl: (dom: Document, url?: string, count?: number) => string | null,
    ): Promise<Document> {
        if (this.#hasExplicitServices) {
            const first = await this.services.fetchHtml(url, { signal: this.signal });
            const dom = first.dom;
            const target = this.findContent(dom);
            let count = 2;
            let nextUrl = moreChapterTextUrl(dom, url, count);

            while (nextUrl !== null && count < 1000) {
                const result = await this.services.fetchHtml(nextUrl, { signal: this.signal });
                const content = this.findContent(result.dom);
                if (content && target) {
                    this.services.util.moveChildElements(content, target);
                }
                nextUrl = moreChapterTextUrl(result.dom, url, ++count);
            }
            return dom;
        }

        const dom = (await HttpClient.wrapFetch(url, this.#wrapOptionsWithSignal())).responseXML;
        let count = 2;
        let nextUrl = moreChapterTextUrl(dom, url, count);
        const oldContent = this.findContent(dom);
        while (nextUrl !== null && count < 1000) {
            await this.rateLimitDelay();
            const nextDom = (await HttpClient.wrapFetch(nextUrl, this.#wrapOptionsWithSignal()))
                .responseXML;
            const newContent = this.findContent(nextDom);
            nextUrl = moreChapterTextUrl(nextDom, url, ++count);
            if (oldContent && newContent) {
                oldContent.appendChild(dom.createElement("br"));
                util.moveChildElements(newContent, oldContent);
            }
        }
        return dom;
    }

    #wrapOptionsWithSignal(wrapOptions?: WrapOptions): WrapOptions | undefined {
        if (!this.signal) return wrapOptions;
        return {
            ...wrapOptions,
            fetchOptions: {
                ...wrapOptions?.fetchOptions,
                signal: wrapOptions?.fetchOptions?.signal ?? this.signal,
            },
        };
    }

    /* ------------------------------------------------------------------
     * Throttling
     * ------------------------------------------------------------------ */

    /** The delay between requests, in milliseconds. */
    getRateLimit(): number {
        const manual = Number.parseInt(
            this.userPreferences?.manualDelayPerChapter?.value ?? "",
            10,
        );
        const manualDelay = Number.isNaN(manual) ? this.minimumThrottle : manual;
        if (!this.userPreferences.overrideMinimumDelay.value) {
            return Math.max(this.minimumThrottle, manualDelay);
        }
        return manualDelay;
    }

    /** Wait for the rate limit to expire. */
    async rateLimitDelay(): Promise<void> {
        const ms = this.getRateLimit();
        if (!this.signal) {
            await util.sleep(ms);
            return;
        }
        const signal = this.signal;
        if (signal.aborted) {
            throw new DOMException("The operation was aborted.", "AbortError");
        }
        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => {
                signal.removeEventListener("abort", onAbort);
                resolve();
            }, ms);
            const onAbort = (): void => {
                clearTimeout(timer);
                reject(new DOMException("The operation was aborted.", "AbortError"));
            };
            signal.addEventListener("abort", onAbort, { once: true });
        });
    }

    /* ------------------------------------------------------------------
     * Metadata
     * ------------------------------------------------------------------ */

    /** The metadata of the book. */
    getEpubMetaInfo(dom: Document, useFullTitle = false): EpubMetaInfo {
        const metaInfo = new EpubMetaInfo();
        metaInfo.uuid = dom.baseURI;
        metaInfo.title = this.safeCall(() => this.extractTitle(dom), "");
        metaInfo.author = this.safeCall(() => this.extractAuthor(dom)?.trim() ?? "", "");
        metaInfo.language = this.safeCall(() => this.extractLanguage(dom) ?? "", "");
        metaInfo.fileName = this.safeCall(
            () => this.makeSaveAsFileNameWithoutExtension(metaInfo.title, useFullTitle),
            "web.epub",
        );
        metaInfo.subject = this.safeCall(() => this.extractSubject(dom) ?? "", "");
        metaInfo.description = this.safeCall(() => this.extractDescription(dom) ?? "", "");
        metaInfo.publisher = this.safeCall(() => this.extractPublisher(dom) ?? "", "");
        metaInfo.datePublished = this.safeCall(() => this.extractDatePublished(dom) ?? null, null);
        this.extractSeriesInfo(dom, metaInfo);
        return metaInfo;
    }

    /** Add series information to the metadata. */
    extractSeriesInfo(_dom: Document, _metaInfo: EpubMetaInfo): void {
        // Overridden by parsers that know about series.
    }

    /** Load metadata that requires its own network request. */
    async loadEpubMetaInfo(_dom: Document): Promise<void> {
        // Overridden by parsers that fetch their metadata.
    }

    /** Call a function, returning a fallback if it throws. */
    private safeCall<T>(fn: () => T, fallback: T): T {
        try {
            return fn();
        } catch {
            return fallback;
        }
    }

    /** Build a single-chapter entry from the current story page. */
    singleChapterStory(baseUrl: string, dom: Document): Chapter[] {
        return [
            {
                sourceUrl: baseUrl,
                title: this.extractTitle(dom),
                newArc: null,
            },
        ];
    }

    /** The document's base URL. */
    getBaseUrl(dom: Document): string {
        const base = dom.getElementsByTagName("base")[0] as HTMLBaseElement | undefined;
        return base?.href ?? dom.baseURI;
    }

    /** The file name to save the book under, without the extension. */
    makeSaveAsFileNameWithoutExtension(title: string | null, useFullTitle = false): string {
        const maxLength = useFullTitle ? 512 : 20;
        let fileName = title === null ? "web" : util.safeForFileName(title, maxLength);
        if (util.isStringWhiteSpace(fileName)) {
            fileName = title ?? "web";
        }
        return fileName;
    }

    /* ------------------------------------------------------------------
     * EPUB items & info page
     * ------------------------------------------------------------------ */

    /** Whether the chapter should be packed into the book. */
    isWebPagePackable(webPage: Chapter): boolean {
        return (
            webPage.isIncludeable !== false &&
            ((webPage.rawDom !== null && webPage.rawDom !== undefined) ||
                (webPage.error !== null && webPage.error !== undefined))
        );
    }

    /** The EPUB items for a chapter. */
    webPageToEpubItems(webPage: Chapter, epubItemIndex: number): EpubItem[] {
        const content = this.convertRawDomToContent(webPage);
        if (content === null) return [];
        return [new ChapterEpubItem(webPage, content, epubItemIndex)];
    }

    /** The EPUB item for a chapter that could not be fetched. */
    makePlaceholderEpubItem(webPage: Chapter, epubItemIndex: number): EpubItem[] {
        const temp = Parser.makeEmptyDocForContent(webPage.sourceUrl);
        temp.content.textContent = UIText.Default.chapterPlaceholderMessage(
            webPage.sourceUrl,
            webPage.error?.message ?? "",
        );
        util.convertPreTagToPTags(temp.dom, temp.content);
        return [new ChapterEpubItem(webPage, temp.content, epubItemIndex)];
    }

    /** The information page's EPUB item. */
    makeInformationEpubItem(dom: Document): EpubItem {
        const titleText = UIText.Default.informationPageTitle;
        const title = document.createElement("h1");
        title.appendChild(document.createTextNode(titleText));
        const div = document.createElement("div");
        const urlElement = document.createElement("p");
        const bold = document.createElement("b");
        bold.textContent = UIText.Default.tableOfContentsUrl;
        urlElement.appendChild(bold);
        const link = document.createElement("a");
        link.classList.add("webToEpub-table-of-content-url");
        link.href = this.state.chapterListUrl ?? "";
        link.textContent = this.state.chapterListUrl ?? "";
        urlElement.appendChild(link);
        div.appendChild(urlElement);
        const infoDiv = document.createElement("div");
        this.populateInfoDiv(infoDiv, dom);
        const chapter = {
            sourceUrl: this.state.chapterListUrl ?? "",
            title: titleText,
            newArc: null,
        };
        return new ChapterEpubItem(chapter, { childNodes: [title, div, infoDiv] }, 0);
    }

    /** Fill the information page's container. */
    populateInfoDiv(infoDiv: Element, dom: Document): void {
        const childNodes = this.#getInformationNodesFn();
        if (childNodes === undefined) return;
        const nodes = childNodes.call(this, dom);
        for (const node of nodes.filter((n) => n !== null && n !== undefined)) {
            const raw = node.cloneNode(true);
            if (raw.nodeType === Node.ELEMENT_NODE) this.cleanInformationNode(raw as Element);
            const clone = util.sanitizeNode(raw);
            if (clone !== null) infoDiv.appendChild(clone);
        }
        util.removeChildElementsMatchingSelector(infoDiv, "img");
    }

    /** The EPUB items for every chapter. */
    webPagesToEpubItems(webPages: Chapter[]): EpubItem[] {
        const epubItems: EpubItem[] = [];
        let index = 0;

        if (
            this.userPreferences.addInformationPage.value &&
            this.#getInformationNodesFn() !== undefined &&
            this.state.firstPageDom
        ) {
            epubItems.push(this.makeInformationEpubItem(this.state.firstPageDom));
            ++index;
        }

        for (const webPage of webPages.filter((c) => this.isWebPagePackable(c))) {
            const newItems =
                webPage.error === null || webPage.error === undefined
                    ? (webPage.parser ?? this).webPageToEpubItems(webPage, index)
                    : this.makePlaceholderEpubItem(webPage, index);
            epubItems.push(...newItems);
            index += newItems.length;
            delete webPage.rawDom;
        }
        return epubItems;
    }

    /** The collection of items that make up the book. */
    epubItemSupplier(): EpubItemSupplier {
        const epubItems = this.webPagesToEpubItems([...this.state.webPages.values()]);
        this.fixupHyperlinksInEpubItems(epubItems);
        return new EpubItemSupplier(this, epubItems, this.imageCollector);
    }

    /** Point internal links at the book's own files. */
    fixupHyperlinksInEpubItems(epubItems: EpubItem[]): void {
        const targets = this.sourceUrlToEpubItemUrl(epubItems);
        for (const item of epubItems) {
            for (const link of item
                .getHyperlinks()
                .filter((l) => this.isUnresolvedHyperlink(l))
                .filter((l) => !l.classList.contains("webToEpub-table-of-content-url"))) {
                if (!this.hyperlinkToEpubItemUrl(link, targets)) {
                    this.makeHyperlinkAbsolute(link);
                }
            }
        }
    }

    /** Map each source URL to the file it became. */
    sourceUrlToEpubItemUrl(epubItems: EpubItem[]): Map<string, string> {
        const targets = new Map<string, string>();
        for (const item of epubItems) {
            const key = util.normalizeUrlForCompare(item.sourceUrl);
            if (!targets.has(key)) {
                targets.set(key, util.makeRelative(item.getZipHref()));
            }
        }
        return targets;
    }

    /** Whether a link still points outside the book. */
    isUnresolvedHyperlink(link: Element): boolean {
        const href = link.getAttribute("href");
        if (href === null) return false;
        return !href.startsWith("#") && !href.startsWith("../Text/");
    }

    /** Point a link at the book's own file, if there is one. */
    hyperlinkToEpubItemUrl(link: Element, targets: Map<string, string>): boolean {
        const key = util.normalizeUrlForCompare((link as HTMLAnchorElement).href);
        const targetInEpub = targets.has(key);
        if (targetInEpub) {
            link.setAttribute("href", `${targets.get(key)}${(link as HTMLAnchorElement).hash}`);
        }
        return targetInEpub;
    }

    /** Make a link absolute, if it is not already. */
    makeHyperlinkAbsolute(link: Element): void {
        const anchor = link as HTMLAnchorElement;
        if (anchor.href !== anchor.getAttribute("href")) {
            anchor.setAttribute("href", anchor.href);
        }
    }

    /* ------------------------------------------------------------------
     * Download pipeline helpers
     * ------------------------------------------------------------------ */

    /** Clean up and deduplicate the chapter list. */
    cleanWebPageUrls(webPages: Chapter[]): Chapter[] {
        const foundUrls = new Set<string>();
        return webPages
            .map((webPage) => this.fixupImgurGalleryUrl(webPage))
            .filter((p) => util.isUrl(p.sourceUrl))
            .filter((webPage) => {
                if (foundUrls.has(webPage.sourceUrl)) return false;
                foundUrls.add(webPage.sourceUrl);
                return true;
            });
    }

    /** Add the `?grid` suffix an Imgur gallery needs. */
    fixupImgurGalleryUrl(webPage: Chapter): Chapter {
        webPage.sourceUrl = Imgur.fixupImgurGalleryUrl(webPage.sourceUrl);
        return webPage;
    }

    /** Add the first page to the chapter list, if it is not already there. */
    addFirstPageUrlToWebPages(url: string, firstPageDom: Document, webPages: Chapter[]): Chapter[] {
        const present = webPages.find((e) => e.sourceUrl === url);
        if (present) return webPages;
        return [
            {
                sourceUrl: url,
                title: this.extractTitle(firstPageDom),
                newArc: null,
            },
            ...webPages,
        ];
    }

    /** Handle loading the first page. */
    onLoadFirstPage(url: string, firstPageDom: Document): Promise<void> | void {
        this.state.firstPageDom = firstPageDom;
        this.state.chapterListUrl = url;
        this.userPreferences.readingList.setReadingListCheckbox(url);

        return (async () => {
            try {
                let chapters = await listChapterUrls<ChapterLink & Chapter>(this, firstPageDom);
                if (this.userPreferences.chaptersPageInChapterList.value) {
                    chapters = this.addFirstPageUrlToWebPages(url, firstPageDom, chapters) as Array<
                        ChapterLink & Chapter
                    >;
                }
                chapters = this.cleanWebPageUrls(chapters) as Array<ChapterLink & Chapter>;
                chapters?.forEach((chapter) => {
                    chapter.title = chapter.title?.trim() ?? "";
                });
                await this.userPreferences.readingList.deselectOldChapters(url, chapters);
                const first = chapters[0];
                if (first !== undefined && first.sourceUrl === url) {
                    first.rawDom = firstPageDom;
                    this.updateLoadState(first);
                }
                this.setPagesToFetch(chapters);
            } catch (error) {
                ErrorLog.showErrorMessage(error);
            }
        })();
    }

    /** Start fetching chapters when clicked. */
    onFetchChaptersClicked(): void {
        if (this.state.webPages.size === 0) {
            ErrorLog.showErrorMessage(UIText.Error.noChaptersFoundAndFetchClicked());
        } else {
            void this.fetchWebPages();
        }
    }

    /** Fetch the chapters. */
    fetchContent(): Promise<void> {
        return this.fetchWebPages();
    }

    /** Update UI loading indicators. */
    setUiToShowLoadingProgress(length: number): void {
        main.getPackEpubButton().disabled = true;
        ProgressBar.setMax(length + 1);
        ProgressBar.setValue(1);
    }

    /** Fetch every included chapter. */
    async fetchWebPages(): Promise<void> {
        const pagesToFetch = [...this.state.webPages.values()].filter(
            (c) => c.isIncludeable !== false,
        );
        if (pagesToFetch.length === 0) {
            throw new Error("No chapters found.");
        }

        this.setUiToShowLoadingProgress(pagesToFetch.length);
        this.imageCollector.reset();
        this.imageCollector.setCoverImageUrl(CoverImageUI.getCoverImageUrl());

        await this.addParsersToPages(pagesToFetch);
        let index = 0;
        try {
            let group = this.groupPagesToFetch(pagesToFetch, index);
            while (group.length > 0) {
                await Promise.all(group.map(async (webPage) => this.fetchWebPageContent(webPage)));
                index += group.length;
                group = this.groupPagesToFetch(pagesToFetch, index);
                if (util.getSleepController().signal.aborted) break;
            }
        } catch (error) {
            ErrorLog.log(error);
            throw error;
        }
    }

    /** Assign the appropriate parser to each chapter. */
    async addParsersToPages(pagesToFetch: Chapter[]): Promise<void> {
        const { parserFactory } = await import("./registry");
        await parserFactory.addParsersToPages(this, pagesToFetch);
    }

    /** The next group of chapters to fetch. */
    groupPagesToFetch(webPages: Chapter[], index: number): Chapter[] {
        return webPages.slice(index, index + this.maxSimultanousFetchSize);
    }

    /** Fetch one chapter. */
    async fetchWebPageContent(webPage: Chapter): Promise<void> {
        ChapterUrlsUI.showDownloadState(webPage.row, ChapterUrlsUI.DOWNLOAD_STATE_SLEEPING);
        await this.rateLimitDelay();
        ChapterUrlsUI.showDownloadState(webPage.row, ChapterUrlsUI.DOWNLOAD_STATE_DOWNLOADING);
        const pageParser = webPage.parser ?? this;
        try {
            const webPageDom = await pageParser.fetchChapter(webPage.sourceUrl);
            delete webPage.error;
            webPage.rawDom = webPageDom;
            pageParser.preprocessRawDom(webPageDom as Document);
            pageParser.removeUnusedElementsToReduceMemoryConsumption(webPageDom as Document);
            const content = pageParser.findContent(webPage.rawDom as Document);
            if (content === null) {
                if (this.userPreferences.noContentToError403.value) {
                    throw new Error(
                        UIText.Warning.warningNoContentTo403ErrorResponse(
                            new URL(webPage.sourceUrl).hostname,
                        ),
                    );
                }
                throw new Error(UIText.Error.errorContentNotFound(webPage.sourceUrl));
            }
            return this.fetchImagesUsedInDocument(content, webPage);
        } catch (error) {
            if (this.userPreferences.skipChaptersThatFailFetch.value) {
                ErrorLog.log(error);
                webPage.error = error instanceof Error ? error : new Error(String(error));
            } else {
                webPage.isIncludeable = false;
                throw error;
            }
        }
    }

    /** Collect the images a chapter uses. */
    async fetchImagesUsedInDocument(content: Element, webPage: Chapter): Promise<void> {
        const revisedContent = await this.imageCollector.preprocessImageTags(
            content,
            webPage.sourceUrl,
        );
        this.imageCollector.findImagesUsedInDocument(revisedContent);
        await this.imageCollector.fetchImages(
            () => this.updateProgressBarOneStep(),
            webPage.sourceUrl,
        );
        this.updateLoadState(webPage);
    }

    /** Advance the progress bar. */
    updateProgressBarOneStep(): void {
        ProgressBar.updateValue(1);
    }

    /** Record that a chapter has loaded. */
    updateLoadState(webPage: Chapter): void {
        ChapterUrlsUI.showDownloadState(webPage.row, ChapterUrlsUI.DOWNLOAD_STATE_LOADED);
        ProgressBar.updateValue(1);
    }

    /** Update the reading list. */
    updateReadingList(): void {
        this.userPreferences.readingList.update(this.state.chapterListUrl ?? "", [
            ...this.state.webPages.values(),
        ]);
    }

    /* ------------------------------------------------------------------
     * Popup UI hooks
     * ------------------------------------------------------------------ */

    /** Populate UI controls. */
    populateUI(dom: Document): void {
        this.populateUIImpl(dom);
    }

    /** Populate parser-specific controls. */
    populateUIImpl(_dom?: Document): void {
        // Overridden by parsers that add their own settings.
    }

    /* ------------------------------------------------------------------
     * Constructed content
     * ------------------------------------------------------------------ */

    /** Create a synthetic document for content that is built rather than scraped. */
    static makeEmptyDocForContent(baseUrl?: string | null): {
        dom: Document;
        content: Element;
    } {
        const dom = document.implementation.createHTMLDocument("");
        if (baseUrl !== null && baseUrl !== undefined) {
            util.setBaseTag(baseUrl, dom);
        }
        const content = dom.createElement("div");
        content.className = Parser.WEB_TO_EPUB_CLASS_NAME;
        dom.body.appendChild(content);
        return { dom, content };
    }

    /** Find the content element in a constructed document. */
    static findConstructedContent(dom: Document): Element | null {
        return dom.querySelector(`div.${Parser.WEB_TO_EPUB_CLASS_NAME}`);
    }

    /** Add raw text to a constructed document, one paragraph per line. */
    static addTextToChapterContent(
        newDoc: { dom: Document; content: Element },
        contentText: string,
    ): void {
        const lines = contentText
            .replace(/\r/g, "\n")
            .replace(/\n\n/g, "\n")
            .split("\n")
            .filter((s) => !util.isNullOrEmpty(s));
        for (const line of lines) {
            const paragraph = newDoc.dom.createElement("p");
            paragraph.textContent = line;
            newDoc.content.appendChild(paragraph);
        }
    }

    /** Whether the error is a custom error raised by the parser. */
    protected isCustomErrorResponse(error: unknown): boolean {
        return error instanceof Error && error.name === "FetchError";
    }
}

/** Whether a value matches the {@link ParserPreferences} shape. */
function isParserPreferences(value: unknown): value is ParserPreferences {
    if (typeof value !== "object" || value === null) return false;
    const candidate = value as Partial<ParserPreferences>;
    const markers = [
        candidate.removeAuthorNotes,
        candidate.skipImages,
        candidate.useSvgForImages,
        candidate.addInformationPage,
    ];
    return markers.every(
        (marker) => typeof marker === "object" && marker !== null && "value" in marker,
    );
}

/** Fallback services used when a parser is instantiated outside the worker. */
function makeFallbackServices(): ParserServices {
    const fail = (): never => {
        throw new Error(
            "This parser was constructed without services. The background worker injects them.",
        );
    };
    return {
        fetchHtml: async () => fail(),
        fetchJson: async () => fail(),
        util: util as unknown as ParserUtilities,
        imageCollector: {
            images: new Map<string, unknown>(),
            addImage: async () => undefined,
        },
    };
}

/**
 * An element's text, one line per block.
 *
 * `textContent` runs the paragraphs of a synopsis together and keeps indentation.
 * Line breaks are placed after every block element and `<br>`, spaces in each
 * line are collapsed, and blank lines are dropped.
 */
export function blockText(element: Element): string {
    const BLOCKS =
        "address, article, aside, blockquote, dd, div, dl, dt, figcaption, footer, h1, h2, h3, h4, h5, h6, header, li, nav, ol, p, pre, section, table, tr, ul";
    const copy = element.cloneNode(true) as Element;
    const doc = copy.ownerDocument;
    const walker = doc.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        text.nodeValue = (text.nodeValue ?? "").replace(/\s+/g, " ");
    }
    for (const br of copy.querySelectorAll("br")) br.replaceWith(doc.createTextNode("\n"));
    for (const block of copy.querySelectorAll(BLOCKS)) {
        block.before(doc.createTextNode("\n"));
        block.after(doc.createTextNode("\n"));
    }
    return (copy.textContent ?? "")
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter((line) => line.length > 0)
        .join("\n");
}

/** Get the document from either a document or a response wrapper. */
function documentFromResponse(response: unknown): Document | null {
    if (response === null || response === undefined) return null;
    if (typeof (response as Document).querySelector === "function") {
        return response as Document;
    }
    const wrapper = response as { responseXML?: Document };
    if (wrapper.responseXML && typeof wrapper.responseXML.querySelector === "function") {
        return wrapper.responseXML;
    }
    return null;
}

export { VariableSizeImageCollector };
export type { ChapterLink };
