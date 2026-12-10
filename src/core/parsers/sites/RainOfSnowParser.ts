import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("rainofsnow.com", () => new RainOfSnowParser());

export class RainOfSnowParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            RainOfSnowParser.extractPartialChapterList,
            RainOfSnowParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("div#chapter a:not(.page-numbers)")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        return [
            ...dom.querySelectorAll<HTMLAnchorElement>("ul.page-numbers a.page-numbers:not(.next)"),
        ].map((a) => a.href);
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.zoomdesc-cont");
        if (content !== null) {
            util.fixDelayLoadedImages(content, "data-src");
        }
        return content;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".container h2");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("li.menu-toc-current")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document): string | null {
        const img = dom.querySelector(".imagboca1 img");
        return img?.getAttribute("data-src") ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#synop")];
    }
}
