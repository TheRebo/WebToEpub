import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url
parserFactory.register("novelupdates.online", () => new NovelUpdatesOnlineParser());
parserFactory.register("boxnovel.net", () => new NovelUpdatesOnlineParser());

export class NovelUpdatesOnlineParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const fetchedUrls = new Set<string>();
        fetchedUrls.add(dom.baseURI + "/1#chapter-section");
        let chapters = NovelUpdatesOnlineParser.extractPartialChapterList(dom);
        chapterUrlsUI.showTocProgress(chapters);
        let url = NovelUpdatesOnlineParser.nextTocUrl(dom, fetchedUrls);
        while (url != null) {
            const newDom = (await HttpClient.wrapFetch(url)).responseXML;
            const partialList = NovelUpdatesOnlineParser.extractPartialChapterList(newDom);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
            url = NovelUpdatesOnlineParser.nextTocUrl(newDom, fetchedUrls);
        }
        return chapters.reverse();
    }

    static nextTocUrl(dom: Document, fetchedUrls: Set<string>) {
        const urls = [...dom.querySelectorAll<HTMLAnchorElement>("a#navigation-ajax")]
            .map((a) => a.href)
            .filter((u) => !fetchedUrls.has(u));
        const nextUrl = urls[0];
        if (nextUrl != null) {
            fetchedUrls.add(nextUrl);
            return nextUrl;
        }
        return null;
    }

    static extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("#chapter-section ul");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.post-title h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary__content")];
    }
}
