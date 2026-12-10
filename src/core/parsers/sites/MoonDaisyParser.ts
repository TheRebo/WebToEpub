import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("moondaisyscans.biz", () => new MoonDaisyParser());

export class MoonDaisyParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.eplister a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        const title = MoonDaisyParser.extractChapterNum(link).trim();
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    static extractChapterNum(link: Element) {
        const chapternum = link.querySelector(".chapternum");
        return chapternum == null ? "[placeholder]" : (chapternum.textContent ?? "");
    }

    override findContent(dom: Document) {
        return dom.querySelector("#readerarea");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".thumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const info = dom.querySelector(".entry-content");
        return info == null ? [] : [info];
    }
}
