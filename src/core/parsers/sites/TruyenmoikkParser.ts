import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("truyenmoikk.com", () => new TruyenMoiKKParser());
parserFactory.register("truyenmoiqq.com", () => new TruyenMoiKKParser());

export class TruyenMoiKKParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const chapters = await this.getChapterUrlsFromMultipleTocPages(
            dom,
            TruyenMoiKKParser.extractPartialChapterList,
            TruyenMoiKKParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );

        chapters.sort((a, b) => {
            const numA = parseInt(a.sourceUrl.match(/chuong-(\d+)/)?.[1] ?? "0", 10);
            const numB = parseInt(b.sourceUrl.match(/chuong-(\d+)/)?.[1] ?? "0", 10);
            return numA - numB;
        });

        return chapters.filter((v, i, a) => a.findIndex((t) => t.sourceUrl === v.sourceUrl) === i);
    }

    static getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const pageNodes = Array.from(dom.querySelectorAll("ul.pagination li a"));
        let maxPage = 1;

        pageNodes.forEach((a) => {
            const p = parseInt(a.textContent.trim(), 10);
            if (!isNaN(p) && p > maxPage) {
                maxPage = p;
            }
        });

        const current = new URL(dom.baseURI);
        let basePath = current.pathname.replace(/\/trang-\d+\/?$/, "");
        if (!basePath.endsWith("/")) {
            basePath += "/";
        }

        for (let i = 2; i <= maxPage; i++) {
            const u = new URL(current);
            u.hash = "";
            u.search = "";
            u.pathname = basePath + `trang-${i}`;
            urls.push(u.toString());
        }
        return urls;
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("ul.list-chapter li a")].map((link) =>
            util.hyperLinkToChapter(link),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("article.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.story-title")?.textContent.trim();
    }

    override extractAuthor(dom: Document) {
        return (
            dom.querySelector("div[itemprop='author'] span[itemprop='name']")?.textContent.trim() ||
            super.extractAuthor(dom)
        );
    }

    override findCoverImageUrl(dom: Document) {
        const metaThumb = dom.querySelector<HTMLMetaElement>("meta[itemprop='thumbnailUrl']");
        if (metaThumb && metaThumb.content) {
            return metaThumb.content;
        }
        return util.getFirstImgSrc(dom, ".book");
    }

    override findChapterTitle(dom: Document) {
        const titleNode = dom.querySelector("a.chapter-title") || dom.querySelector("h2");
        return titleNode ? titleNode.textContent.trim() : super.findChapterTitle(dom);
    }

    override extractSubject(dom: Document) {
        const genres = Array.from(dom.querySelectorAll("a[itemprop='genre']"));
        return genres.map((a) => a.textContent.trim()).join(", ");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".desc-text")];
    }
}
