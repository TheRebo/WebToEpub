import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("soverse.com", () => new SoverseParser());

export class SoverseParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("ul.chapter-list a")]
            .map(SoverseParser.linkToChapter)
            .reverse();
    }

    static linkToChapter(link: HTMLAnchorElement) {
        link.querySelector("span.time")?.remove();
        return {
            sourceUrl: link.href,
            title: link.textContent.trim(),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".single-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".pub-date, .chapter-nav, .china, #popupreport, .snpconainer, amp-selector",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".single-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".kepalanovel");
    }
    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.info")];
    }
}
