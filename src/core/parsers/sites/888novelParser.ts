import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("888novel.com", () => new _888novelParser());

export class _888novelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            _888novelParser.extractPartialChapterList,
            _888novelParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        const pagination = dom.querySelector("ul.pagination");
        const tocUrls: string[] = [];
        if (pagination != null) {
            const tocLinks = [...pagination.querySelectorAll<HTMLAnchorElement>("a")].filter(
                (a) => a.textContent !== "»",
            );
            const lastLink = tocLinks.pop();
            if (lastLink != null) {
                const maxPageUrl = lastLink.href;
                const index = maxPageUrl.lastIndexOf("/", maxPageUrl.length - 2);
                const base = maxPageUrl.substring(0, index + 1);
                const maxPage = parseInt(maxPageUrl.substring(index + 1).replace("#dsc", ""));
                if (1 < maxPage) {
                    for (let i = 2; i <= maxPage; ++i) {
                        tocUrls.push(`${base}${i}/`);
                    }
                }
            }
        }
        return tocUrls;
    }

    static extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("#dsc ul.listchap");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book3d");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const nodes = [...dom.querySelectorAll("div.tabs1")];
        for (const n of nodes) {
            n.removeAttribute("style");
        }
        return nodes;
    }
}
