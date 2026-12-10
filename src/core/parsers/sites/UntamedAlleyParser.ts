import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("untamedalley.com", () => new UntamedAlleyParser());

export class UntamedAlleyParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.walkTocPages(dom, this.chaptersFromDom, this.nextTocPageUrl, chapterUrlsUI)
        ).reverse();
    }

    chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll("#primary h2 a")].map((a) => util.hyperLinkToChapter(a));
    }

    nextTocPageUrl(dom: Document): string | null {
        return dom.querySelector<HTMLAnchorElement>("div.nav-previous a")?.href ?? null;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".page-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".entry-title");
    }
}
