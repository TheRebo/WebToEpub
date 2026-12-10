import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { NULL_TOC_PROGRESS, type TocProgress } from "../parser";

parserFactory.register("wtnovels.com", () => new WtnovelsParser());

export class WtnovelsParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);
        return (
            await this.getChaptersFromAllTocPages(
                tocPage1chapters,
                this.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.chapters-list a")].map((link) => ({
            sourceUrl: link.href,
            title: link.querySelector("h3")?.textContent ?? "",
            isIncludeable: link.querySelector(".chapter-paid-points") == null,
        }));
    }

    getUrlsOfTocPages(dom: Document) {
        const tocUrls = [];
        const link = [
            ...dom.querySelectorAll<HTMLAnchorElement>("nav.cgl-pagination a.cgl-page"),
        ].pop()?.href;
        if (link) {
            const splitUrl = link.split("/");
            if (splitUrl.length >= 7) {
                const maxPage = parseInt(splitUrl[6] ?? "0");
                for (let i = 2; i <= maxPage; ++i) {
                    splitUrl[6] = i.toString();
                    tocUrls.push(splitUrl.join("/"));
                }
            }
        }
        return tocUrls;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.novel-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel-header");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".novel-summary-initial")];
    }
}
