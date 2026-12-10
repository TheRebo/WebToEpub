import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("goodnovel.com", () => new GoodNovelParser());

export class GoodNovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const bookid = GoodNovelParser.extractBookID(dom);
        const tocUrl = new URL(dom.baseURI).origin + "/book_catalog/" + bookid + "/";
        const chapters: Chapter[] = [];
        const tocDom = (await HttpClient.wrapFetch(tocUrl + "1")).responseXML;
        const urlsOfTocPages = GoodNovelParser.extractTocPageUrls(tocDom, tocUrl);
        return await this.getChaptersFromAllTocPages(
            chapters,
            this.extractPartialChapterList,
            urlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static extractBookID(dom: Document) {
        const url = dom.baseURI;
        let retid = null;
        retid = url.match(new RegExp("_[0-9]+$"))?.[0].match(new RegExp("[0-9]+$"))?.[0];
        if (retid == null) {
            retid = url
                .match(new RegExp("book_catalog/[0-9]+/"))?.[0]
                .match(new RegExp("[0-9]+"))?.[0];
        }
        return retid;
    }

    static extractTocPageUrls(dom: Document, baseUrl: string) {
        const max = GoodNovelParser.extractMaxToc(dom);
        const tocUrls = [];
        for (let i = 1; i <= max; ++i) {
            tocUrls.push(`${baseUrl}${i}`);
        }
        return tocUrls;
    }

    static extractMaxToc(dom: Document) {
        const query = [...dom.querySelectorAll("a.pagiation-item")].map((a) =>
            parseInt(a.textContent ?? ""),
        );
        const linkElement = Math.max(...query);
        return Infinity === linkElement || -Infinity === linkElement ? 0 : linkElement;
    }

    extractPartialChapterList(dom: Document) {
        const ChapterlistNodes = dom.querySelectorAll(".catalog>div.catalog-box");
        const Chapterlist = [];
        for (const element of ChapterlistNodes) {
            Chapterlist.push(GoodNovelParser.hyperLinkToChapter(element));
        }
        return Chapterlist;
    }

    static hyperLinkToChapter(link: Element, newArc?: unknown) {
        const anchor = link.querySelector("a");
        return {
            sourceUrl: anchor?.href ?? "",
            title: anchor?.innerText.trim() ?? "",
            newArc: newArc === undefined ? null : newArc,
            isIncludeable: GoodNovelParser.isLinkLocked(link),
        };
    }

    static isLinkLocked(link: Element) {
        return link.querySelector(".cat-lock") == null ? true : false;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".read-chapter > .read-content");
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector(".bib_info>h1");
        return title;
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".auth > a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("h1.title");
        return title?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>(".bib_img>img")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.bid_tit, div.bid_p")];
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".bid_tit a")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".bid_p")?.textContent?.trim();
    }
}
