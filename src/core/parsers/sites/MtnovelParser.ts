import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerDeadSite("mtnovel.net", () => new MtnovelParser());

export class MtnovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.getChapterUrlsFromMultipleTocPages(
                dom,
                MtnovelParser.extractPartialChapterList,
                MtnovelParser.getUrlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    static getUrlsOfTocPages(dom: Document) {
        const lastUrl = dom.querySelector<HTMLAnchorElement>("#pagelink a.last")?.href;
        if (!lastUrl) {
            return [];
        }
        const index = lastUrl.lastIndexOf("/");
        const maxUrl = parseInt(lastUrl.substring(index + 1));
        const baseUrl = lastUrl.substring(0, index + 1);
        const urls = [];
        for (let i = 2; i <= maxUrl; ++i) {
            urls.push(baseUrl + i);
        }
        return urls;
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("#list-chapterAll dd a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.readcontent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.booktitle");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const links = [...element.querySelectorAll("a")].filter((link) =>
            link.textContent.includes("Back to top"),
        );
        for (const link of links) {
            link.replaceWith(link.ownerDocument.createElement("br"));
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#acontent h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.bookcover");
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const content = this.findContent(dom);
        let nextUrl = this.findNextPageOfChapterUrl(dom);
        while (nextUrl != null) {
            const newDom = (await HttpClient.wrapFetch(nextUrl)).responseXML;
            const newContent = this.findContent(newDom);
            nextUrl = this.findNextPageOfChapterUrl(newDom);
            if (newContent && content) {
                util.moveChildElements(newContent, content);
            }
        }
        return dom;
    }

    findNextPageOfChapterUrl(dom: Document) {
        const nextLink = dom.querySelector<HTMLAnchorElement>("#linkNext");
        return nextLink !== null && (nextLink.textContent ?? "").includes("Next page")
            ? nextLink.href
            : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p.bookintro")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "img");
    }
}
