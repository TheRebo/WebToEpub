import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface DaoBookInfo {
    novel_id: string | number;
    title: string;
    author: string;
    tags: string[];
    status: string | string[];
    category: string | string[];
    description: string;
    img: string | null;
}

interface DaoChapterMetaItem {
    b_name: string;
    chapter_no: string | number;
    title: string;
    is_locked: boolean;
}

interface DaoChaptersResponse {
    pageCount: number;
    result: DaoChapterMetaItem[];
}

interface DaoChapterResponse {
    title: string;
    content: string;
}

parserFactory.register("dao-divine-tl.com", () => new DaoDivineTlParser());

export class DaoDivineTlParser extends Parser {
    title = "";
    author = "";
    tags: string[] = [];
    description = "";
    img: string | null = null;

    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const regex = /\/book\/.+/;
        const title = dom.baseURI.match(regex)?.[0].slice(6) ?? "";
        const bookinfo = (
            await HttpClient.fetchJson<DaoBookInfo>(
                "https://api.dao-divine-tl.com/api/bookdata/filter?b_name=" + title,
            )
        ).json;
        const novel_id = bookinfo.novel_id;
        let pageCount = 1;
        let chapters: Chapter[] = [];
        for (let i = 1; i <= pageCount; i++) {
            await this.rateLimitDelay();
            const chapterJsons = (
                await HttpClient.fetchJson<DaoChaptersResponse>(
                    "https://api.dao-divine-tl.com/api/book/getChapterMetadata?b_name=" +
                        novel_id +
                        "&page=" +
                        i,
                )
            ).json;
            const partialList = this.chaptersFromJson(chapterJsons);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
            if (i === 1) {
                pageCount = chapterJsons.pageCount;
            }
        }
        return chapters;
    }

    chaptersFromJson(json: DaoChaptersResponse) {
        return json.result.map((a) => ({
            sourceUrl: "https://www.dao-divine-tl.com/book/" + a.b_name + "/" + a.chapter_no,
            title: a.title,
            isIncludeable: !a.is_locked,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const regex = /\/book\/.+/;
        const title = dom.baseURI.match(regex)?.[0].slice(6) ?? "";
        const bookinfo = (
            await HttpClient.fetchJson<DaoBookInfo>(
                "https://api.dao-divine-tl.com/api/bookdata/filter?b_name=" + title,
            )
        ).json;
        this.title = bookinfo.title;
        this.author = bookinfo.author;
        this.tags = bookinfo.tags;
        this.tags = this.tags.concat(bookinfo.status);
        this.tags = this.tags.concat(bookinfo.category);
        this.description = bookinfo.description;
        this.img = bookinfo.img;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractSubject() {
        const tags = this.tags;
        return tags.join(", ");
    }

    override extractDescription() {
        return this.description.trim();
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override async fetchChapter(url: string) {
        const restUrl = this.toRestUrl(url);
        const json = (await HttpClient.fetchJson<DaoChapterResponse>(restUrl)).json;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        const leaves = url.split("/");
        const id = leaves[leaves.length - 2] ?? "";
        const chapternumber = leaves[leaves.length - 1] ?? "";
        return (
            "https://api.dao-divine-tl.com/api/book/getChapter?b_name=" +
            id +
            "&chapter=" +
            chapternumber
        );
    }

    buildChapter(json: DaoChapterResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.title;
        newDoc.content.appendChild(title);
        const lines = json.content.replace("\n\n", "\n").split("\n");
        const br = newDoc.dom.createElement("br");
        for (const element of lines) {
            const pnode = newDoc.dom.createElement("p");
            pnode.textContent = element;
            newDoc.content.appendChild(pnode);
            newDoc.content.appendChild(br);
        }
        return newDoc.dom;
    }
}
