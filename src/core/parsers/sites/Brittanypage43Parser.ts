import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

parserFactory.register("brittanypage43.com", () => new Brittanypage43Parser());
HttpClient.blockedSites.add("brittanypage43.com");

export class Brittanypage43Parser extends Parser {
    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("a.post-card-content-link")]
            .map(this.linkToChapter)
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector(".post-card-title")?.textContent.trim() ?? "",
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".gh-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".post-card-large header h2");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".article-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".post-card-image-link");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".post-card-excerpt")];
    }
}
