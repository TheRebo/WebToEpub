import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("ffxs8.com", () => new Ffxs8Parser());

export class Ffxs8Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.catalog");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.article h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover");
    }

    override async fetchChapter(url: string) {
        return (await HttpClient.wrapFetch(url, this.makeOptions())).responseXML;
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gb2312"),
        };
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.descInfo")];
    }
}
