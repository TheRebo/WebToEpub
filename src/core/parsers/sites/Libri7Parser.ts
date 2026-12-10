import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("libri7.com", () => new Libri7Parser());

export class Libri7Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.c-chapter");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".p-book-detail h3");
    }

    override async fetchChapter(url: string) {
        return (await HttpClient.fetchHtml(url)).responseXML;
    }

    override customRawDomToContentStep(chapter: WebPage, content: Element) {
        const toParse = content.querySelector("p.pre-line");
        if (toParse !== null && chapter.rawDom != null) {
            util.convertPreTagToPTags(chapter.rawDom, toParse, "\n\n");
            const div = chapter.rawDom.createElement("div");
            util.convertElement(toParse, div);
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".c-book-cover__wrap");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".book-panel-info__desc")];
    }
}
