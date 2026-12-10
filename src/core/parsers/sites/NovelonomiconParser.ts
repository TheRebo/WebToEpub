import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelonomicon.com", () => new NovelonomiconParser());

export class NovelonomiconParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.getChapterUrlsFromMultipleTocPages(
                dom,
                this.extractPartialChapterList,
                this.getUrlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const lastLink = [...dom.querySelectorAll<HTMLAnchorElement>("div.pages-nav a")];
        if (lastLink.length === 0) {
            urls.push(dom.baseURI);
            return urls;
        }

        const last = lastLink.at(-1);
        if (!last) {
            urls.push(dom.baseURI);
            return urls;
        }
        const prev = lastLink.at(-2);
        const indexUrl = last.baseURI;
        let href = last.href;
        if (prev && last.href < prev.href) {
            href = prev.href;
        }
        // Extract the max page number safely
        const match = href.match(/page\/(\d+)\//);
        const max = match?.[1] ? parseInt(match[1], 10) : 1;

        // Trim to the base ".../page/"
        const index = href.lastIndexOf("/", href.length - 2);
        const base = href.substring(0, index + 1);

        // Always include the index URL (page 1)
        // This works no matter what the path is
        urls.push(indexUrl);

        // Then add page 2 through max
        for (let i = 2; i <= max; ++i) {
            urls.push(base + i + "/");
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("#masonry-grid .entry-archives-header h2 a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("#the-post div.entry-content.entry.clearfix");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".td-module-image a");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".taxonomy-description")];
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "#the-post .da-reactions-outer, #the-post .stream-item-below-post-content",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, ".su-spoiler");
        return node;
    }
}
