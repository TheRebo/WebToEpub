import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerDeadSite("trxs.me", () => new TrxsParser());
parserFactory.register("trxs.cc", () => new TrxsParser());
parserFactory.register("tongrenshe.cc", () => new TrxsParser());

export class TrxsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".book_list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".read_chapterDetail");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".read_chapterName.tc h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".pic");
    }

    override extractLanguage() {
        return "zh-CN";
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".infos > h1:nth-child(1)");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".date > span:nth-child(1) > a:nth-child(1)");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override async fetchChapter(url: string) {
        const options = { makeTextDecoder: () => new TextDecoder("gbk") };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".infos > p:nth-child(4)")?.textContent.trim() ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".infos p")];
    }
}
