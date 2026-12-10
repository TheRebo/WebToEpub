import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("fastnovel.net", () => new FastNovelParser());
//dead url
parserFactory.register("novelgate.net", () => new FastNovelParser());

export class FastNovelParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("div#list-chapters li a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
        return Promise.resolve(chapters);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-body");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.film-info h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.film-info ul.meta-data a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.episode-name");
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector("div.book-cover");
        return img === null ? null : img.getAttribute("data-original");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.film-content")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "div.tags");
    }
}
