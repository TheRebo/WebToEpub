import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelsrock.com", () => new NovelsRockParser());

export class NovelsRockParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("li.wp-manga-chapter a")]
            .filter((a) => a.querySelector("img") === null)
            .map((a) => util.hyperLinkToChapter(a));
        return Promise.resolve(chapters.reverse());
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.read-container");
        return content === null ? dom.querySelector("div.reading-content") : content;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.post-title h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1#chapter-heading");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary__content")];
    }
}
