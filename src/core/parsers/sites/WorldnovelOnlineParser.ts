import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("worldnovel.online", () => new WorldnovelOnlineParser());

interface WorldnovelChapterJson {
    permalink: string;
    post_title: string;
}

export class WorldnovelOnlineParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let chapters: Chapter[] = [];
        const category = dom.body.getAttribute("attr");
        const numTocPages = [...dom.querySelectorAll("div[data-paged]")].length;
        for (let page = 1; page <= numTocPages; ++page) {
            const url =
                "https://www.worldnovel.online/wp-json/novel-id/v1/dapatkan_chapter_dengan_novel?category=" +
                category +
                "&perpage=100&order=ASC&paged=" +
                page;
            const partialList = (await HttpClient.fetchJson<WorldnovelChapterJson[]>(url)).json.map(
                (c) => this.jsonToChapter(c),
            );
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    jsonToChapter(json: WorldnovelChapterJson) {
        return {
            sourceUrl: json.permalink,
            title: json.post_title,
            newArc: null,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#soop");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("li.breadcrumb-item.active");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".code-block, ins, .chapternav, a[href='javascript:void(0)']",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h3.post-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main#main div.container");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#maintab div.post-content")];
    }
}
