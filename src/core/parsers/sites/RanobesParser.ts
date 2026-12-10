import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import {
    HttpClient,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";

interface RanobesTocChapter {
    link: string;
    title: string;
}

interface RanobesTocJson {
    chapters: RanobesTocChapter[];
    pages_count: number;
}

parserFactory.register("ranobes.net", () => new RanobesNetParser());
parserFactory.register("ranobes.top", () => new RanobesNetParser());
parserFactory.register("ranobes.com", () => new RanobesParser());

export class RanobesParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 2000;
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[] | null | undefined> {
        const chapters: Chapter[] = [];
        let tocUrl = dom.querySelector<HTMLAnchorElement>(
            "div.r-fullstory-chapters-foot a[title='Go to table of contents']",
        )?.href;
        if (tocUrl == null) {
            tocUrl = dom.querySelector<HTMLAnchorElement>(
                "div.r-fullstory-chapters-foot a[title='Перейти в оглавление']",
            )?.href;
        }
        if (tocUrl == null) {
            return [...dom.querySelectorAll<HTMLAnchorElement>("ul.chapters-scroll-list a")]
                .map((a) => ({
                    sourceUrl: a.href,
                    title: a.querySelector(".title")?.textContent ?? "",
                }))
                .reverse();
        }
        const options = {
            parser: this,
        };
        const tocDom = (await HttpClient.wrapFetch(tocUrl, options)).responseXML;
        const urlsOfTocPages = RanobesParser.extractTocPageUrls(tocDom, tocUrl);
        return (
            await this.getChaptersFromAllTocPages(
                chapters,
                this.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
                options,
            )
        ).reverse();
    }

    static extractTocPageUrls(dom: Document, baseUrl: string) {
        const max = RanobesParser.extractTocJson(dom)?.pages_count ?? 0;
        const tocUrls = [];
        for (let i = 1; i <= max; ++i) {
            tocUrls.push(`${baseUrl}page/${i}/`);
        }
        return tocUrls;
    }

    static extractTocJson(dom: Document): RanobesTocJson {
        const baseURL = new URL(dom.baseURI).hostname;
        if (baseURL !== "ranobes.com") {
            const startString = "window.__DATA__ = ";
            const scriptElement = [...dom.querySelectorAll("script")].filter((s) =>
                s.textContent.includes(startString),
            )[0];
            return scriptElement != null
                ? (util.locateAndExtractJson(
                      scriptElement.textContent,
                      startString,
                  ) as RanobesTocJson)
                : { chapters: [], pages_count: 0 };
        } else {
            const linkElement = Math.max(
                ...[...dom.querySelectorAll(".pages a")].map((a) => parseInt(a.textContent)),
            );
            return Infinity === linkElement || -Infinity === linkElement
                ? { chapters: [], pages_count: 0 }
                : { chapters: [], pages_count: linkElement };
        }
    }

    extractPartialChapterList(dom: Document) {
        const baseURL = new URL(dom.baseURI).hostname;
        if (baseURL !== "ranobes.com") {
            return RanobesParser.extractTocJson(dom).chapters.map((c) => ({
                sourceUrl: c.link,
                title: c.title,
            }));
        } else {
            const Chapterlist = dom.querySelector("#dle-content");
            if (Chapterlist === null) {
                return [];
            }
            const RemoveNavigation = Chapterlist.querySelector(".navigation");
            if (RemoveNavigation !== null) {
                Chapterlist.removeChild(RemoveNavigation);
            }
            return util.hyperlinksToChapterList(Chapterlist);
        }
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("div#arrticle");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        const title = dom.querySelector("h1.title");
        if (title !== null) {
            util.removeChildElementsMatchingSelector(title, "span.subtitle, span[hidden]");
        }
        return title;
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel = dom.querySelector("span[itemprop='creator'] a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        const title = dom.querySelector(
            "h1.title, div#arrticle h1, div#arrticle h2, div#arrticle h3",
        );
        if (title !== null) {
            util.removeChildElementsMatchingSelector(title, "span, div");
        }
        return title ? title.textContent : super.findChapterTitle(dom);
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.r-fullstory-poster");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.moreless__full")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "a");
        return node;
    }
}

export class RanobesNetParser extends RanobesParser {
    constructor() {
        super();
        this.minimumThrottle = 8000;
    }

    override async fetchChapter(url: string) {
        const options = {
            parser: this,
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    override isCustomError(response: WrappedResponse) {
        if (response.responseXML.title === "Just a moment...") {
            return true;
        }
        return false;
    }

    override setCustomErrorResponse(url: string, wrapOptions: WrapOptions) {
        const newresp: CustomErrorResult = {};
        newresp.url = url;
        newresp.wrapOptions = wrapOptions;
        newresp.response = {};
        newresp.response.url = url;
        newresp.response.status = 403;
        return newresp;
    }
}
