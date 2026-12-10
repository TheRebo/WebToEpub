import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("lunarx.to", () => new LunarxParser());

export const LUNARX_API_URL = "https://api.lunarx.to/api";
export const LUNARX_SITE_URL = "https://lunarx.to";
export const LUNARX_CONTENT_SELECTOR = "div.font-mono.leading-relaxed.select-none";
export const LUNARX_MINIMUM_THROTTLE_MS = 3000;
export const LUNARX_TAB_LOAD_TIMEOUT_MS = 30000;
export const LUNARX_CONTENT_TIMEOUT_MS = 30000;
export const LUNARX_FALLBACK_LANGUAGE = "en";

interface LunarxMetadataResponse {
    novel?: {
        title?: string;
        author?: string;
        chapters?: number | string;
    };
}

interface LunarxMetadata {
    title?: string;
    author?: string;
}

interface LunarxChapterItem {
    chapter: number;
    language: string;
    chapter_title: string;
    is_coming_soon?: boolean;
}

interface LunarxChaptersResponse {
    chapters: LunarxChapterItem[];
}

interface LunarxTab {
    id?: number;
    status?: string;
    url?: string;
}

interface LunarxExtensionApi {
    tabs: {
        create(options: { active?: boolean; url?: string }): Promise<LunarxTab>;
        remove(tabId: number): Promise<void>;
        get(tabId: number): Promise<LunarxTab>;
        onUpdated: {
            addListener(
                listener: (tabId: number, changeInfo: { status?: string }, tab: LunarxTab) => void,
            ): void;
            removeListener(
                listener: (tabId: number, changeInfo: { status?: string }, tab: LunarxTab) => void,
            ): void;
        };
        onRemoved: {
            addListener(listener: (tabId: number) => void): void;
            removeListener(listener: (tabId: number) => void): void;
        };
    };
    scripting: {
        executeScript(options: {
            target: { tabId: number };
            func: (selector: string, timeoutMs: number) => Promise<string | null>;
            args: [string, number];
        }): Promise<Array<{ result?: string | null }>>;
    };
}

export const LUNARX_URLS = {
    metadata: (slug: string) => `${LUNARX_API_URL}/novels/title/${slug}`,
    chapterList: (slug: string) => `${LUNARX_API_URL}/novels/chapters/${slug}`,
    chapterCount: (slug: string) => `${LUNARX_API_URL}/novels?slug=${encodeURIComponent(slug)}`,
    chapter: (slug: string, number: number, language: string) =>
        `${LUNARX_SITE_URL}/novel/${slug}/${number}?lang=${language}`,
};

export const LUNARX_API_MAPPERS = {
    metadata: (response: LunarxMetadataResponse): LunarxMetadata => ({
        title: response?.novel?.title,
        author: response?.novel?.author,
    }),
    chapters: (response: LunarxChaptersResponse, slug: string) =>
        response.chapters
            .sort((a, b) => a.chapter - b.chapter)
            .map((chapter) => ({
                sourceUrl: LUNARX_URLS.chapter(slug, chapter.chapter, chapter.language),
                title: chapter.chapter_title,
                isIncludeable: !chapter.is_coming_soon,
            })),
    chapterCount: (response: LunarxMetadataResponse) => Number(response.novel?.chapters),
};

export class LunarxParser extends Parser {
    novelSlug: string | null = null;
    novelMetadata: LunarxMetadata | null = null;

    constructor() {
        super();
        this.minimumThrottle = LUNARX_MINIMUM_THROTTLE_MS;
        this.novelSlug = null;
        this.novelMetadata = null;
    }

    override async loadEpubMetaInfo(dom: Document) {
        this.novelSlug = new URL(dom.baseURI).pathname.split("/")[2] ?? null;
        const response = await HttpClient.fetchJson<LunarxMetadataResponse>(
            LUNARX_URLS.metadata(this.novelSlug ?? ""),
        );
        this.novelMetadata = LUNARX_API_MAPPERS.metadata(response.json);
    }

    override extractTitleImpl(dom: Document) {
        return this.novelMetadata?.title || super.extractTitleImpl(dom);
    }

    override extractAuthor(dom: Document) {
        return this.novelMetadata?.author || super.extractAuthor(dom);
    }

    override async getChapterUrls() {
        const slug = this.novelSlug ?? "";
        const { json: chapterList } = await HttpClient.fetchJson<LunarxChaptersResponse>(
            LUNARX_URLS.chapterList(slug),
        );
        const chapters = LUNARX_API_MAPPERS.chapters(chapterList, slug);
        if (chapters.length === 0) {
            return this.getChapterUrlsFromCount();
        }
        return chapters;
    }

