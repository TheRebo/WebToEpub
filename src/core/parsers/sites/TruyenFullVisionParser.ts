import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("truyenfull.vn", () => new TruyenFullVisionParser());
parserFactory.register("truyenfull.vision", () => new TruyenFullVisionParser());

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).startsWith("truyenfull."),
    () => new TruyenFullVisionParser(),
);

export class TruyenFullVisionParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            TruyenFullVisionParser.extractPartialChapterList,
            TruyenFullVisionParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        const urls: string[] = [];
        const input = dom.querySelector("input#total-page");
        if (!input) return urls;

        const totalp = parseInt(input.getAttribute("value") ?? "0", 10);
        const current = new URL(dom.baseURI);

        // Remove any existing /trang-<n>/ suffix from pathname
        let basePath = current.pathname.replace(/\/trang-\d+\/?$/, "");
        if (!basePath.endsWith("/")) basePath += "/";

        for (let i = 2; i <= totalp; ++i) {
            const u = new URL(current); // clone
            u.hash = ""; // drop fragment
            u.search = ""; // drop query if you don't want it
            u.pathname = basePath + `trang-${i}/`;
            urls.push(u.toString());
        }
        return urls;
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("ul.list-chapter a")].map((link) =>
            util.hyperLinkToChapter(link),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-c");
    }
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a[itemprop='author']");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".desc-text")?.textContent?.trim();
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("a.chapter-title");
        return title === null ? super.findChapterTitle(dom) : title.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc-text")];
    }
}
