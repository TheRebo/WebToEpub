import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("amor-yaoi.com", () => new AmoryaoiParser());

export class AmoryaoiParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("#content a")]
            .filter((a) => a.href.includes("&chapter="))
            .map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "#jumpmenu, #pagelinks, #reviewform, #sort",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#output, blockquote")];
    }
}
