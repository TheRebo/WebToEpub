import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelsemperor.com", () => new NovelsemperorParser());
parserFactory.register("novelsemperor.net", () => new NovelsemperorParser());

export class NovelsemperorParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.walkTocPages(
                dom,
                NovelsemperorParser.chaptersFromDom,
                NovelsemperorParser.nextTocPageUrl,
                chapterUrlsUI,
            )
        ).reverse();
    }

    static chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("#chapters-list a")].map(
            NovelsemperorParser.hyperlinkToChapter,
        );
    }

    static hyperlinkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.querySelector("span")?.innerText.trim() ?? "",
        };
    }

    static nextTocPageUrl(dom: Document): string | null {
        const pagination = dom.querySelector("ul.pagination");
        if (pagination === null) {
            return null;
        }
        return (
            [...pagination.querySelectorAll("li.pagination-link")]
                ?.pop()
                ?.getAttribute("onclick")
                ?.split("'")?.[1]
                ?.replace("//", "https://") ?? null
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chap-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const desc = dom.querySelector("#description")?.parentElement;
        return desc ? [desc] : [];
    }
}
