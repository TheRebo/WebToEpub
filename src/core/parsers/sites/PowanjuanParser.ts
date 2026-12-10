import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("powanjuan.cc", () => new PowanjuanParser());

export class PowanjuanParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.catalog");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#mycontent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractLanguage() {
        return "zh";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override async fetchChapter(url: string) {
        const options = { makeTextDecoder: () => new TextDecoder("gb2312") };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".descTip, .descInfo")];
    }
}
