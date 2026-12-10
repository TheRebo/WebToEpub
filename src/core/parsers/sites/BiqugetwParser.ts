import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("biquge.tw", () => new BiqugetwParser());

export class BiqugetwParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("a.chapterlist")?.href;
        if (!tocUrl) {
            return [];
        }
        const tocHtml = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        const menu = tocHtml.querySelector("div.booklist ul");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chaptercontent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".book h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".book .right h2 a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".book h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover");
    }

    override async fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, this.moreChapterTextUrl);
    }

    moreChapterTextUrl(dom: Document) {
        const isNextPageOfChapter = (link: HTMLAnchorElement) => link.href.includes("_");
        const nextUrl = [...dom.querySelectorAll<HTMLAnchorElement>("a#next_url")]
            .filter(isNextPageOfChapter)
            .map((a) => a.href)
            .pop();
        return nextUrl ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.intro")];
    }
}
