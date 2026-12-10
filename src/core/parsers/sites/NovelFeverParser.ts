import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelfever.com", () => new NovelFeverParser());

export class NovelFeverParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("#list-chapters");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        const div = dom.querySelector("div#chapter-infomation div.text-overflow-1-lines");
        return div !== null ? div.textContent : null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "section#book-infomation");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#about")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "#book-review");
    }
}
