import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("4ksw.com", () => new _4kswParser());

export class _4kswParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.list-charts");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content-body");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".panel-heading");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".info1");
    }

    override async fetchChapter(url: string) {
        const options = { makeTextDecoder: () => new TextDecoder("gbk") };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".info2 div")];
    }
}
