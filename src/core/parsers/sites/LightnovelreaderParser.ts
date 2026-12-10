import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("lightnovelreader.org", () => new LightnovelreaderParser());
//dead url
parserFactory.register("lnreader.org", () => new LightnovelreaderParser());
//dead url
parserFactory.register("readlitenovel.com", () => new LightnovelreaderParser());

export class LightnovelreaderParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".novels-detail-chapters a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapterText");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".section-header-title h2");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = [...dom.querySelectorAll("a[href*='author']")].map((x) =>
            x.textContent.trim(),
        );
        return authorLabel.length === 0 ? super.extractAuthor(dom) : authorLabel.join(", ");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const toRemove = [...element.querySelectorAll("center, p")].filter(
            (s) => s.textContent.trim().toLowerCase() === "sponsored content",
        );
        util.removeElements(toRemove);
        util.removeChildElementsMatchingSelector(element, ".display-hide, .hidden");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return [...dom.querySelectorAll(".cm-breadcrumb li")].pop();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novels-detail-left");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.empty-box:not(.gray-bg-color)")];
    }
}
