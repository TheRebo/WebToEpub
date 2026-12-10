import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("betwixtedbutterfly.com", () => new BetwixtedbutterflyParser());

export class BetwixtedbutterflyParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.elementor-tab-content a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-inner");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.elementor-heading-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.post-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.elementor-text-editor")].slice(1, 2);
    }
}
