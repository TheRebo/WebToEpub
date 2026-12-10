import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("botitranslation.com", () => new BotitranslationParser());
parserFactory.register("mystorywave.com", () => new BotitranslationParser());

interface BotiChapterEntry {
    id: number | string;
    title: string;
    paywallStatus: string;
    tier: number;
}

interface BotiChapterListResponse {
    data: {
        totalCount: number;
        list: BotiChapterEntry[];
    };
}

interface BotiChapterResponse {
    data: {
        title: string;
        content: string;
    };
}

export class BotitranslationParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const regex = /\/book\/[0-9]+/;
        const bookid = dom.baseURI.match(regex)?.[0].slice(6);
        let data = (
            await HttpClient.fetchJson<BotiChapterListResponse>(
                "https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/page?sortDirection=ASC&bookId=" +
                    bookid +
                    "&pageNumber=1&pageSize=100",
            )
        ).json;
        const totalCount = data.data.totalCount;
        if (totalCount > 100) {
            data = (
                await HttpClient.fetchJson<BotiChapterListResponse>(
                    "https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/page?sortDirection=ASC&bookId=" +
                        bookid +
                        "&pageNumber=1&pageSize=" +
                        totalCount,
                )
            ).json;
        }
        const ChapterArray = data.data.list;
        const ChapterArrayFree = ChapterArray.map((a) => ({
            sourceUrl: "https://www.botitranslation.com/chapter/" + a.id,
            title: a.title,
            isIncludeable: a.paywallStatus === "free" && a.tier === 0,
        }));
        return ChapterArrayFree;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".book-name");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".author-name");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover-container");
    }

    override async fetchChapter(url: string) {
        const restUrl = this.toRestUrl(url);
        const json = (await HttpClient.fetchJson<BotiChapterResponse>(restUrl)).json;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        const leaves = url.split("/");
        const id = (leaves[leaves.length - 1] ?? "").split("-")[0];
        return "https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/" + id;
    }

    buildChapter(json: BotiChapterResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.data.title;
        newDoc.content.appendChild(title);
        const content = util.sanitize(json.data.content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#about-panel.synopsis")];
    }
}
