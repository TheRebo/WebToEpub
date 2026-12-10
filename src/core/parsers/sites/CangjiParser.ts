import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("cangji.net", () => new CangjiParser());

export class CangjiParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return await this.walkTocPages(
            dom,
            CangjiParser.chaptersFromDom,
            CangjiParser.nextTocPageUrl,
            chapterUrlsUI,
        );
    }

    static chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll("#content .entry-title a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    static nextTocPageUrl(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("a.next");
        return link === null ? null : link.href;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.archive-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".post-tags, .wp-block-ugb-container");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.post-img");
    }
}
