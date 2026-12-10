import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { NULL_TOC_PROGRESS, type TocProgress } from "../parser";

parserFactory.register("novelversetranslations.com", () => new NovelversetranslationsParser());

export class NovelversetranslationsParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);
        return (
            await this.getChaptersFromAllTocPages(
                tocPage1chapters,
                this.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector(".lcp_catlist");
        return util.hyperlinksToChapterList(menu);
    }

    getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const paginateUrls = [
            ...dom.querySelectorAll<HTMLAnchorElement>("ul.lcp_paginator a:not(.lcp_nextlink)"),
        ].map((a) => a.href);
        const lastUrl = paginateUrls.pop();
        if (lastUrl !== undefined) {
            const url = new URL(lastUrl);
            const maxPage = this.maxPageId(url.href);
            for (let i = 2; i <= maxPage; ++i) {
                url.searchParams.set("lcp_page0", String(i));
                urls.push(url.href);
            }
        }
        return urls;
    }

    maxPageId(url: string) {
        const pageNum = new URL(url).searchParams.get("lcp_page0") ?? "";
        return parseInt(pageNum);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.page-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".nnl_container");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".post-media");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".post-content p")];
    }
}
