import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelmao.com", () => new NovelmaoParser());

export class NovelmaoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.chapter-list");
        if (menu) {
            util.removeChildElementsMatchingSelector(menu, "span.time");
        }
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.single-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        element.querySelector("div.entry-content")?.removeAttribute("[class]");
        util.removeChildElementsMatchingSelector(
            element,
            "div.chapter-nav, " + "p.china, div.snpconainer, amp-selector, div#popupreport",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.info")];
    }
}
