import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("boxnovel.org", () => new BoxnovelOrgParser());

export class BoxnovelOrgParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = BoxnovelOrgParser.extractPartialChapterList(dom);
        const urlsOfTocPages = BoxnovelOrgParser.getUrlsOfTocPages(dom);
        return await this.getChaptersFromAllTocPages(
            tocPage1chapters,
            BoxnovelOrgParser.extractPartialChapterList,
            urlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("ul.list-chapter a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const paginateUrls = [
            ...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a:not([rel])"),
        ];
        const lastLink = paginateUrls.pop();
        if (lastLink) {
            const lastUrl = lastLink.href;
            const index = lastUrl.lastIndexOf("=");
            const maxPage = parseInt(lastUrl.substring(index + 1));
            const prefix = lastUrl.substring(0, index + 1);
            for (let i = 2; i <= maxPage; ++i) {
                urls.push(`${prefix}${i}`);
            }
        }
        return urls;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chr-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("a.chr-title")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector("div.info"), dom.querySelector("div.desc-text")].filter(
            (n) => n != null,
        );
    }
}
