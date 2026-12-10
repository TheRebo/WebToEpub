import { Parser, NULL_TOC_PROGRESS, type TocProgress, type WebPage, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface TapasEpisode {
    id: number | string;
    scene: string | number;
    title: string;
    free?: boolean;
    free_access?: boolean;
    unlocked?: boolean;
}

interface TapasEpisodesPage {
    episodes: TapasEpisode[];
    pagination: {
        has_next: boolean;
    };
}

interface TapasEpisodesResponse {
    data: TapasEpisodesPage;
}

//not dead yet
parserFactory.register("tapas.io", () => new TapasParser());
//dead url
parserFactory.register("m.tapas.io", () => new TapasParser());

export class TapasParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let pageNum = 1;
        const retrieve_count = 20;

        const seriesId =
            dom
                .querySelector("meta[property='al:android:url']")
                ?.getAttribute("content")
                ?.split("/", 4)
                .pop() ?? "";
        let chapterList: Chapter[] = [];
        let chapterResponse: TapasEpisodesPage;

        do {
            chapterResponse = await TapasParser.fetchPartialChapterList(
                seriesId,
                pageNum++,
                retrieve_count,
            );
            const chapters = TapasParser.parseEpisodeDataToChapterList(chapterResponse.episodes);
            chapterUrlsUI.showTocProgress(chapters.map((item) => item));
            chapterList = chapterList.concat(chapters);
        } while (
            chapterResponse.pagination.has_next &&
            chapterResponse.episodes.length === retrieve_count
        );

        return chapterList;
    }

    static async fetchPartialChapterList(
        id: string,
        page: number,
        retrieve_count: number,
    ): Promise<TapasEpisodesPage> {
        const restUrl = `https://tapas.io/series/${id}/episodes?page=${page}&sort=OLDEST&max_limit=${retrieve_count}`;
        const response = await HttpClient.fetchJson<TapasEpisodesResponse>(restUrl);
        return response.json.data;
    }

    static parseEpisodeDataToChapterList(episodes: TapasEpisode[]) {
        return episodes
            .filter((item) => item.free || item.free_access || item.unlocked)
            .map((item) => {
                const title = item.scene + ": " + item.title;
                return {
                    sourceUrl: `https://tapas.io/episode/${item.id}`,
                    title: title,
                };
            });
    }

    override findContent(dom: Document) {
        return dom.querySelector("#viewport") || dom.querySelector("article");
    }

    override extractTitleImpl(dom: Document) {
        const title =
            dom.querySelector(".series-root .title") ||
            dom.querySelector(".center-info .center-info__title--small") ||
            dom.querySelector("title");
        return title?.textContent ?? null;
    }

    override extractAuthor(dom: Document) {
        const authorLabel =
            dom.querySelector(".creator") ||
            dom.querySelector(".viewer-section--episode .name-wrapper .name");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        const title =
            dom.querySelector(".center-info .js-ep-title") ||
            dom.querySelector("div.viewer__header p.title");
        return title?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return (
            util.getFirstImgSrc(dom, ".info--bottom") ||
            util.getFirstImgSrc(dom, ".info-body") ||
            util.getFirstImgSrc(dom, ".thumb")
        );
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        content.querySelectorAll("*").forEach((element) => {
            util.removeAttributes(element, ["dir", "role", "lang"]);
            util.replaceSemanticInlineStylesWithTags(element, true);
            if (element.id?.startsWith("docs-internal-guid-")) {
                element.removeAttribute("id");
            }
            element.classList.remove("MsoNormal");

            if (element.tagName?.toLowerCase() === "w:sdt") {
                // tag <w:sdt> is not valid XHTML, convert it to span with class="sdttag"
                util.removeAttributes(element, ["id", "sdttag"]);
                const spanElement = element.ownerDocument.createElement("span");
                spanElement.classList.add("sdttag");
                util.convertElement(element, spanElement);
            }
        });
    }

    override preprocessRawDom(webPageDom: Document) {
        if (webPageDom.documentElement !== null) {
            util.resolveLazyLoadedImages(webPageDom.documentElement, "article img.js-lazy");
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".description__body")];
    }
}
