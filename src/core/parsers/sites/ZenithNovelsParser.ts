import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { NULL_TOC_PROGRESS, type TocProgress } from "../parser";

//dead url/ parser
parserFactory.register("zenithnovels.com", () => new ZenithNovelsParser());

export class ZenithNovelsParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            ZenithNovelsParser.extractPartialChapterList,
            ZenithNovelsParser.getUrlsOfTocPages,
            chapterUrlsUI,
        ).then((l) => l.reverse());
    }

    static getUrlsOfTocPages(dom: Document) {
        return [
            ...dom.querySelectorAll<HTMLLinkElement>("ul.lcp_paginator a:not(.lcp_nextlink)"),
        ].map((link) => link.href);
    }

    static extractPartialChapterList(dom: Document) {
        const list = dom.querySelector("ul.lcp_catlist");
        return util.hyperlinksToChapterList(list);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.entry p")];
    }
}
