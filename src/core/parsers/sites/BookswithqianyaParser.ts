import { util } from "../util";
import { parserFactory } from "../registry";
import { FootnoteExtractor } from "../runtime";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("bookswithqianya.com", () => new BookswithqianyaParser());

export class BookswithqianyaParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.elementor-tab-content a")]
            .map((a) => util.hyperLinkToChapter(a))
            .filter((c) => this.isChapterUrl(c.sourceUrl));
    }

    isChapterUrl(url: string) {
        return !url.includes("/products/") && !url.includes("/novels/") && !url.includes("myrics");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".elementor-image-box-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "button");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        const footnotes = new FootnoteExtractor().scriptElementsToFootnotes(webPageDom);
        this.moveFootnotes(webPageDom, content, footnotes);
    }
}