    override async fetchChapter(url: string) {
        const html = await this.captureChapterHtmlInTab(url);
        const chapter = Parser.makeEmptyDocForContent(url);
        util.moveChildElements(util.sanitize(html).body, chapter.content);
        return chapter.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    async getChapterUrlsFromCount() {
        await this.rateLimitDelay();
        const slug = this.novelSlug ?? "";
        const { json: novelDetails } = await HttpClient.fetchJson<LunarxMetadataResponse>(
            LUNARX_URLS.chapterCount(slug),
        );
        const chapterCount = LUNARX_API_MAPPERS.chapterCount(novelDetails);
        if (!Number.isSafeInteger(chapterCount) || chapterCount <= 0) {
            throw new Error(
                `Could not find chapters for ${this.novelSlug}. This parser does not currently handle this site's epubs.`,
            );
        }

        // With only a count, this fallback depends on consecutive chapter numbers
        // starting at one and availability in the fallback language.
        return Array.from({ length: chapterCount }, (_, index) => ({
            sourceUrl: LUNARX_URLS.chapter(slug, index + 1, LUNARX_FALLBACK_LANGUAGE),
            title: `Chapter ${index + 1}`,
        }));
    }

    /**
     * A live tab lets the site's scripts render chapter text before capture.
     *
     * @param {string} url Chapter page URL.
     * @returns {Promise<string>} Chapter HTML. Rejects if loading or capture fails.
     */
    async captureChapterHtmlInTab(url: string) {
        const extensionApi = (typeof browser === "undefined"
            ? chrome
            : browser) as unknown as LunarxExtensionApi;
        const tab = await extensionApi.tabs.create({
            active: false,
            url,
        });
        if (tab.id === undefined) {
            throw new Error("Failed to open chapter tab.");
        }
        const tabId = tab.id;

        try {
            await this.waitForTabLoad(tabId, extensionApi);

            const html = await this.readChapterHtmlFromTab(tabId, extensionApi);
            if (html === null) {
                throw new Error("Timed out waiting for chapter content.");
            }

            return html;
        } finally {
            await extensionApi.tabs
                .remove(tabId)
                // Catching here because cleanup error is minor and marking a
                // downloaded chapter as failure because tab cleanup isn't a
                // worthy tradeoff
                .catch((error: unknown) => console.warn(error));
        }
    }

    /**
     * @param {number} tabId ID of the loaded chapter tab.
     * @param {object} extensionApi Browser extension API namespace (browser or chrome).
     * @returns {Promise<string|null>} Chapter HTML, or null if content never appears.
     * Injection failures reject the promise.
     */
    async readChapterHtmlFromTab(tabId: number, extensionApi: LunarxExtensionApi) {
        // Injected code runs in the chapter page, without access to parser constants.
        const args: [string, number] = [LUNARX_CONTENT_SELECTOR, LUNARX_CONTENT_TIMEOUT_MS];
        const [injection] = await extensionApi.scripting.executeScript({
            target: { tabId },
            func: this.waitForChapterHtml,
            args,
        });
        return injection?.result ?? null;
    }

    /**
     * @param {number} tabId ID of the chapter tab.
     * @param {object} extensionApi Browser extension API namespace (browser or chrome).
     * @returns {Promise<void>} Resolves on page load. Rejects on timeout, tab closure,
     * or failure to look up the tab. Page load does not imply chapter text is ready.
     */
    waitForTabLoad(tabId: number, extensionApi: LunarxExtensionApi): Promise<void> {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                finish(new Error("Timed out loading the chapter tab."));
            }, LUNARX_TAB_LOAD_TIMEOUT_MS);

            function finish(error?: unknown) {
                clearTimeout(timeout);
                extensionApi.tabs.onUpdated.removeListener(onUpdated);
                extensionApi.tabs.onRemoved.removeListener(onRemoved);
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            }

            function onUpdated(
                updatedTabId: number,
                changeInfo: { status?: string },
                tab: LunarxTab,
            ) {
                if (
                    updatedTabId === tabId &&
                    changeInfo.status === "complete" &&
                    tab.url !== "about:blank"
                ) {
                    finish();
                }
            }

            function onRemoved(removedTabId: number) {
                if (removedTabId === tabId) {
                    finish(new Error("The chapter tab was closed."));
                }
            }

            extensionApi.tabs.onUpdated.addListener(onUpdated);
            extensionApi.tabs.onRemoved.addListener(onRemoved);

            extensionApi.tabs.get(tabId).then((tab) => {
                if (tab.status === "complete" && tab.url !== "about:blank") {
                    finish();
                }
            }, finish);
        });
    }

    /**
     * Keep this as an arrow-function field: the scripting API serializes it into an
     * expression for the injected call. Method syntax would be invalid there.
     *
     * @param {string} selector CSS selector for the chapter text container.
     * @param {number} timeoutMs Maximum time to wait for nonempty chapter text.
     * @returns {Promise<string|null>} Container HTML, or null on timeout.
     */
    waitForChapterHtml = (selector: string, timeoutMs: number): Promise<string | null> => {
        return new Promise((resolve) => {
            const observer = new MutationObserver(checkContent);
            const timeout = setTimeout(() => finish(null), timeoutMs);

            observer.observe(document.documentElement, {
                childList: true,
                subtree: true,
                characterData: true,
                attributes: true,
                attributeFilter: ["class"],
            });

            checkContent();

            function checkContent() {
                const content = document.querySelector(selector);
                if (!content?.textContent.trim()) {
                    return;
                }

                finish(content.innerHTML);
            }

            function finish(html: string | null) {
                observer.disconnect();
                clearTimeout(timeout);
                resolve(html);
            }
        });
    };
}
