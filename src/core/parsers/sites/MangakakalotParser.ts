import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("mangakakalot.com", () => new MangakakalotParser());

export class MangakakalotParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chaptersElement = dom.querySelector("div#chapter");
        return Promise.resolve(util.hyperlinksToChapterList(chaptersElement).reverse());
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#vungdoc");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.manga-info-top h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("ul.manga-info-text a[href*='search_author']");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.manga-info-pic");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("ul.manga-info-text, div#noidungm")];
    }
}
