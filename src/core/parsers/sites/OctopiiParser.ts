import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("octopii.co", () => new OctopiiParser());

export class OctopiiParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("main h3");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".page-cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.description")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, ".btn-show-more");
        return node;
    }
}
