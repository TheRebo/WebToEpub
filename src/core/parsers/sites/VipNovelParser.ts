import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("vipnovel.com", () => new VipNovelParser());

export class VipNovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("li.wp-manga-chapter a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading-content");
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("div.post-title h1, div.post-title h3");
        if (title) {
            util.removeChildElementsMatchingSelector(title, "span.hot");
        }
        return title;
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary_content, div.summary__content")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "#init-links");
    }
}
