import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("nanomashin.online", () => new NanomashinonlineParser());

export class NanomashinonlineParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.walkTocPages(
                dom,
                NanomashinonlineParser.chaptersFromDom,
                NanomashinonlineParser.nextTocPageUrl,
                chapterUrlsUI,
            )
        ).reverse();
    }

    static chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll("h3 a")].map((a) => util.hyperLinkToChapter(a));
    }

    static nextTocPageUrl(dom: Document) {
        return (
            (dom.querySelector("nav button[rel='next']")?.parentElement as HTMLAnchorElement | null)
                ?.href ?? null
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("article div.pt-10");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("body img[decoding]")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.pt-2")];
    }
}
