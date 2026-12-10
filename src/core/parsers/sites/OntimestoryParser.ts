import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("ontimestory.eu", () => new OntimestoryParser());

export class OntimestoryParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("article p a")].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.post-content, div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.page-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.post-title, .entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("article p")].filter((p) => p.querySelector("a") === null);
    }
}
