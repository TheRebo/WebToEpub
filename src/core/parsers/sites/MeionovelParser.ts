import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("meionovel.id", () => new MeionovelParser());

export class MeionovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.listing-chapters_wrap ul.list-chap");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.post-title h3");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "div#text-chapter-toolbar");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        const breadcrumb = dom.querySelector("ol.breadcrumb li.active");
        return breadcrumb === null ? null : breadcrumb.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.post-content, .summary__content")];
    }
}
