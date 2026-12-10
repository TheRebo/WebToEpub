import { Parser, type Chapter } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("app.yoru.world", () => new AppYoruWorldParser());

interface AppYoruWorldChapter {
    id: number | string;
    title: string;
    number: number;
}

interface AppYoruWorldBook {
    title: string;
    author: {
        display_name: string;
    };
    tags: Array<{ name: string }>;
    summary: string;
    cover: {
        id: number | string;
    };
    paywall: {
        first_n_chapters: number | null;
    };
    chapters: AppYoruWorldChapter[];
}

export class AppYoruWorldParser extends Parser {
    title: string = "";
    author: string = "";
    tags: string[] = [];
    description: string = "";
    img: string | null = null;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        // eslint-disable-next-line
        let regex = new RegExp("\/story\/[0-9]+");
        const bookid = dom.baseURI.match(regex)?.[0].slice(7);
        const data = (
            await HttpClient.fetchJson<AppYoruWorldBook>(
                "https://pxp-main-531j.onrender.com/api/v1/books/" + bookid,
            )
        ).json;
        const notInclude = data.paywall.first_n_chapters;
        const ChapterArray = data.chapters;
        const ChapterArrayFree = ChapterArray.map((a) => ({
            sourceUrl: "https://app.yoru.world/en/story/" + bookid + "/read/" + a.id,
            title: a.title,
            isIncludeable: notInclude == null || a.number <= notInclude,
        }));
        return ChapterArrayFree.reverse();
    }

    override async loadEpubMetaInfo(dom: Document) {
        // eslint-disable-next-line
        let regex = new RegExp("\/story\/[0-9]+");
        const bookid = dom.baseURI.match(regex)?.[0].slice(7);
        const bookinfo = (
            await HttpClient.fetchJson<AppYoruWorldBook>(
                "https://pxp-main-531j.onrender.com/api/v1/books/" + bookid,
            )
        ).json;
        this.title = bookinfo.title;
        this.author = bookinfo.author.display_name;
        this.tags = bookinfo.tags.map((a) => a.name);
        this.description = bookinfo.summary;
        this.img = (
            await HttpClient.fetchJson<string>(
                "https://pxp-main-531j.onrender.com/api/v1/aws/s3/" +
                    bookinfo.cover.id +
                    ":sign_get",
            )
        ).json;
        return;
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
        const documenturl = (await HttpClient.fetchJson<string>(restUrl)).json;
        const rawHTML = (await HttpClient.fetchHtml(documenturl)).responseXML;
        return this.buildChapter(rawHTML, url);
    }

    toRestUrl(url: string) {
        const regex = new RegExp("[0-9]+$");
        const id = url.match(regex)?.[0] ?? "";
        return "https://pxp-main-531j.onrender.com/api/v1/book_chapters/" + id + "/content";
    }

    buildChapter(rawHTML: Document, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        newDoc.content.appendChild(rawHTML.body);
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#about-panel.synopsis")];
    }

    override addTitleToContent(webPage: Chapter, content: Element) {
        if (webPage.rawDom != null) {
            const h2 = webPage.rawDom.createElement("h2");
            h2.innerText = (webPage.title ?? "").trim();
            content.prepend(h2);
        }
    }
}
