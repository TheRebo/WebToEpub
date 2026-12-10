import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("idnovel.my.id", () => new IdnovelmyidParser());

export class IdnovelmyidParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.bxcl");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.text-left");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.infox h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "center");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.maincontent b");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.thumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script");
    }
}
