import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelplex.org", () => new NovelplexParser());

export class NovelplexParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>(".nAP__TOCArea a")].map((a) =>
            this.hyperLinkToChapter(a),
        );
    }

    hyperLinkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector("p")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".halChap--kontenInner");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".headerNovel__wrap h2");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".pt_aBody, .pt_aButton");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".halChap h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".headerNovel");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".summary_mobile")];
    }
}
