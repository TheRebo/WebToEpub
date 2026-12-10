import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface WetriedChapterItem {
    chapter_title: string;
    chapter_name: string;
    chapter_slug: string;
    series: {
        series_slug: string;
    };
}

interface WetriedChapterListResponse {
    data: WetriedChapterItem[];
}

interface WetriedSeriesItem {
    id: string | number;
    title?: string;
    thumbnail?: string;
    description?: string;
}

interface WetriedSeriesResponse {
    data: WetriedSeriesItem[];
}

parserFactory.register("wetriedtls.com", () => new WetriedTlsParser());

export class WetriedTlsParser extends Parser {
    id: string | number | null = null;
    title: string = "";
    thumbnail: string | null = null;
    description: string = "";
    chaptersSourceTitleMap: Map<string, string>;

    constructor() {
        super();
        this.minimumThrottle = 2000;
        this.chaptersSourceTitleMap = new Map();
    }

    override populateUIImpl() {
        const el = document.getElementById("removeChapterNumberRow");
        if (el) el.hidden = false;
    }

    override async getChapterUrls() {
        const chapterJson = (
            await HttpClient.fetchJson<WetriedChapterListResponse>(
                `https://api.wetriedtls.com/chapters/${this.id}?page=1&perPage=9999&order=asc`,
            )
        ).json;

        const removeNum = this.userPreferences.removeChapterNumbers.value;
        return chapterJson.data.map((chapter) => {
            const titleParts = removeNum
                ? [chapter.chapter_title]
                : [chapter.chapter_name, chapter.chapter_title];
            const item = {
                sourceUrl: `https://wetriedtls.com/series/${chapter.series.series_slug}/${chapter.chapter_slug}`,
                title: titleParts.filter((part) => part && part.trim()).join(" - "),
            };
            this.chaptersSourceTitleMap.set(item.sourceUrl, item.title);
            return item;
        });
    }

    override async loadEpubMetaInfo(dom: Document) {
        const bookTitle =
            dom
                .querySelector("meta[property='og:title']")
                ?.getAttribute("content")
                ?.replace(/\s*-\s*We Tried TLS\s*$/i, "")
                .trim() || dom.querySelector("main h1")?.textContent.trim();
        if (!bookTitle) {
            throw new Error("Could not find series title on this page.");
        }

        const series = (
            await HttpClient.fetchJson<WetriedSeriesResponse>(
                "https://api.wetriedtls.com/query?adult=true&query_string=" +
                    encodeURIComponent(bookTitle),
            )
        ).json;
        if (series.data.length === 0) {
            throw new Error("No series found for the given title.");
        }

        const novelData = series.data.find((s) => s.title?.trim() === bookTitle) || series.data[0];
        if (novelData) {
            this.id = novelData.id;
            this.title = novelData.title ?? "";
            this.thumbnail = novelData.thumbnail ?? null;
            this.description = novelData.description ?? "";
        }
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const article = dom.querySelector("article[data-reader-article]");
        if (article == null) {
            throw new Error("No chapter content found.");
        }
        const newDoc = Parser.makeEmptyDocForContent(url);
        const content = util.sanitize(article.innerHTML);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "p:empty");
        this.removeTranslatorHeader(element);
        for (const p of element.querySelectorAll("p")) {
            if (p.textContent.includes("dsc.gg")) {
                p.remove();
            }
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    // Only strips the leading credit block, so bold text inside the story is kept
    removeTranslatorHeader(element: Element) {
        const headerPattern =
            /^(WeTried Translations|Translator|Editor|Discord|◈|_+$|─+$|Chapter \d+)/i;
        while (element.firstElementChild != null) {
            const first = element.firstElementChild;
            const text = first.textContent.trim();
            const firstChild = first.firstElementChild;
            const isBoldOnly =
                first.tagName === "P" &&
                first.children.length === 1 &&
                firstChild !== null &&
                firstChild.tagName === "STRONG" &&
                firstChild.textContent.trim() === text;
            if (text === "" || headerPattern.test(text) || isBoldOnly) {
                first.remove();
            } else {
                break;
            }
        }
    }

    override extractTitleImpl() {
        return this.title.trim();
    }

    override extractAuthor(dom: Document) {
        const dt = Array.from(dom?.querySelectorAll("dt") ?? []).find(
            (el) => el.textContent.trim() === "Author",
        );
        return dt?.nextElementSibling?.textContent.trim() || super.extractAuthor(dom);
    }

    override extractDescription() {
        return this.description.trim();
    }

    override findCoverImageUrl() {
        return this.thumbnail;
    }

    override findChapterTitle(dom: Document) {
        return this.chaptersSourceTitleMap.get(dom.baseURI);
    }
}
