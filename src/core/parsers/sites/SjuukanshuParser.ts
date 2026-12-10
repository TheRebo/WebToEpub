import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("sj.uukanshu.com", () => new SjuukanshuParser());

export class SjuukanshuParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("#listCont .ml-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#bookContent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.bookname");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h3");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book-info");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc")];
    }
}
