import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText, FetchErrorHandler } from "../runtime";
import { ImageCollector } from "../image-collector";

parserFactory.register("wattpad.com", () => new WattpadParser());
HttpClient.blockedSites.add("wattpad.com");

interface WattpadResponseLike {
    url?: string;
    status?: number;
    bodyUsed?: boolean;
    ok?: boolean;
    redirected?: boolean;
    statusText?: string;
    type?: string;
}

interface WattpadPart {
    url: string;
    title: string;
}

interface WattpadStoryResponse {
    parts: WattpadPart[];
}

interface WattpadChapterMetadata {
    pages: number;
    text_url: {
        refresh_token: string;
        text: string;
    };
}

interface WattpadExtraUris {
    pages: number;
    refreshToken?: string;
    uriStart?: string;
    uriEnd?: string;
}

interface WattpadRefreshResponse {
    token?: string;
}

export class WattpadFetchErrorHandler extends FetchErrorHandler {
    constructor() {
        super();
    }

    override onResponseError(
        url: string,
        wrapOptions: unknown,
        response: WattpadResponseLike,
        errorMessage?: string,
    ) {
        if (response.status === 405) {
            const ret: WattpadResponseLike = {
                bodyUsed: response.bodyUsed,
                ok: response.ok,
                redirected: response.redirected,
                status: 403,
                statusText: response.statusText,
                type: response.type,
                url: response.url,
            };
            return super.onResponseError(url, wrapOptions, ret, errorMessage);
        }
        return super.onResponseError(url, wrapOptions, response, errorMessage);
    }
}

export class WattpadImageCollector extends ImageCollector {
    constructor() {
        super();
    }

    override extractWrappingUrl(element: Element) {
        const url = super.extractWrappingUrl(element);
        return this.removeSizeParamsFromQuery(url);
    }

    removeSizeParamsFromQuery(originalUrl: string) {
        const url = new URL(originalUrl);
        if (!url.hostname.toLowerCase().includes("wattpad")) {
            return originalUrl;
        }
        url.search = "";
        return url.href;
    }
}

export class WattpadParser extends Parser {
    constructor() {
        super(new WattpadImageCollector());
        this.minimumThrottle = 3000;
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.table-of-contents");
        if (menu == null) {
            return this.fetchChapterList(dom);
        }
        return util.hyperlinksToChapterList(menu);
    }

    async fetchChapterList(dom: Document) {
        const storyId = WattpadParser.extractIdFromUrl(dom.baseURI);
        const chaptersUrl = `https://www.wattpad.com/api/v3/stories/${storyId}`;
        const json = (await HttpClient.fetchJson<WattpadStoryResponse>(chaptersUrl)).json;
        return json.parts.map((p) => ({ sourceUrl: p.url, title: p.title }));
    }

    static extractIdFromUrl(url: string) {
        const path = new URL(url).pathname;
        const part = path.split("/").filter((s) => s.includes("-"))[0] ?? "";
        return part.split("-")[0] ?? "";
    }

    override async fetchChapter(url: string) {
        const options = {
            errorHandler: new WattpadFetchErrorHandler(),
        };
        const dom = (await HttpClient.wrapFetch(url, options)).responseXML;
        const extraUris = this.findURIsWithRestOfChapterContent(dom);
        return this.fetchAndAddExtraContentForChapter(dom, extraUris);
    }

    findURIsWithRestOfChapterContent(dom: Document): WattpadExtraUris {
        const info: WattpadExtraUris = { pages: 1 };
        const json = this.findJsonWithRestOfChapterUriInfo(dom) as WattpadChapterMetadata | null;
        if (json != null) {
            info.pages = json.pages;
            info.refreshToken = json.text_url.refresh_token;
            const uri = json.text_url.text;
            const index = uri.indexOf("?");
            info.uriStart = uri.substring(0, index);
            info.uriEnd = uri.substring(index);
        }
        return info;
    }

    findJsonWithRestOfChapterUriInfo(dom: Document) {
        const searchString = '.metadata":{"data":';
        for (const s of [...dom.querySelectorAll("script")]) {
            const source = s.innerHTML;
            const index = source.indexOf(searchString);
            if (0 <= index) {
                return util.locateAndExtractJson(source, searchString);
            }
        }
        return null;
    }

    async fetchAndAddExtraContentForChapter(dom: Document, extraUris: WattpadExtraUris) {
        const extraContent = await this.fetchExtraChapterContent(extraUris);
        this.addExtraContent(dom, extraContent);
        return WattpadParser.removeDuplicateParagraphs(dom);
    }

    async fetchExtraChapterContent(extraUris: WattpadExtraUris) {
        const extraContent: string[] = [];
        for (let page = 2; page <= extraUris.pages; ++page) {
            await this.rateLimitDelay();
            const text = await this.fetchPage(extraUris, page);
            extraContent.push(text);
        }
        return extraContent;
    }

    async fetchPage(extraUris: WattpadExtraUris, page: number) {
        let retry = 4;
        while (0 <= --retry) {
            const url = `${extraUris.uriStart ?? ""}-${page}${extraUris.uriEnd ?? ""}`;
            try {
                const text = await HttpClient.fetchText(url);
                return text;
            } catch {
                try {
                    if (extraUris.refreshToken) {
                        const json = (
                            await HttpClient.fetchJson<WattpadRefreshResponse>(
                                extraUris.refreshToken,
                            )
                        ).json;
                        if (!util.isNullOrEmpty(json.token)) {
                            extraUris.uriEnd = "?" + json.token;
                        }
                    }
                } catch {
                    continue;
                }
            }
        }

        throw new Error("Unable to fetch " + (extraUris.uriStart ?? ""));
    }

    addExtraContent(dom: Document, extraContent: string[]) {
        const content = this.findContent(dom);
        if (content) {
            for (const s of extraContent) {
                const html = this.toHtml(s);
                if (html) {
                    content.appendChild(html);
                }
            }
        }
        return dom;
    }

    static removeDuplicateParagraphs(dom: Document) {
        const s = new Set();
        for (const p of [...dom.querySelectorAll("p[data-p-id]")]) {
            const id = p.getAttribute("data-p-id");
            if (s.has(id)) {
                p.remove();
            } else {
                s.add(id);
            }
        }
        return dom;
    }

    toHtml(extraContent: string) {
        return util.sanitize("<div>" + extraContent + "</div>").querySelector("div");
    }

    override findContent(dom: Document) {
        return dom.querySelector("div[data-page-number]");
    }

    // title of the story  (not to be confused with title of each chapter)
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.story-info span.sr-only");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.af6dp a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div._9c7jH a")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.glL-c")?.textContent?.trim() ?? "";
    }

    // custom cleanup of content
    override removeUnwantedElementsFromContentElement(element: Element) {
        const keep = [...element.querySelectorAll("p")];
        util.removeElements([...element.children]);
        for (const e of keep) {
            element.appendChild(e);
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    // individual chapter titles are not inside the content element
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div[data-testid='cover']");
    }
}
