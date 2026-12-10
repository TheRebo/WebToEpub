import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelcrush.com", () => new NovelCrushParser());

export class NovelCrushParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const toc = dom.querySelector("div.page-content-listing");
        return util.hyperlinksToChapterList(toc).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.text-left div.reading-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.post-title h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("ol.breadcrumb li.active")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    override preprocessRawDom(chapterDom: Document) {
        util.removeElements(chapterDom.querySelectorAll("ins[data-ad-format]"));
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary__content")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "div.heateor_sss_sharing_container");
        return node;
    }
}
