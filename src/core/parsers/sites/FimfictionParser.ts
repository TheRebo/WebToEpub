import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("fimfiction.net", () => new FimfictionParser());

export class FimfictionParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("ul.chapters a.chapter-title")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("a.story_name")?.textContent;
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.info-container a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "h1.chapter-title div[style='float:right']",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.story_container__story_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const likes = dom.querySelector("span.likes");
        const nodes = [
            ...dom.querySelectorAll(
                "span.description-text, " + "div.chapters-footer div.word_count",
            ),
        ];
        if (likes !== null) {
            likes.textContent = "Likes: " + (likes.textContent ?? "");
            nodes.push(likes);
        }
        return nodes;
    }
}
