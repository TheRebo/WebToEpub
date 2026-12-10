import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface MangadexFeedChapter {
    id: string;
    attributes: {
        volume?: string | null;
        chapter?: string | null;
        title?: string | null;
    };
}

interface MangadexFeedResponse {
    data: MangadexFeedChapter[];
}

interface MangadexAtHomeResponse {
    baseUrl: string;
    chapter: {
        hash: string;
        data: string[];
    };
}

parserFactory.register("mangadex.org", () => new MangadexParser());
parserFactory.register("api.mangadex.org", () => new MangadexParser());

export class MangadexParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const mangaId = new URL(dom.baseURI).pathname.split("/")[2];
        const feedUrl = new URL(`https://api.mangadex.org/manga/${mangaId}/feed`);
        feedUrl.searchParams.set("translatedLanguage[]", "en");
        const json = (await HttpClient.fetchJson<MangadexFeedResponse>(feedUrl.href)).json;
        return json.data.map(this.buildChapterInfo);
    }

    buildChapterInfo(json: MangadexFeedChapter) {
        let title = "";
        const attributes = json.attributes;
        if (attributes.volume) {
            title = "Volume: " + attributes.volume + " ";
        }
        if (attributes.chapter) {
            title += "Chapter: " + attributes.chapter + " ";
        }
        if (attributes.title) {
            title += attributes.title;
        }
        return {
            title: title.trim(),
            sourceUrl: `https://api.mangadex.org/at-home/server/${json.id}`,
        };
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".title p");
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "[style='grid-area: art;']");
    }

    override async fetchChapter(url: string) {
        const options = {};
        const json = (await HttpClient.fetchJson<MangadexAtHomeResponse>(url, options)).json;
        return MangadexParser.jsonToHtmlWithImgTags(url, json);
    }

    static jsonToHtmlWithImgTags(pageUrl: string, json: MangadexAtHomeResponse) {
        const newDoc = Parser.makeEmptyDocForContent(pageUrl);
        const baseUrl = json.baseUrl + "/data/" + json.chapter.hash + "/";
        for (const data of json.chapter.data) {
            const img = newDoc.dom.createElement("img");
            img.src = baseUrl + data;
            newDoc.content.appendChild(img);
        }
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.md-md-container")].filter(
            (row) => row.querySelector("img, button") === null,
        );
    }
}
