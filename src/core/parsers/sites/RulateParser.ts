import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("tl.rulate.ru", () => new RulateParser());

export class RulateParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const rows = [...dom.querySelectorAll(".chapter_row")].filter(
            (row) => !row.querySelector("[data-price]"),
        );
        return rows
            .map((row) => row.querySelector(".t a"))
            .filter((a): a is Element => a !== null)
            .map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content-text");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = util.getElement(dom, "strong", (e) => e.textContent === "Автор:");
        return authorLabel === null
            ? super.extractAuthor(dom)
            : (authorLabel.nextElementSibling?.textContent ?? super.extractAuthor(dom));
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang") ?? null;
    }

    override extractDescription(dom: Document) {
        return (
            dom.querySelector('meta[property="ranobe:description"]')?.getAttribute("content") ??
            null
        );
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#slick-slide00") || util.getFirstImgSrc(dom, ".slick");
    }

    override addTitleToContent(webPage: Chapter, content: Element) {
        const doc = webPage.rawDom ?? document;
        const h2 = doc.createElement("h2");
        h2.textContent = (webPage.title ?? "").trim();
        content.prepend(h2);
    }
}
