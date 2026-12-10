import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelhold.com", () => new NovelholdParser());

export class NovelholdParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div#morelist");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".detail p")?.textContent?.split("：")[1];
        return authorLabel ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".bookimg");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".content")];
    }
}
