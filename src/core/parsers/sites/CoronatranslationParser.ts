import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("coronatranslation.com", () => new CoronatranslationParser());

export class CoronatranslationParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.walkTocPages(
                dom,
                CoronatranslationParser.chaptersFromDom,
                CoronatranslationParser.nextTocPageUrl,
                chapterUrlsUI,
            )
        ).reverse();
    }

    static chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll("h2.post-title a")].map((a) => util.hyperLinkToChapter(a));
    }

    static nextTocPageUrl(dom: Document) {
        const link = dom.querySelector<HTMLLinkElement>("div.wp-pagenavi a.nextpostslink");
        return link === null ? null : link.href;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.post-title");
    }

    getInformationEpubItemChildNodes() {
        return [];
    }
}
