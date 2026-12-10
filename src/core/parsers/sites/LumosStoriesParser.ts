import { Parser, type Chapter } from "../parser";
import {
    HttpClient,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("lumostories.com", () => new LumosStoriesParser());
parserFactory.register("api.lumostories.com", () => new LumosStoriesParser());
parserFactory.register("yoru.world", () => new YoruworldParer());
parserFactory.register("api.yoru.world", () => new YoruworldParer());

/**
 * @typedef {"free"|"premium"|"preview"} Strategy
 *
 * @typedef {{strategy: Strategy, first_n_chapters: number | null, last_n_chapters: number | null}} Paywall
 */

type Strategy = "free" | "premium" | "preview" | "freemium";

interface Paywall {
    strategy: Strategy;
    first_n_chapters: number | null;
    last_n_chapters: number | null;
}

interface LumosChapter {
    id: number | string;
    number: number;
    title: string;
    release_date: string | Date;
}

interface LumosChapterWithPos extends LumosChapter {
    pos: number;
}

interface LumosBook {
    name: string;
    author: {
        username: string;
    };
    summary?: string;
    tags: Array<{ name: string }>;
    paywall: Paywall;
    chapters: LumosChapter[];
}

export class LumosStoriesParser extends Parser {
    title: string = "";
    author: string = "";
    description: string | undefined = undefined;
    subject: string = "";

    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    getApiBaseUrl() {
        return "https://api.lumostories.com/api/v1";
    }

    /**
     * @param {HTMLDocument} dom
     * @returns {String}
     */
    getBookId(dom: Document) {
        // URI looks like
        //https://lumostories.com/en/story/216/chapters/
        // https://lumostories.com/en/story/216/
        return dom.baseURI.split("/")[5];
    }

    /**
     * @param {{pos: number, number: number, release_date: Date}} chapter
     * @param {Paywall} paywall
     * @returns
     */
    isPaywalled(chapter: LumosChapterWithPos, paywall: Paywall) {
        if (paywall.first_n_chapters != null && chapter.number <= paywall.first_n_chapters)
            return false;
        if (paywall.last_n_chapters != null && chapter.pos > paywall.last_n_chapters) return false;

        return true;
    }

    /**
     * @param {{pos: number, number: number, release_date: Date}} chapter
     * @param {Paywall} paywall
     * @returns {boolean}
     */
    isChapterIncludable(chapter: LumosChapterWithPos, paywall: Paywall) {
        if (
            (paywall.strategy === "premium" || paywall.strategy === "freemium") &&
            this.isPaywalled(chapter, paywall)
        ) {
            return false;
        }

        return new Date() >= new Date(chapter.release_date);
    }

    /**
     * @param {HTMLDocument} dom
     */
    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const id = this.getBookId(dom);
        const book = (await HttpClient.fetchJson<LumosBook>(`${this.getApiBaseUrl()}/books/${id}`))
            .json;

        /**
         * @type Paywall
         */
        const paywall = book.paywall;

        return book.chapters
            .map((ch) => {
                return {
                    sourceUrl: `${this.getApiBaseUrl()}/book_chapters/${ch.id}/content?title=${ch.title}`,
                    title: `Chapter ${ch.number} - ${ch.title}`,
                    isIncludeable: this.isChapterIncludable(
                        {
                            pos: book.chapters.length - ch.number,
                            ...ch,
                        },
                        paywall,
                    ),
                };
            })
            .reverse();
    }

    /**
     * @param {HTMLDocument} dom
     */
    override async loadEpubMetaInfo(dom: Document) {
        const id = this.getBookId(dom);
        const book = (await HttpClient.fetchJson<LumosBook>(`${this.getApiBaseUrl()}/books/${id}`))
            .json;
        this.title = book.name;
        this.author = book.author.username;
        this.description = book.summary?.trim();
        this.subject = book.tags.map((tag) => tag.name).join(", ");
        return;
    }

    override extractTitleImpl(): Element | string | null | undefined {
        return this.title;
    }

    override extractAuthor(): string | null | undefined {
        return this.author;
    }

    override extractDescription(): string | null | undefined {
        return this.description;
    }

    override extractSubject(): string | null | undefined {
        return this.subject;
    }

    /**
     * @param {HTMLDocument} dom
     */
    override findContent(dom: Document): Element | null {
        return dom.querySelector("body");
    }

    /**
     * @param {HTMLDocument} dom
     */
    override findCoverImageUrl(dom: Document): string | null {
        const title = dom.querySelector("h1")?.textContent ?? "";
        const img = [...dom.querySelectorAll<HTMLImageElement>("img[alt]")].find(
            (el) => el.getAttribute("alt") === title,
        );

        return img?.src ?? null;
    }

    /**
     * @param {String} url
     */
    override async fetchChapter(url: string) {
        const search = new URLSearchParams(new URL(url).search);
        const chapterUrl = (await HttpClient.fetchText(url.replace(/\?.*$/, ""))).replaceAll(
            '"',
            "",
        );
        /** @type {HTMLDocument} */
        const html = (await HttpClient.wrapFetch(chapterUrl, { parser: this })).responseXML;

        const title = search.get("title");

        if (title) {
            const body = html.querySelector("body");
            if (body !== null) {
                const h1 = html.createElement("h1");
                h1.textContent = title;
                body.prepend(h1);
            }
        }

        return html;
    }

    override isCustomError(response: WrappedResponse) {
        const hasError = response?.responseXML.querySelector("error");

        if (!hasError) return false;

        return true;
    }

    override setCustomErrorResponse(
        url: string,
        wrapOptions: WrapOptions,
        checkedresponse: WrappedResponse,
    ) {
        const errorEl = checkedresponse?.responseXML?.querySelector("error");
        if (!errorEl) return undefined;
        const newresp: CustomErrorResult = {};
        newresp.url = url;
        newresp.wrapOptions = wrapOptions;
        newresp.response = {};
        newresp.response.url = checkedresponse.response.url;
        newresp.response.status = 403;
        const message = errorEl.textContent?.trim();
        if (message) newresp.errorMessage = message;
        return newresp;
    }
}

export class YoruworldParer extends LumosStoriesParser {
    constructor() {
        super();
    }

    override getApiBaseUrl() {
        return "https://api.yoru.world/api/v1";
    }
}
