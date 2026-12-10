import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { NULL_TOC_PROGRESS, type TocProgress } from "../parser";

//dead url/ parser
parserFactory.register("onlinenovelbook.com", () => new OnlinenovelbookParser());

export class OnlinenovelbookParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const paginationUrl = OnlinenovelbookParser.getLastPaginationUrl(dom);
        if (paginationUrl === null) {
            return super.getChapterUrls(dom);
        }
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            OnlinenovelbookParser.extractPartialChapterList,
            OnlinenovelbookParser.getUrlsOfTocPages,
            chapterUrlsUI,
        ).then((c) => c.reverse());
    }

    static getUrlsOfTocPages(dom: Document) {
        const urls: string[] = [];
        const paginationUrl = OnlinenovelbookParser.getLastPaginationUrl(dom);
        if (paginationUrl == null) {
            return urls;
        }
        const maxPage = parseInt(util.extractSubstring(paginationUrl, "/page/", "/"));
        const index = paginationUrl.indexOf("/page/") + 6;
        const prefix = paginationUrl.substring(0, index);
        for (let i = 2; i <= maxPage; ++i) {
            urls.push(prefix + i + "/");
        }
        return urls;
    }

    static getLastPaginationUrl(dom: Document) {
        const urls = [
            ...dom.querySelectorAll<HTMLAnchorElement>("div.ast-pagination a:not(.next)"),
        ];
        return urls.pop()?.href ?? null;
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("h2.entry-title a")].map((a) => util.hyperLinkToChapter(a));
    }
}
