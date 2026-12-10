import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("readernovel.net", () => new ReaderNovelParser());

export class ReaderNovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>(".chapter-list-wrapper a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        const title = link.getAttribute("title") ?? undefined;
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-container") || dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".page-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("li.list-group-item a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("span.chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".manga-image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#collapseSummary")];
    }
}
