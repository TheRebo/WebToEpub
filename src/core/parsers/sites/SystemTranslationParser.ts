import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("systemtranslation.com", () => new SystemTranslationParser());

export class SystemTranslationParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.eplisterfull ul");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.thumb");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "p.has-text-align-center");
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.entry-content p:not(.has-text-align-center)")];
    }
}
