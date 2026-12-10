import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("karistudio.com", () => new LeafStudioParser());
parserFactory.register("leafstudio.site", () => new LeafStudioParser());
parserFactory.register("literaturecity.com", () => new LeafStudioParser());

export class LeafStudioParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".novel_index");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector(".small");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".title");
    }

    // Remove unwanted elements from fetched content
    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "#font-options-bar, .confuse, .post-rating-wrapper, #donation-msg, #novel_nav, .text-center, .navigation, .clearfix",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".desc_div")?.textContent.trim() ?? "";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".title");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc_div p")];
    }
}
