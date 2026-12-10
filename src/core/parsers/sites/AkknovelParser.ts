import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("akknovel.com", () => new AkknovelParser());

export class AkknovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.chapter-item a")].map((link) =>
            this.linkToChapter(link),
        );
    }

    linkToChapter(link: HTMLAnchorElement) {
        const span = link.querySelector("span");
        const title =
            (span?.textContent.trim() ?? "") + " " + (span?.nextSibling?.textContent ?? "").trim();
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chr-content") || dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.aspect-h-4");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.leading-7")];
    }
}
