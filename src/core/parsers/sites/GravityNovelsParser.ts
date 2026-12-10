import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("gravitynovels.com", () => new GravityNovelsParser());

export class GravityNovelsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("section#chapters a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector(".entry-content") || dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.story__identity-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".author");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.chapter__title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "figure.story__thumbnail");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("section.story__summary")];
    }
}
