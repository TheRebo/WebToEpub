import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface TapreadChapterListItem {
    chapterId: string | number;
    chapterName: string;
}

interface TapreadTocResponse {
    result: {
        chapterList: TapreadChapterListItem[];
    };
}

interface TapreadChapterResponse {
    result: {
        chapterName: string;
        content: string;
    };
}

parserFactory.register("tapread.com", () => new TapreadParser());

export class TapreadParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let chapters = [...dom.querySelectorAll<HTMLAnchorElement>("a.chapter-item")].map(
            TapreadParser.linkToChapter,
        );
        if (chapters.length === 0) {
            chapters = await this.fetchToc(dom.baseURI);
        }
        return chapters;
    }

    static linkToChapter(link: HTMLAnchorElement) {
        const title = link.querySelector("p");
        title?.querySelector("span")?.remove();
        return {
            sourceUrl: link.href,
            title: title?.textContent ?? "",
        };
    }

    async fetchToc(url: string) {
        const bookId = new URL(url).pathname.split("/").pop() ?? "";
        const body = `bookId=${bookId}`;
        const fetchUrl = "http://www.tapread.com/ajax/book/contents";
        const json = await this.fetchJson<TapreadTocResponse>(fetchUrl, body);
        return json.result.chapterList.map((j) => this.jsonToChapterUrl(j, bookId));
    }

    jsonToChapterUrl(json: TapreadChapterListItem, bookId: string) {
        return {
            sourceUrl: `http://www.tapread.com/book/index/${bookId}/${json.chapterId}`,
            title: json.chapterName,
        };
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-name");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author > span.name");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-img");
    }

    override async fetchChapter(url: string) {
        const parts = new URL(url).pathname.split("/");
        const chapterId = parts.pop();
        const bookId = parts.pop();
        const body = `bookId=${bookId}&chapterId=${chapterId}`;
        const fetchUrl = "http://www.tapread.com/ajax/book/chapter";
        const json = await this.fetchJson<TapreadChapterResponse>(fetchUrl, body);
        return TapreadParser.jsonToHtml(json, fetchUrl);
    }

    async fetchJson<T>(url: string, body: string): Promise<T> {
        const options = {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            },
            credentials: "include" as const,
            body: body,
        };
        return (await HttpClient.fetchJson<T>(url, options)).json;
    }

    static jsonToHtml(json: TapreadChapterResponse, fetchUrl: string) {
        const newDoc = Parser.makeEmptyDocForContent(fetchUrl);
        const header = newDoc.dom.createElement("h1");
        header.textContent = json.result.chapterName;
        newDoc.content.appendChild(header);
        const content = util.sanitize(json.result.content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.synopsis p.desc")];
    }
}
