import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.bqg225.com", () => new Bqg225Parser());

export class Bqg225Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("div.book_more a")?.href;
        if (!tocUrl) {
            return [];
        }
        const tocPage = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        const menu = tocPage.querySelector("div.book_last");
        this.removeToToBottomOfPageLink(menu);
        return util.hyperlinksToChapterList(menu);
    }

    removeToToBottomOfPageLink(menu: Element | null) {
        menu?.querySelector("a[style]")?.remove();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chaptercontent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book_box dt.name")?.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("span.title")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.book_about")];
    }
}
