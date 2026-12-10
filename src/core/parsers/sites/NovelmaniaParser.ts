import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelmania.com.br", () => new NovelmaniaParser());

export class NovelmaniaParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll("ol.list-inline a")];
        for (const link of links) {
            link.querySelector("small")?.remove();
        }
        return links.map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector("span.authors");
        author?.querySelector("b")?.remove();
        return author?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "pt";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector("div.text")];
    }
}
