import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("truyenyy.com", () => new TruyenyyParser());

export class TruyenyyParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            TruyenyyParser.extractPartialChapterList,
            TruyenyyParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static extractPartialChapterList(dom: Document) {
        let previousText = "";
        const mergedlinks = [];
        for (const l of dom.querySelectorAll("table.table a")) {
            if (l.className === "table-chap-title") {
                l.textContent = previousText + ": " + l.textContent.trim();
                mergedlinks.push(l);
            }
            previousText = l.textContent.trim();
        }
        return mergedlinks.map((a) => util.hyperLinkToChapter(a));
    }

    static getUrlsOfTocPages(dom: Document) {
        const pagination = dom.querySelector("ul.pagination");
        const tocUrls = [];
        if (pagination != null) {
            const tocLinks = [...dom.querySelectorAll<HTMLLinkElement>("a.page-link")]
                .map((a) => a.href)
                .filter((href) => href.includes("?p="));
            const maxPage = tocLinks
                .map((href) => parseInt(href.split("?p=")[1] ?? ""))
                .reduce((p, c) => Math.max(p, c), -1);
            const firstTocLink = tocLinks[0];
            if (1 < maxPage && firstTocLink) {
                const base = firstTocLink.split("?p=")[0];
                for (let i = 2; i <= maxPage; ++i) {
                    tocUrls.push(`${base}?p=${i}`);
                }
            }
        }
        return tocUrls;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#id_chap_content div.inner");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.novel-info .name");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.novel-info .author a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div#id_chap_content .chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector("div.novel-info img");
        return img === null ? img : img.getAttribute("data-src");
    }
}
