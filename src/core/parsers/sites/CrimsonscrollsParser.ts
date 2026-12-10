import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("crimsonscrolls.net", () => new CrimsonscrollsParser());

interface CrimsonscrollsTocItem {
    url?: string;
    number?: number | string;
    title?: string;
}

interface CrimsonscrollsTocResponse {
    pages?: number;
    items?: CrimsonscrollsTocItem[];
}

interface CrimsonscrollsCsv2 {
    rest?: string;
    loggedIn?: boolean;
}

interface CrimsonscrollsChapter {
    sourceUrl: string;
    title: string;
    isIncludeable?: boolean;
}

export class CrimsonscrollsParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const novelId = dom
            .querySelector("[data-novel-chapters]")
            ?.getAttribute("data-novel-chapters");
        if (!novelId) {
            return [];
        }
        let tiers = [...dom.querySelectorAll("[data-chapter-access-tier]")]
            .map((b) => b.getAttribute("data-chapter-access-tier"))
            .filter((t): t is string => t != null);
        if (tiers.length === 0) {
            tiers = ["free"];
        }
        const restUrl =
            CrimsonscrollsParser.extractCsv2(dom)?.rest ??
            "https://crimsonscrolls.net/wp-json/crimsonscrolls/v2/";
        const loggedIn = CrimsonscrollsParser.isLoggedIn(dom);

        const chapters: CrimsonscrollsChapter[] = [];
        const seen = new Set<string>();
        for (const tier of tiers) {
            const tierChapters: CrimsonscrollsChapter[] = [];
            let page = 1;
            let pages = 1;
            do {
                const json = await this.fetchTocPage(restUrl, novelId, tier, page);
                pages = Number(json?.pages ?? 1);
                for (const item of json?.items ?? []) {
                    if (item.url && !seen.has(item.url)) {
                        seen.add(item.url);
                        tierChapters.push(CrimsonscrollsParser.itemToChapter(item));
                    }
                }
                chapterUrlsUI.showTocProgress(chapters.concat(tierChapters));
                ++page;
            } while (page <= pages);

            if (tierChapters.length === 0) {
                continue;
            }
            const firstChapterUrl = tierChapters[0]?.sourceUrl;
            const accessible =
                tier === "free" ||
                (loggedIn &&
                    firstChapterUrl != null &&
                    (await this.userCanAccessChapter(firstChapterUrl)));
            for (const c of tierChapters) {
                c.isIncludeable = accessible;
            }
            chapters.push(...tierChapters);
        }
        return chapters;
    }

    async fetchTocPage(restUrl: string, novelId: string, tier: string, page: number) {
        const params = new URLSearchParams({
            novel_id: novelId,
            tier: tier,
            page: String(page),
            per_page: "100",
            search: "",
            order: "ASC",
        });
        return (
            await HttpClient.fetchJson<CrimsonscrollsTocResponse>(
                restUrl + "novel-chapters?" + params.toString(),
            )
        ).json;
    }

    static itemToChapter(item: CrimsonscrollsTocItem): CrimsonscrollsChapter {
        const number = String(item.number ?? "").trim();
        const title = String(item.title ?? "").trim();
        const fullTitle = number
            ? "Chapter " + number + (title ? ": " + title : "")
            : title || "Chapter";
        return {
            sourceUrl: item.url ?? "",
            title: fullTitle,
        };
    }

    static extractCsv2(dom: Document): CrimsonscrollsCsv2 | null {
        for (const script of dom.querySelectorAll("script")) {
            const match = script.textContent.match(/CSV2\s*=\s*(\{.*?\});/s);
            if (match?.[1]) {
                try {
                    return JSON.parse(match[1]) as CrimsonscrollsCsv2;
                } catch (_e) {
                    return null;
                }
            }
        }
        return null;
    }

    static isLoggedIn(dom: Document) {
        if (dom.body?.classList.contains("logged-in")) {
            return true;
        }
        return !!CrimsonscrollsParser.extractCsv2(dom)?.loggedIn;
    }

    async userCanAccessChapter(url: string) {
        try {
            const chapterDom = (await HttpClient.wrapFetch(url)).responseXML;
            return (
                chapterDom.querySelector("article.cs-reader") !== null &&
                chapterDom.querySelector(".cs-tier-gate") === null
            );
        } catch (_e) {
            return false;
        }
    }

    override findContent(dom: Document) {
        return dom.querySelector("article.cs-reader");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".cs-reader-title h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        // keep the chapter <h1>, only drop the novel name shown above it
        util.removeChildElementsMatchingSelector(
            element,
            ".cs-reader-title p, .cs-chapter-ad, " +
                ".cs-reader-end-watermark, .cs-copy-watermark, .cs-tier-gate",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".cs-novel-info h1");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector(".cs-novel-creator-card--author strong a");
        return author?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        return [...dom.querySelectorAll(".cs-detail-genres a")]
            .map((a) => a.textContent.trim())
            .join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".cs-synopsis-content")?.textContent.trim() ?? "";
    }

    override findCoverImageUrl(dom: Document) {
        return (
            dom.querySelector("meta[property='og:image']")?.getAttribute("content") ??
            util.getFirstImgSrc(dom, ".cs-cover")
        );
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".cs-synopsis-content")];
    }
}
