import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface MtlarchiveDetailsResponse {
    data?: {
        id?: string | number;
    };
}

interface MtlarchiveChapterItem {
    title: string;
    chapter_id: string | number;
}

interface MtlarchiveChaptersResponse {
    data?: {
        chapters?: MtlarchiveChapterItem[];
    };
}

interface MtlarchiveChapterContent {
    title: string;
    content: string;
}

interface MtlarchiveChapterContentResponse {
    data?: MtlarchiveChapterContent;
}

parserFactory.register("fictionzone.net", () => new MtlarchiveParser());

// mtlarchive.com and reader-hub.com were previous names of site

export class MtlarchiveParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(dom: Document) {
        const storyId = await this.fetchStoryId(dom.baseURI);
        const json = await this.fetchChaptersJson(storyId);
        return this.jsonToChapterList(json, storyId);
    }

    toChapter(link: HTMLAnchorElement) {
        return {
            title: link.querySelector("span.chapter-title")?.textContent ?? "",
            sourceUrl: link.href,
        };
    }

    async fetchStoryId(url: string): Promise<string | number | null> {
        const path = "/platform/novel-details?slug=" + this.extractSlug(url);
        const json = await this.fetchJsonFromSite<MtlarchiveDetailsResponse>(path);
        return json?.data?.id ?? null;
    }

    async fetchChaptersJson(storyId: string | number | null): Promise<MtlarchiveChapterItem[]> {
        const path = "/platform/chapter-lists?novel_id=" + storyId;
        const json = await this.fetchJsonFromSite<MtlarchiveChaptersResponse>(path);
        return json?.data?.chapters ?? [];
    }

    jsonToChapterList(json: MtlarchiveChapterItem[], storyId: string | number | null) {
        return json.map((c) => ({
            title: c.title,
            sourceUrl: `https://fictionzone.net/platform/chapter-content?novel_id=${storyId}&chapter_id=${c.chapter_id}&&highlight=true`,
        }));
    }

    extractSlug(url: string) {
        return url.split("/").pop();
    }

    async fetchJsonFromSite<T>(path: string): Promise<T> {
        const payload = `{"path": "${path}",` + '"method": "get" }';
        const options = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            credentials: "include" as const,
            body: payload,
        };
        const json = (
            await HttpClient.fetchJson(
                "https://fictionzone.net/api/__api_party/fictionzone",
                options,
            )
        ).json;
        return json as T;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.novel-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".metadata-value");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override async fetchChapter(url: string) {
        const path = url.replace("https://fictionzone.net", "");
        const json = await this.fetchJsonFromSite<MtlarchiveChapterContentResponse>(path);
        return this.buildChapter(json.data ?? { title: "", content: "" }, url);
    }

    buildChapter(json: MtlarchiveChapterContent, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.title;
        newDoc.content.appendChild(title);
        Parser.addTextToChapterContent(newDoc, json.content);
        return newDoc.dom;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover-image-wrapper");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".synopsis-text")];
    }
}
