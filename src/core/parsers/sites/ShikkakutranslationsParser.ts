import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { ImageCollector } from "../image-collector";

/*
  parses shikkakutranslations.org
*/

parserFactory.register("shikkakutranslations.org", () => new ShikkakutranslationsParser());

export class ShikkakutranslationsImageCollector extends ImageCollector {
    constructor() {
        super();
    }

    override isImageWrapperElement(element: Element) {
        return (
            (element.tagName.toLowerCase() === "div" &&
                element.className.startsWith("gallery-group")) ||
            super.isImageWrapperElement(element)
        );
    }
}

//==============================================================

export class ShikkakutranslationsParser extends Parser {
    constructor() {
        super(new ShikkakutranslationsImageCollector());
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.menu-header");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content-body div.entry");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.page-title");
    }

    override removeNextAndPreviousChapterHyperlinks(_webPage: WebPage, element: Element) {
        // override default, just remove all hyperlinks
        // due to links in chapters not matching links in menu.
        [...element.querySelectorAll("a")]
            .filter((l) => l.querySelector("img") === null)
            .map((l) => this.findParentNodeOfChapterLinkToRemoveAt(l))
            .forEach((u) => u.remove());
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        return util.moveIfParent(link, "p");
    }
}
