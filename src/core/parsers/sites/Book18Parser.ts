import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parses files on www.book18.org
*/

parserFactory.register("book18.org", () => new Book18Parser());

export class Book18Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".list-group");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "span.d-none");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
