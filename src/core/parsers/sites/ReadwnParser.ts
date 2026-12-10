import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("fannovel.com", () => new ReadwnParser());
parserFactory.register("fannovels.com", () => new ReadwnParser());
parserFactory.register("fansmtl.com", () => new ReadwnParser());
parserFactory.register("fanmtl.com", () => new ReadwnParser());
parserFactory.register("novelmt.com", () => new ReadwnParser());
parserFactory.register("novelmtl.com", () => new ReadwnParser());
parserFactory.register("readwn.com", () => new ReadwnParser());
parserFactory.register("wuxiabee.com", () => new ReadwnParser());
parserFactory.register("wuxiabee.net", () => new ReadwnParser());
parserFactory.register("wuxiabee.org", () => new ReadwnParser());
parserFactory.register("wuxiafox.com", () => new ReadwnParser());
parserFactory.register("wuxiago.com", () => new ReadwnParser());
parserFactory.register("wuxiahere.com", () => new ReadwnParser());
parserFactory.register("wuxiahub.com", () => new ReadwnParser());
parserFactory.register("wuxiamtl.com", () => new ReadwnParser());
parserFactory.register("wuxiaone.com", () => new ReadwnParser());
parserFactory.register("wuxiap.com", () => new ReadwnParser());
//dead url
parserFactory.register("wuxiapub.com", () => new ReadwnParser());
parserFactory.register("wuxiaspot.com", () => new ReadwnParser());
parserFactory.register("wuxiar.com", () => new ReadwnParser());
parserFactory.register("wuxiau.com", () => new ReadwnParser());
parserFactory.register("wuxiazone.com", () => new ReadwnParser());

parserFactory.registerRule(
    (_url: string, dom: Document) => (ReadwnParser.isReadwn(dom) ? 1 : 0) * 0.8,
    () => new ReadwnParser(),
);

export class ReadwnParser extends Parser {
    static CoverSelector = "figure.cover";
    static AuthorSelector = "span[itemprop='author']";

    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    static isReadwn(dom: Document) {
        return (
            dom.querySelector(ReadwnParser.CoverSelector) !== null &&
            dom.querySelector(ReadwnParser.AuthorSelector) !== null
        );
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            ReadwnParser.extractPartialChapterList,
            ReadwnParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        const tocLinks = [...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a")]
            .map((l) => new URL(l.href))
            .filter((l) => l.search.includes("page"));
        const pageIds = tocLinks.map((l) => parseInt(l.searchParams.get("page") ?? "0"));
        const maxPage = Math.max(...pageIds);
        const baseUrl = tocLinks[0];
        const urls: string[] = [];
        if (!baseUrl) {
            return urls;
        }
        for (let i = 1; i <= maxPage; ++i) {
            const params = baseUrl.searchParams;
            params.set("page", String(i));
            baseUrl.search = params.toString();
            urls.push(baseUrl.href);
        }
        return urls;
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("ul.chapter-list a")].map((link) => ({
            sourceUrl: link.href,
            title: ReadwnParser.makeTitle(link),
        }));
    }

    static makeTitle(link: Element) {
        const num = (link.querySelector(".chapter-no")?.textContent ?? "").trim();
        const title = (link.querySelector(".chapter-title")?.textContent ?? "").trim();
        return title.includes(num) ? title : num + ": " + title;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.main-head h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(ReadwnParser.AuthorSelector);
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".adsbox");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ReadwnParser.CoverSelector);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".summary .content")];
    }
}
