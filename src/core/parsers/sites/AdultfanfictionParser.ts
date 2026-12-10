import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.registerRule(
    (url: string) => (AdultfanfictionParser.isAdultFanFiction(url) ? 0.9 : 0),
    () => new AdultfanfictionParser(),
);

export class AdultfanfictionParser extends Parser {
    constructor() {
        super();
    }

    static isAdultFanFiction(url: string) {
        return util.extractHostName(url).indexOf(".adult-fanfiction.org") !== -1;
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul#dropdown1");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#contentdata");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h4");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "ul#dropdown1, a.dropdown-trigger, ul.pagination",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }
}
