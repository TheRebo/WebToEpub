import { Parser, NULL_TOC_PROGRESS, type Chapter, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("novelsquare.blog", () => new NovelsquareParser());

export class NovelsquareParser extends Parser {
    dom: Document | null = null;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        if (!dom.baseURI.match(new RegExp("/chapters$"))) {
            dom = (await HttpClient.wrapFetch(dom.baseURI + "/chapters")).responseXML;
        }
        const baseUrl = dom.baseURI;
        let nextTocIndex = 1;
        const pageLinks = [...dom.querySelectorAll("div.pagenav .page-link")];
        const getMax = (a: number, b: number) => Math.max(a || 0, b || 0);
        const maxToCnumber = pageLinks.map((a) => parseInt(a.textContent, 10)).reduce(getMax, 0);
        const nextTocPageUrl = function (
            _dom: Document,
            _chapters?: Chapter[],
            lastFetch?: Chapter[],
        ) {
            return nextTocIndex <= maxToCnumber && lastFetch !== undefined && 0 < lastFetch.length
                ? `${baseUrl}?page=${++nextTocIndex}`
                : null;
        };

        return await this.walkTocPages(
            dom,
            NovelsquareParser.getChapterUrlsFromTocPage,
            nextTocPageUrl,
            chapterUrlsUI,
        );
    }

    static getChapterUrlsFromTocPage(dom: Document) {
        const menu = dom.querySelector("div#chpagedlist .chapter-list");
        return menu === null ? [] : util.hyperlinksToChapterList(menu);
    }

    override async loadEpubMetaInfo(dom: Document) {
        if (dom.baseURI.match(new RegExp("/chapters$"))) {
            dom = (await HttpClient.wrapFetch(dom.baseURI.slice(0, dom.baseURI.length - 9)))
                .responseXML;
        }
        this.dom = dom;
        return;
    }

    override extractTitleImpl() {
        return this.dom?.querySelector("h1 .novel-title") ?? null;
    }

    override extractAuthor() {
        const authorLabel = this.dom?.querySelector("div.author a > span");
        return authorLabel?.textContent ?? super.extractAuthor(this.dom ?? undefined);
    }

    override extractSubject() {
        const tags = [...(this.dom?.querySelectorAll("div.categories a") ?? [])];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription() {
        return this.dom?.querySelector("div.m-desc .inner")?.textContent.trim() ?? "";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter-title");
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".box-notification");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl() {
        const coverImage = this.dom?.querySelector(".cover") ?? null;
        return coverImage?.querySelector("img")?.src ?? null;
    }
}
