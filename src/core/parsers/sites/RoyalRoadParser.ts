import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import {
    HttpClient,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";
import { ErrorLog } from "../runtime";

/*
  Parses files on www.royalroadl.com
*/

parserFactory.register("royalroadl.com", () => new RoyalRoadParser());
parserFactory.register("royalroad.com", () => new RoyalRoadParser());

interface RoyalRoadBookMeta {
    description: string;
    descriptionParagraphs: string[];
    genres: string[];
}

interface RoyalRoadDocument extends Document {
    royalRoadBookMeta?: RoyalRoadBookMeta;
}

interface RoyalRoadWindowChapter {
    id?: number | string;
    url?: string;
    slug?: string;
    title: string;
}

interface RoyalRoadJsonLdBook {
    "@type"?: string;
    description?: string;
    genre?: string | string[];
}

export class RoyalRoadParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        // Page in browser has links reduced to "Number of links to show"
        // Fetch new page to get all chapter links.
        //
        // Royal Road's markup varies by session/redesign: the old server-rendered
        // <table id="chapters">, a new Tailwind table (class "w-full divide-y", no id),
        // or a JS-rendered shell with an empty <body>. The one constant across every
        // variant is the full chapter list embedded as a `window.chapters = [...]`
        // JSON array (each entry has id/title/slug/url). Parse that first
        // (redesign-proof); fall back to scraping the old table for legacy pages.
        const options = {
            parser: this,
        };
        const tocUrl = RoyalRoadParser.fictionUrl(dom.baseURI);
        const tocHtml = await HttpClient.fetchText(tocUrl, options);
        const tocDoc = new DOMParser().parseFromString(tocHtml, "text/html");
        util.setBaseTag(tocUrl, tocDoc);
        // Capture book metadata (description + genres) from the raw page now — the DOM
        // the parser later sees has its <script> tags stripped and, on the redesign, no
        // JSON-LD at all, so the full description must be scraped here. Stash it on the
        // (shared) first-page DOM so the metadata and information-page code can read it.
        (dom as RoyalRoadDocument).royalRoadBookMeta = RoyalRoadParser.extractBookMeta(
            tocHtml,
            tocDoc,
        );
        const fromJson = RoyalRoadParser.chaptersFromWindowChapters(tocHtml, tocUrl);
        if (0 < fromJson.length) {
            return fromJson;
        }
        // fallback: legacy server-rendered table (reuse the parse above)
        const table = tocDoc.querySelector("table#chapters");
        return util.hyperlinksToChapterList(table);
    }

    static fictionUrl(url: string) {
        const fictionUrl = new URL(url);
        const match = fictionUrl.pathname.match(
            /^(\/fiction\/\d+(?:\/[^/]+)?)(?:\/chapter\/\d+(?:\/[^/]*)?)\/?$/i,
        );
        if (match !== null && match[1] !== undefined) {
            fictionUrl.pathname = match[1];
            fictionUrl.search = "";
            fictionUrl.hash = "";
        }
        return fictionUrl.href;
    }

    // Extract the chapter list from the page's `window.chapters = [...]` JSON blob.
    // Returns [] if not present/parseable, so the caller can fall back.
    static chaptersFromWindowChapters(html: string, baseUrl: string): Chapter[] {
        let chapters: RoyalRoadWindowChapter[] | null = null;
        try {
            chapters = util.locateAndExtractJson(html, "window.chapters") as
                | RoyalRoadWindowChapter[]
                | null;
        } catch (err) {
            ErrorLog.log("RoyalRoadParser: found window.chapters but could not parse it: " + err);
        }
        if (!Array.isArray(chapters)) {
            return [];
        }
        const fictionPath = new URL(baseUrl).pathname.replace(/\/+$/, "");
        return chapters
            .filter(
                (c): c is RoyalRoadWindowChapter => c != null && (c.url != null || c.id != null),
            )
            .map((c) => ({
                sourceUrl: new URL(c.url ?? `${fictionPath}/chapter/${c.id}/${c.slug}`, baseUrl)
                    .href,
                title: c.title,
                newArc: null,
            }));
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        // Royal Road's Tailwind redesign removed the "portlet-body" wrapper; the chapter
        // body is now div.chapter-inner inside a generic container. Anchor on
        // div.chapter-inner (present in every variant) and use its parent as the content
        // root; fall back to the legacy portlet-body match, then page-content-wrapper.
        const content =
            dom.querySelector("div.chapter-inner")?.parentElement ??
            util.getElement(
                dom,
                "div",
                (e) =>
                    e.className === "portlet-body" && e.querySelector("div.chapter-inner") !== null,
            ) ??
            dom.querySelector(".page-content-wrapper");

        // fix embeded image links (null-guarded so one odd chapter can't abort the book)
        content
            ?.querySelector(".author-note")
            ?.querySelectorAll("a")
            ?.forEach((e) => {
                const img = e.querySelector("img");
                if (img !== null) {
                    e.href = img.src;
                }
            });
        return content;
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override preprocessRawDom(webPageDom: Document) {
        this.removeWatermarks(webPageDom);
        this.removeImgTagsWithNoSrc(webPageDom);
        if (webPageDom.documentElement) {
            this.tagAuthorNotesBySelector(webPageDom.documentElement, "div.author-note-portlet");
            this.tagAuthorNotesBySelector(webPageDom.documentElement, "div.author-note-card");
        }

        const re_cnRandomClass = new RegExp("^cn[A-Z][a-zA-Z0-9]{41}$");
        webPageDom.querySelectorAll("p").forEach((element) => {
            const className = Array.from(element.classList).filter((item) =>
                re_cnRandomClass.test(item),
            )[0];
            if (className) {
                element.classList.remove(className);
            }
        });
    }

    //watermarks are regular <p> elements set to "display: none" by internal css
    removeWatermarks(webPageDom: Document) {
        const internalStyles = [...webPageDom.querySelectorAll("style")].map(
            (style) => style.sheet?.rules,
        );
        const allCssRules: CSSStyleRule[] = [];
        for (const ruleList of internalStyles) {
            if (!ruleList) continue;
            for (const rule of ruleList) {
                if ("style" in rule && "selectorText" in rule) {
                    allCssRules.push(rule as CSSStyleRule);
                }
            }
        }
        for (const rule of allCssRules.filter((s) => s.style?.display === "none")) {
            webPageDom.querySelector(rule.selectorText)?.remove();
        }
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        // only keep the <div class="chapter-inner" elements of content
        for (let i = content.childElementCount - 1; 0 <= i; --i) {
            const child = content.children[i];
            if (child && !this.isWantedElement(child)) {
                child.remove();
            }
        }

        super.removeUnwantedElementsFromContentElement(content);
    }

    isWantedElement(element: Element) {
        const tagName = element.tagName.toLowerCase();
        const className = element.className;
        return (
            tagName === "h1" ||
            (tagName === "div" &&
                (className.startsWith("chapter-inner") ||
                    className.includes("author-note-portlet") ||
                    className.includes("page-content") ||
                    className.includes("author-note-card")))
        );
    }

    override removeNextAndPreviousChapterHyperlinks(_webPage: Chapter, content: Element) {
        util.removeElements(content.querySelectorAll("a[href*='www.royalroadl.com']"));
        RoyalRoadParser.removeOlderChapterNavJunk(content);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.fic-header div.col h1");
    }

    override extractAuthor(dom: Document) {
        // Royal Road's redesign removed "div.fic-header h4 span a". The author's
        // /profile/ link still lives in the fiction header; fall back to the
        // books:author meta tag, then the legacy selector, then the base default.
        const headerLink = dom.querySelector("div.fic-header a[href^='/profile/']");
        if (headerLink != null && !util.isNullOrEmpty(headerLink.textContent)) {
            return headerLink.textContent.trim();
        }
        const metaAuthor = dom
            .querySelector("meta[property='books:author']")
            ?.getAttribute("content");
        if (metaAuthor != null && !util.isNullOrEmpty(metaAuthor)) {
            return metaAuthor.trim();
        }
        const legacy = dom.querySelector("div.fic-header h4 span a");
        return legacy?.textContent?.trim() ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const meta = (dom as RoyalRoadDocument).royalRoadBookMeta;
        if (meta != null && 0 < meta.genres.length) {
            return meta.genres.join(", ");
        }
        const labels = [
            ...dom.querySelectorAll(
                "a.fiction-tag, a[href*='tagsAdd='], div.fiction-info span.tags .label",
            ),
        ]
            .map((e) => e.textContent.trim())
            .filter((t) => !util.isNullOrEmpty(t));
        return [...new Set(labels)].join(", ");
    }

    override extractDescription(dom: Document) {
        const meta = (dom as RoyalRoadDocument).royalRoadBookMeta;
        if (meta != null && !util.isNullOrEmpty(meta.description)) {
            return meta.description;
        }
        const desc = dom.querySelector("div.fiction-info div.description");
        if (desc != null && !util.isNullOrEmpty(desc.textContent)) {
            return desc.textContent.trim();
        }
        const og = dom
            .querySelector("meta[property='og:description'], meta[name='description']")
            ?.getAttribute("content");
        return og == null || util.isNullOrEmpty(og) ? "" : og.trim();
    }

    // Capture the book's description (as paragraphs) + genres from the raw page. The
    // sanitized DOM the parser later sees has scripts stripped and, on the redesign, no
    // JSON-LD, so this must run on the raw page. `doc` is the already-parsed raw page
    // (avoids a second parse). Prefers JSON-LD, else locates the full description in the
    // body by matching og:description as a needle (the redesign's classes are unstable).
    static extractBookMeta(html: string, doc: Document): RoyalRoadBookMeta {
        const jsonld = RoyalRoadParser.extractBookInfo(html);
        let paragraphs: string[] = [];
        if (
            jsonld != null &&
            jsonld.description != null &&
            !util.isNullOrEmpty(jsonld.description)
        ) {
            paragraphs = RoyalRoadParser.htmlToParagraphs(jsonld.description);
        } else {
            const og =
                doc
                    .querySelector("meta[property='og:description'], meta[name='description']")
                    ?.getAttribute("content") ?? "";
            const el = RoyalRoadParser.findDescriptionElement(doc, og);
            if (el != null) {
                paragraphs = RoyalRoadParser.elementToParagraphs(el);
            } else if (!util.isNullOrEmpty(og)) {
                paragraphs = [og.trim()];
            }
        }
        // Redesign links each genre/tag to /fictions/search?tagsAdd=...; the legacy
        // markup used a.fiction-tag.
        let genres = [...doc.querySelectorAll("a.fiction-tag, a[href*='tagsAdd=']")]
            .map((a) => a.textContent.trim())
            .filter((t) => !util.isNullOrEmpty(t));
        if (genres.length === 0 && Array.isArray(jsonld?.genre)) {
            genres = jsonld.genre.map((g) => {
                const match = ("" + g).match(/genre=([^&]+)/);
                return match && match[1] ? match[1].replace(/_/g, " ") : "" + g;
            });
        }
        return {
            description: paragraphs.join("\n\n"),
            descriptionParagraphs: paragraphs,
            genres: [...new Set(genres)],
        };
    }

    // Split an element's text into paragraphs (one per <p> child, else the whole text).
    static elementToParagraphs(el: Element): string[] {
        let paras = [...el.querySelectorAll("p")]
            .map((p) => p.textContent.replace(/\s+/g, " ").trim())
            .filter((t) => 0 < t.length);
        if (paras.length === 0) {
            paras = (el.textContent || "")
                .split(/\n+/)
                .map((s) => s.replace(/\s+/g, " ").trim())
                .filter((t) => 0 < t.length);
        }
        return paras;
    }

    // Convert an HTML fragment string to plain-text paragraphs WITHOUT assigning to
    // innerHTML — parse it in a detached document and read text only.
    static htmlToParagraphs(htmlFragment: string): string[] {
        const parsed = new DOMParser().parseFromString(htmlFragment, "text/html");
        return RoyalRoadParser.elementToParagraphs(parsed.body);
    }

    // Locate the element holding the full description by matching the (truncated)
    // og:description as a needle: the smallest element whose text starts the same way but
    // is longer than the meta value. Searches likely description containers first, then a
    // bounded fallback, to avoid scanning every element on the page.
    static findDescriptionElement(doc: Document, og: string): Element | null {
        if (util.isNullOrEmpty(og)) {
            return null;
        }
        const needle = og.replace(/\s+/g, " ").trim().slice(0, 20);
        if (needle.length === 0) {
            return null;
        }
        const candidates = [
            ...doc.querySelectorAll(
                "[id^='accordion-content-item'], [class*='description'], div.description, [property='description']",
            ),
        ];
        return (
            RoyalRoadParser.smallestContaining(candidates, needle, og.length) ??
            RoyalRoadParser.smallestContaining(
                [...doc.querySelectorAll("div, section, article")],
                needle,
                og.length,
            )
        );
    }

    // Smallest element in `els` whose collapsed text contains `needle` and is longer than
    // `minLength` (the tightest wrapper around the full description).
    static smallestContaining(els: Element[], needle: string, minLength: number): Element | null {
        let best = null;
        let bestLen = 0;
        for (const el of els) {
            const text = (el.textContent || "").replace(/\s+/g, " ").trim();
            if (minLength < text.length && text.includes(needle)) {
                if (best === null || text.length < bestLen) {
                    best = el;
                    bestLen = text.length;
                }
            }
        }
        return best;
    }

    // Extract the JSON-LD Book object from a raw HTML string (scripts intact).
    static extractBookInfo(html: string): RoyalRoadJsonLdBook | null {
        const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
        let match;
        while ((match = regex.exec(html)) !== null) {
            try {
                const raw = match[1]?.trim();
                if (!raw) continue;
                const data = JSON.parse(raw) as RoyalRoadJsonLdBook;
                if (data && data["@type"] === "Book") {
                    return data;
                }
            } catch (_err) {
                // ignore malformed JSON-LD block
            }
        }
        return null;
    }

    static appendInfoLine(
        dom: Document,
        nodes: Element[],
        label: string,
        value: string | null | undefined,
    ) {
        if (value != null && !util.isNullOrEmpty(value)) {
            const p = dom.createElement("p");
            const b = dom.createElement("b");
            b.textContent = label + ": ";
            p.appendChild(b);
            p.appendChild(dom.createTextNode(value));
            nodes.push(p);
        }
    }

    override findChapterTitle(dom: Document, webPage?: Chapter) {
        // Royal Road's redesign adds unrelated <h1>s to the page (e.g. a
        // "Give Reputation to User" widget), so grabbing the first h1 yields the wrong
        // chapter title. Prefer the authoritative title from the chapter list
        // (window.chapters, carried on webPage.title); fall back to an h1/h2 for
        // legacy pages.
        if (
            webPage?.title != null &&
            !util.isNullOrEmpty(webPage.title) &&
            webPage.title !== "[placeholder]"
        ) {
            return webPage.title;
        }
        return dom.querySelector("h1") || dom.querySelector("h2");
    }

    static removeOlderChapterNavJunk(content: Element) {
        // some older chapters have next chapter & previous chapter links seperated by string "<-->"
        for (const node of util.iterateElements(
            content,
            (n) =>
                (n.textContent ?? "").trim() === "<-->"
                    ? NodeFilter.FILTER_ACCEPT
                    : NodeFilter.FILTER_SKIP,
            NodeFilter.SHOW_TEXT,
        )) {
            node.parentNode?.removeChild(node);
        }
    }

    override findCoverImageUrl(dom: Document): string | null {
        // Royal Road's redesign changed the cover element; the stable source is the
        // og:image / twitter:image meta (RR points both at the cover). Fall back to the
        // legacy img.thumbnail / img[data-type="cover"].
        const ogImage = dom
            .querySelector("meta[property='og:image'], meta[name='twitter:image']")
            ?.getAttribute("content");
        if (ogImage != null && !util.isNullOrEmpty(ogImage)) {
            return ogImage;
        }
        return (
            dom.querySelector<HTMLImageElement>("img.thumbnail, img[data-type='cover']")?.src ??
            null
        );
    }

    removeImgTagsWithNoSrc(webPageDom: Document) {
        [...webPageDom.querySelectorAll("img")]
            .filter((i) => util.isNullOrEmpty(i.src))
            .forEach((i) => i.remove());
    }

    getInformationEpubItemChildNodes(dom: Document) {
        // Royal Road's redesign removed div.fic-title / div.fiction-info portlets, so the
        // old scrape yielded an almost-empty info page. Build it from stable metadata
        // (author, genres, the og:description blurb); fall back to the legacy nodes.
        const nodes: Element[] = [];
        const bookTitle = this.extractTitle(dom);
        if (!util.isNullOrEmpty(bookTitle)) {
            const titleHeading = dom.createElement("h1");
            titleHeading.textContent = bookTitle;
            nodes.push(titleHeading);
        }
        RoyalRoadParser.appendInfoLine(dom, nodes, "Author", this.extractAuthor(dom));
        RoyalRoadParser.appendInfoLine(dom, nodes, "Genres", this.extractSubject(dom));
        // Full description, built as individual <p> nodes (never via innerHTML). Use the
        // paragraphs captured from the raw page; fall back to the plain-text description.
        let paragraphs = (dom as RoyalRoadDocument).royalRoadBookMeta?.descriptionParagraphs;
        if (paragraphs == null || paragraphs.length === 0) {
            paragraphs = (this.extractDescription(dom) ?? "")
                .split("\n")
                .map((s) => s.trim())
                .filter((s) => 0 < s.length);
        }
        if (0 < paragraphs.length) {
            const heading = dom.createElement("h2");
            heading.textContent = "Description";
            nodes.push(heading);
            for (const para of paragraphs) {
                const p = dom.createElement("p");
                p.textContent = para;
                nodes.push(p);
            }
        }
        if (0 < nodes.length) {
            return nodes;
        }
        // legacy fallback
        return [...dom.querySelectorAll("div.fic-title, div.fiction-info div.portlet.row")];
    }

    override async fetchChapter(url: string) {
        const options = {
            parser: this,
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    override isCustomError(response: WrappedResponse) {
        const tocDoc = new DOMParser().parseFromString(response.text, "text/html");
        if (tocDoc?.title === "Making sure you're not a bot!") {
            return true;
        }
        return false;
    }

    override setCustomErrorResponse(
        url: string,
        wrapOptions: WrapOptions,
        checkedresponse: WrappedResponse,
    ) {
        const tocDoc = new DOMParser().parseFromString(checkedresponse.text, "text/html");
        if (tocDoc?.title === "Making sure you're not a bot!") {
            const newresp: CustomErrorResult = {};
            newresp.url = url;
            newresp.wrapOptions = wrapOptions;
            newresp.response = {};
            newresp.response.url = url;
            newresp.response.status = 403;
            return newresp;
        }
        return undefined;
    }
}
