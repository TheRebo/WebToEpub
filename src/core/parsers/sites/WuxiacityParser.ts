import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("wuxia.city", () => new WuxiacityParser());

export class WuxiacityParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        if (!dom.baseURI.endsWith("/table-of-contents")) {
            dom = (await HttpClient.wrapFetch(dom.baseURI + "/table-of-contents")).responseXML;
        }
        return [...dom.querySelectorAll<HTMLAnchorElement>("ul.chapters a")]
            .reverse()
            .map(WuxiacityParser.linkToChapter);
    }

    static linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector(".chapter-name")?.textContent?.replace(/\n/g, " ") ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".book-name");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title p")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.book-synopsis")];
    }
}
