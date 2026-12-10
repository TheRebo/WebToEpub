import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface WnmtlOrgChapterItem {
    id: number | string;
    chapterOrder: number | string;
    title: string;
}

interface WnmtlOrgTocData {
    totalPages: number;
    list: WnmtlOrgChapterItem[];
}

interface WnmtlOrgTocResponse {
    data: WnmtlOrgTocData;
}

interface WnmtlOrgChapterData {
    chapterOrder: number | string;
    title: string;
    content: string;
}

interface WnmtlOrgChapterResponse {
    data: WnmtlOrgChapterData;
}

//dead url/ parser
parserFactory.register("wnmtl.org", () => new WnmtlOrgParser());

export class WnmtlOrgParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const bookId = this.idFromUrl(dom.baseURI);
        const tocUrl = this.makeTocUrl(bookId, 1);
        let data = (await HttpClient.fetchJson<WnmtlOrgTocResponse>(tocUrl)).json.data;
        let chapters = this.extractPartialChapterListFromJson(data);
        for (const url of this.makeUrlsOfTocPages(bookId, data.totalPages)) {
            data = (await HttpClient.fetchJson<WnmtlOrgTocResponse>(url)).json.data;
            const partialList = this.extractPartialChapterListFromJson(data);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    idFromUrl(url: string) {
        return new URL(url).pathname.split("/").pop()?.split("-")[0] ?? "";
    }

    makeTocUrl(bookId: string, page: number) {
        return (
            "https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/page?sortDirection=ASC" +
            `&bookId=${bookId}&pageNumber=${page}&pageSize=100`
        );
    }

    makeUrlsOfTocPages(bookId: string, totalPages: number) {
        const urls: string[] = [];
        for (let page = 2; page <= totalPages; ++page) {
            urls.push(this.makeTocUrl(bookId, page));
        }
        return urls;
    }

    extractPartialChapterListFromJson(data: WnmtlOrgTocData) {
        return data.list.map((e) => ({
            sourceUrl: `https://wnmtl.org/chapter/${e.id}-dummy`,
            title: `${e.chapterOrder}. ${e.title}`,
        }));
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-name");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-name");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover");
    }

    override async fetchChapter(url: string) {
        const restUrl = this.calcRestUrlForContent(url);
        const data = (await HttpClient.fetchJson<WnmtlOrgChapterResponse>(restUrl)).json.data;
        return WnmtlOrgParser.buildChapter(data, url);
    }

    calcRestUrlForContent(url: string) {
        // assumes chapter URL like https://wnmtl.org/chapter/148888-untitled
        // and REST URL like https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/148888
        const id = this.idFromUrl(url);
        return `https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/${id}`;
    }

    static buildChapter(json: WnmtlOrgChapterData, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = `${json.chapterOrder}. ${json.title}`;
        newDoc.content.appendChild(title);
        const paragraphs = json.content.split("\n").filter((p) => !util.isNullOrEmpty(p));
        for (const text of paragraphs) {
            const p = newDoc.dom.createElement("p");
            p.appendChild(newDoc.dom.createTextNode(text));
            newDoc.content.appendChild(p);
        }
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#about-panel")];
    }
}
