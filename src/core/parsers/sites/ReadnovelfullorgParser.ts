import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("readnovelfull.org", () => new ReadnovelfullorgParser());

export class ReadnovelfullorgParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const url = new URL(dom.baseURI);
        const tocUrl = `https://${url.hostname}/api/novels${url.pathname}/chapters?source=detail`;
        const html = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        return [...html.querySelectorAll<HTMLAnchorElement>("ul.chapter-list a")]
            .map(this.linkToChapter)
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector(".chapter-title")?.textContent ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".content-inner");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return [...dom.querySelectorAll(".breadcrumbs-item")].pop();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.img-cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.section-body p")];
    }
}
