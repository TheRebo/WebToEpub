import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelcool.com", () => new NovelcoolParser());

export class NovelcoolParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>(".chapter-item-list a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector("span.chapter-item-headtitle")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-reading-section-list, .overflow-hidden");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.bookinfo-title");
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector(".bookinfo-author a")?.textContent ?? null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".chapter-end-mark, .chapter-section-report",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".bookinfo-pic");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".bk-summary-txt")];
    }
}
