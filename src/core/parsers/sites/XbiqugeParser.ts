import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("xbiquge.so", () => new XbiqugeParser());

export class XbiqugeParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div#list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractLanguage() {
        return "cn";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.bookname h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#fmimg");
    }

    override async fetchChapter(url: string) {
        // site does not tell us gbk is used to encode text
        const options = {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#info")];
    }
}
