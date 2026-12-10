import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("wuxia.blog", () => new WuxiaBlogParser());

export class WuxiaBlogParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = WuxiaBlogParser.extractPartialChapterList(dom);
        const urlsOfTocPages = WuxiaBlogParser.getUrlsOfTocPages(dom);
        return (
            await this.getChaptersFromAllTocPages(
                tocPage1chapters,
                WuxiaBlogParser.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    static extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("tbody#chapters");
        return util.hyperlinksToChapterList(menu);
    }

    static getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const paginationUrl = WuxiaBlogParser.getLastPaginationUrl(dom);
        if (paginationUrl !== null) {
            const index = paginationUrl.lastIndexOf("/");
            const maxPage = parseInt(paginationUrl.substring(index + 1));
            const prefix = paginationUrl.substring(0, index + 1);
            for (let i = 2; i <= maxPage; ++i) {
                urls.push(prefix + i);
            }
        }
        return urls;
    }

    static getLastPaginationUrl(dom: Document) {
        const urls = [...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a")];
        return urls.pop()?.href ?? null;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h4.panel-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "ul.pager, button, div.recently-nav, div.fb-like",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.imageCover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div[itemprop='description']")];
    }
}
