import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("semprot.com", () => new SemprotParser());

export class SemprotParser extends Parser {
    static author: string | null = null;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        SemprotParser.author =
            this.findContent(dom)?.querySelector("article.message")?.getAttribute("data-Author") ??
            null;
        const baseUri = dom.baseURI;
        const chapters = [this.makeChapter(baseUri, "1")];
        const max = this.lastThreadPageNum(dom);
        for (let i = 2; i <= max; ++i) {
            chapters.push(this.makeChapter(baseUri, i));
        }
        return chapters;
    }

    lastThreadPageNum(dom: Document) {
        const pageUrls = [...dom.querySelectorAll("li.pageNav-page")];
        return 0 < pageUrls.length ? parseInt(pageUrls.pop()?.textContent ?? "0") : 0;
    }

    makeChapter(baseUrl: string, pageNum: string | number) {
        return {
            sourceUrl: `${baseUrl}page-${pageNum}`,
            title: `${pageNum}`,
        };
    }

    override findContent(dom: Document) {
        return (
            [...dom.querySelectorAll("div.block-container")]
                .filter((b) => b.querySelector("article"))
                .pop() ?? null
        );
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".p-title-value");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = SemprotParser.author;
        return authorLabel == null ? super.extractAuthor(dom) : authorLabel;
    }

    override preprocessRawDom(webPageDom: Document) {
        const articles = [...webPageDom.querySelectorAll("article.message")];
        for (const article of articles) {
            if (article.getAttribute("data-author") !== SemprotParser.author) {
                article.remove();
            } else {
                const body = article.querySelector("article.message-body");
                if (body !== null) {
                    util.removeChildElementsMatchingSelector(
                        body,
                        ".bbCodeBlock-expandLink, .semprotnenenmontok_sq",
                    );
                    util.resolveLazyLoadedImages(body, "img");
                    article.replaceWith(body);
                }
            }
        }
    }
}
