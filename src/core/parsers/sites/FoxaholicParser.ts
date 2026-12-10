import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith("foxaholic.com"),
    () => new FoxaholicParser(),
);

export class FoxaholicParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.page-content-listing a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("ol.breadcrumb li.active");
        return title === null ? dom.querySelector(".item-title") : title.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.description-summary")];
    }
}
