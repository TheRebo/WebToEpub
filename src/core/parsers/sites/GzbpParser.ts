import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.gzbpi.com", () => new GzbpParser());

export class GzbpParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const url = dom.baseURI.replace("/info/", "/wapbook/");
        const newDom = (await HttpClient.wrapFetch(url)).responseXML;
        return await this.walkTocPages(
            newDom,
            this.getChapterUrlsFromTocPage,
            this.nextTocPageUrl,
            chapterUrlsUI,
        );
    }

    getChapterUrlsFromTocPage(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("ul.fk li a")]
            .filter((a) => a.href.includes("wapbook"))
            .map((a) => util.hyperLinkToChapter(a));
    }

    nextTocPageUrl(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("div.xypa a");
        return link === null ? null : link.href;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content-txt");
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("div.xx li");
        return title === null ? null : title.textContent;
    }

    // language used
    // Optional, if not provided, will default to ISO code for English "en"
    /*
    extractLanguage(dom) {
        return dom.querySelector("html").getAttribute("lang");
    }
    */

    override removeUnwantedElementsFromContentElement(element: Element) {
        const toRemove = [...element.querySelectorAll("div")].filter((d) =>
            d.textContent.includes("本章未完，点击下一篇继续阅读！"),
        );
        util.removeElements(toRemove);
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("div.c_title");
        return title === null ? null : title.textContent.trim();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.xsfm");
    }

    override async fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, this.moreChapterTextUrl);
    }

    moreChapterTextUrl(dom: Document, url?: string, count?: number): string | null {
        // finding next page URL, need to sse if any script holds
        // the expected value
        if (!url || count === undefined) {
            return null;
        }
        const nextUrl = url.replace(".html", "-" + count + ".html");
        const leaf = nextUrl.split("/").pop() ?? "";

        const scripts = [...dom.querySelectorAll("script")].filter((script) =>
            script.textContent.includes(leaf),
        );

        return 0 < scripts.length ? nextUrl : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.jianjie")];
    }
}
