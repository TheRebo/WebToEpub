import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("asianhobbyist.com", () => new AsianHobbyistParser());

export class AsianHobbyistParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.releases-wrap a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".post-title.entry-title a");
    }

    override findContent(dom: Document) {
        let content = super.findContent(dom);
        if (content == null) {
            content = dom.querySelector(".reader-content");
        }
        return content;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "div.code-block, div.osny-nightmode");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("header.page-header h2, header.page-header h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.thumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.details")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, ".btn");
    }
}
