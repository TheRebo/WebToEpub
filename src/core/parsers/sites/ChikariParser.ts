import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("chikari.moe", () => new ChikariParser());

interface ChikariChapterItem {
    number: number | string;
    title: string;
}

interface ChikariChapterListResponse {
    total: number;
    items: ChikariChapterItem[];
}

interface ChikariChapterReadResponse {
    body?: string;
}

export class ChikariParser extends Parser {
    apiBase: string = "";
    pageSize: number = 0;

    constructor() {
        super();
        this.minimumThrottle = 500;
        this.apiBase = "https://chikari.moe/api";
        this.pageSize = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        return (
            dom.querySelector("a[href^='/authors/']")?.textContent.trim() ??
            super.extractAuthor(dom)
        );
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.ring-border\\/50");
    }

    extractSlug(dom: Document) {
        const match = dom.baseURI.match(/\/novels\/([^/?#]+)/);
        if (!match) {
            throw new Error("Unable to find novel slug in url.");
        }
        return match[1];
    }

    async fetchApiJson<T>(path: string): Promise<T> {
        const response = await HttpClient.fetchJson<T>(`${this.apiBase}${path}`);
        return response.json;
    }

    override async getChapterUrls(dom: Document) {
        const slug = this.extractSlug(dom);
        const allChapters: ChikariChapterItem[] = [];
        let offset = 0;
        let total = Infinity;

        while (offset < total) {
            const page = await this.fetchApiJson<ChikariChapterListResponse>(
                `/novels/${slug}/chapters?order=desc&limit=${this.pageSize}&offset=${offset}`,
            );
            total = page.total;
            allChapters.push(...page.items);
            offset += this.pageSize;
        }

        return allChapters.reverse().map((chapter) => ({
            sourceUrl: `https://chikari.moe/novels/${slug}/chapter/${chapter.number}`,
            title: chapter.title,
        }));
    }

    extractChapterInfo(url: string) {
        const match = url.match(/\/novels\/([^/]+)\/chapter\/([^/?#]+)/);
        if (!match) {
            throw new Error("Unable to find chapter info in " + url);
        }
        return { slug: match[1], number: match[2] };
    }

    override async fetchChapter(url: string) {
        const { slug, number } = this.extractChapterInfo(url);
        const chapterData = await this.fetchApiJson<ChikariChapterReadResponse>(
            `/novels/${slug}/chapters/${number}/read`,
        );
        if (!chapterData?.body) {
            throw new Error("Unexpected chapter response for " + url);
        }

        const newDoc = Parser.makeEmptyDocForContent(url);
        Parser.addTextToChapterContent(newDoc, chapterData.body);
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }
}
