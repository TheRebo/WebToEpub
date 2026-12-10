import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("readlightnovel.cc", () => new ReadLightNovelCcParser());

export class ReadLightNovelCcParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("a.chapter-item")].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("section.section");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-name")?.textContent;
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author span.name");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.synopsis")];
    }
}
