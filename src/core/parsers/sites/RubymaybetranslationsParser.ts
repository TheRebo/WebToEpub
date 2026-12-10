import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("rubymaybetranslations.com", () => new RubymaybetranslationsParser());

export class RubymaybetranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("details a")].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".nv-page-title h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        return util.moveIfParent(link, "p");
    }

    override findCoverImageUrl() {
        return null;
    }

    override preprocessRawDom(webPageDom: Document) {
        util.removeChildElementsMatchingSelector(webPageDom.documentElement, "#comments");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".entry-content > p")];
    }
}
