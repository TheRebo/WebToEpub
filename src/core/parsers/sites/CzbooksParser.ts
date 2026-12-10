import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("czbooks.net", () => new CzbooksParser());

export class CzbooksParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-detail .title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".novel-detail span.author a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".name");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel-detail");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".description")];
    }
}
