import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("novelarchive.cc", () => new NovelArchiveParser());

interface NovelArchiveNovelResponse {
    novel?: {
        chapter_names?: string[];
    };
}

interface NovelArchiveChapterResponse {
    chapter?: {
        content?: string;
    };
}

export class NovelArchiveParser extends Parser {
    apiBase: string = "";

    constructor() {
        super();
        this.minimumThrottle = 500;
        this.apiBase = "https://novelarchive.cc/api";
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#novel-title");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector("#novel-author");
        return author ? author.textContent.trim() : super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#novel-cover");
    }

    extractNovelId(dom: Document) {
        const match = dom.baseURI.match(/[?&]id=([^&#]+)/);
        if (!match) {
            throw new Error("Unable to find novel id in url.");
        }
        return match[1];
    }

    async fetchApiJson<T>(path: string): Promise<T> {
        const response = await HttpClient.fetchJson<T>(`${this.apiBase}${path}`);
        return response.json;
    }

    override async getChapterUrls(dom: Document) {
        const novelId = this.extractNovelId(dom);
        const data = await this.fetchApiJson<NovelArchiveNovelResponse>(`/novels/${novelId}`);

        const names = data?.novel?.chapter_names;
        if (!Array.isArray(names)) {
            throw new Error("Unexpected novel response for id " + novelId);
        }

        return names.map((name, index) => ({
            sourceUrl: `${this.apiBase}/novels/${novelId}/chapters/${index + 1}`,
            title: name,
        }));
    }

    override async fetchChapter(url: string) {
        const response = await HttpClient.fetchJson<NovelArchiveChapterResponse>(url);
        const chapterData = response.json?.chapter;
        if (!chapterData?.content) {
            throw new Error("Unexpected chapter response for " + url);
        }

        const newDoc = Parser.makeEmptyDocForContent(url);
        Parser.addTextToChapterContent(newDoc, chapterData.content);
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }
}
