import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("manganelo.com", () => new ManganeloParser());

export class ManganeloParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.panel-story-chapter-list a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.container-chapter-reader");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.story-info-right h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.story-info-left");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#panel-story-info-description")];
    }
}
