import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.metanovel.org", () => new MetanovelParser());

export class MetanovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocUrl = dom.baseURI + "/chapters/1";
        const tocPage = (await HttpClient.wrapFetch(tocUrl)).responseXML;

        return await this.walkTocPages(
            tocPage,
            this.chaptersFromDom,
            this.nextTocPageUrl,
            chapterUrlsUI,
        );
    }

    chaptersFromDom(dom: Document) {
        const menu = dom.querySelector(".section-list");
        return util.hyperlinksToChapterList(menu);
    }

    nextTocPageUrl(dom: Document): string | null {
        const nextUrl = dom.querySelector<HTMLAnchorElement>(".listpage span.right a")?.href;
        return util.isNullOrEmpty(nextUrl) || !nextUrl ? null : nextUrl;
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".detail-box h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".imgbox");
    }

    override async fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, this.moreChapterTextUrl);
    }

    moreChapterTextUrl(dom: Document) {
        const nextUrl = [...dom.querySelectorAll<HTMLAnchorElement>(".section-opt a")].pop()?.href;
        return nextUrl != null && nextUrl.includes("?page") ? nextUrl : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".desc")];
    }
}
