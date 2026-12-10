import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("peachpitting.com", () => new PeachpittingParser());

export class PeachpittingParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.pt-cv-wrapper a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#wtr-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.elementor-heading-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".pp-multiple-authors-wrapper");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.post-title h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#primary");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.elementor-text-editor")].slice(1, 2);
    }
}
