import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("xiaoshubao.net", () => new XiaoshubaoParser());

export class XiaoshubaoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("#list > dl > dd a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".booktitle h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("#info p a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "p.to_nextpage");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".bookname h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#fmimg");
    }

    override async fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, this.moreChapterTextUrl);
    }

    moreChapterTextUrl(dom: Document) {
        const nextUrl = dom.querySelector<HTMLAnchorElement>("p.to_nextpage a");
        return nextUrl != null && nextUrl.href.includes("_") ? nextUrl.href : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#intro")];
    }
}
