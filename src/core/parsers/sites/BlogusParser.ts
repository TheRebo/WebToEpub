import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

// This is for sites using the Blogus WordPress theme (e.g., nhvnovels.com, pienovels.com)

parserFactory.register("nhvnovels.com", () => new BlogusParser());
parserFactory.register("pienovels.com", () => new BlogusParser());

export class BlogusParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[]> {
        // nhvnovels.com uses .chapter-item[data-url] structure
        const chapterItems = dom.querySelectorAll(".chapter-item[data-url]");
        if (chapterItems.length > 0) {
            const chapters: Chapter[] = [...chapterItems].map((item) => ({
                sourceUrl: item.getAttribute("data-url") ?? "",
                title: item.querySelector(".chapter-title")?.textContent?.trim() ?? "",
                isIncludeable: item.getAttribute("data-type") !== "premium",
            }));
            chapters.reverse();
            return chapters;
        }

        // pienovels.com uses .chapter-section with paid/free dropdowns
        const chapters: Chapter[] = [];
        // Paid chapters
        for (const a of dom.querySelectorAll<HTMLAnchorElement>(
            ".chapter-section .paid-class2[href]",
        )) {
            const title = a.querySelector(".ch-ul-li p")?.textContent?.trim();
            chapters.push({
                sourceUrl: a.href,
                title: title,
                isIncludeable: false,
            });
        }
        // Free chapters
        for (const a of dom.querySelectorAll<HTMLAnchorElement>(
            ".chapter-section .dropdown-content a[href]:not(.paid-class2)",
        )) {
            const title = a.querySelector(".ch-ul-li p")?.textContent?.trim();
            if (title) {
                chapters.push({
                    sourceUrl: a.href,
                    title: title,
                    isIncludeable: true,
                });
            }
        }
        // Both lists are newest-first, reverse to chronological
        chapters.reverse();
        return chapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-text");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-title") || dom.querySelector(".title");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector(".badge-author")?.textContent?.trim();
        return author || super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".novel-description, .description")?.textContent?.trim();
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title");
    }

    override findCoverImageUrl(dom: Document) {
        const img =
            dom.querySelector<HTMLImageElement>(".novel-image img") ||
            dom.querySelector<HTMLImageElement>(".single-left-img .main-img-single");
        return img?.src || null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(element.querySelectorAll(".tsl-preview, .recommendation, .code-block"));
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".novel-header, .single-new-novel")];
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".badge.genre, .single-tags")];
        return tags.map((t) => t.textContent?.trim()).join(", ");
    }
}
