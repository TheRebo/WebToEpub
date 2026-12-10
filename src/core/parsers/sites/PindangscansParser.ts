import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("pindangscans.com", () => new PindangscansParser());

export class PindangscansParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.getChapterUrlsFromMultipleTocPages(
                dom,
                this.extractPartialChapterList,
                this.getUrlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    getUrlsOfTocPages(dom: Document) {
        const tocUrls: string[] = [];
        const pagination = dom.querySelector("ul.page-numbers");
        if (pagination !== null) {
            const tocUrl = [...pagination.querySelectorAll<HTMLAnchorElement>("a:not(.next)")].pop()
                ?.href;
            if (tocUrl) {
                const splitUrl = tocUrl.split("/");
                if (splitUrl.length >= 6) {
                    const maxPage = parseInt(splitUrl[4] ?? "0");
                    for (let i = 2; i <= maxPage; ++i) {
                        splitUrl[4] = String(i);
                        tocUrls.push(splitUrl.join("/"));
                    }
                }
            }
        }
        return tocUrls;
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("ul[data-layout='list']");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".brxe-post-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".brxe-heading");
    }
    override findChapterTitle(dom: Document) {
        return dom.querySelector(".brxe-post-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("main .brxe-text-basic")];
    }
}
