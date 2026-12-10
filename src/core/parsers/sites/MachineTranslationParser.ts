import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("machine-translation.org", () => new MachineTranslationParser());

export class MachineTranslationParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const toc = dom.querySelector("div.table-body, div.chapter-list");
        return util.hyperlinksToChapterList(toc).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.read-context");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.title b, h2.title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.title span, p.author");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".read-title");
    }

    override findCoverImageUrl(dom: Document) {
        const bookimg = dom.querySelector("div.book-img");
        if (bookimg?.querySelector("img")) {
            return util.getFirstImgSrc(dom, "div.book-img");
        }
        return util.extractUrlFromBackgroundImage(bookimg);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.book-info-bottom .context")];
    }
}
