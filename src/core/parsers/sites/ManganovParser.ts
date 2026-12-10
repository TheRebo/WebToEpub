import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("manganov.com", () => new ManganovParser());

export class ManganovParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = [...dom.querySelectorAll("ul.chapter-list-wrapper")].pop();
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.mn-novel-chapter-content-body, div.chapter-images");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.info h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.info h6.info-details");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.mt-1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("section.mb-3.mt-2  p")];
    }
}
