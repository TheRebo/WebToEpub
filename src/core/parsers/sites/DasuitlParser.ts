import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("dasuitl.com", () => new DasuitlParser());

export class DasuitlParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".card_title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".wp-block-buttons");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".card_title");
    }
}
