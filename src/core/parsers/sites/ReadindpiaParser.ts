import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("readingpia.me", () => new ReadingpiaParser());

export class ReadingpiaParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>(".content a:has(div)")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector("div span")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return (
            dom.querySelector("div#chapter-body") ||
            dom.querySelector("div.chapter-body") ||
            dom.querySelector(
                "main > div:not(.advertisement):not(.promo-container):not(.comments):not([style])",
            )
        );
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.novel-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".info-ans");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector(".novel-synopsis")];
    }
}
