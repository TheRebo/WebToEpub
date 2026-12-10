import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
  Parser for https://www.literotica.com
*/

parserFactory.register("literotica.com", () => new LiteroticaParser());

interface LiteroticaAuthorObj {
    name?: string;
}

type LiteroticaAuthor = string | LiteroticaAuthorObj | LiteroticaAuthor[];

interface LiteroticaTagObj {
    name?: string;
    tag?: string;
    keyword?: string;
}

type LiteroticaTag = string | LiteroticaTagObj;

interface LiteroticaArticleLd {
    "@type"?: string | string[];
    headline?: string;
    author?: LiteroticaAuthor;
    description?: string;
    keywords?: string | LiteroticaTag[];
    datePublished?: string;
}

export class LiteroticaParser extends Parser {
    title: Element | string | null = null;
    author: string = "";
    description: string = "";
    tags: string[] = [];
    datePublished: string | null = null;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let section = dom.baseURI.split("//")[1]?.split("/")[1] ?? "";
        const isChapterpage = section === "s";
        let isOneChapter = false;
        if (isChapterpage) {
            const serieslink = [...dom.querySelectorAll<HTMLAnchorElement>("a")].filter((a) =>
                a.href.includes("https://www.literotica.com/series/se/"),
            );
            if (serieslink[0]) {
                dom = (await HttpClient.wrapFetch(serieslink[0].href)).responseXML;
                section = dom.baseURI.split("//")[1]?.split("/")[1] ?? "";
            } else {
                isOneChapter = true;
            }
        }
        if (isOneChapter) {
            const chapterURL = new URL(dom.baseURI);
            return [
                {
                    sourceUrl: chapterURL.origin + chapterURL.pathname,
                    title: this.findChapterTitle(dom)?.textContent,
                },
            ];
        } else {
            return this.getChapterUrlsFromMultipleTocPages(
                dom,
                this.chaptersFromMemberPage,
                section === "top" ? this.getUrlOfTopTocPages : this.getUrlOfCategoryTocPages,
                chapterUrlsUI,
            );
        }
    }

    override async loadEpubMetaInfo(dom: Document) {
        const section = dom.baseURI.split("//")[1]?.split("/")[1] ?? "";
        const isChapterpage = section === "s";
        if (!isChapterpage) {
            const randomChapter = [...dom.querySelectorAll<HTMLAnchorElement>("a")].filter((a) =>
                a.href.includes("https://www.literotica.com/s/"),
            );
            if (randomChapter[0]) {
                dom = (await HttpClient.wrapFetch(randomChapter[0].href)).responseXML;
            }
        }
        const article = LiteroticaParser.articleMetadata(dom);
        this.title =
            dom.querySelector('div[data-tab="tabpanel-series"] a')?.textContent ??
            article?.headline ??
            dom.querySelector("h1");
        this.author =
            LiteroticaParser.authorName(article?.author) ||
            [...dom.querySelectorAll<HTMLAnchorElement>("a[href*='/authors/']")]
                .map((a) => a.textContent.trim() || a.title?.trim())
                .find((name) => name) ||
            "";
        this.description =
            article?.description ??
            dom.querySelector('div[data-tab="tabpanel-info"] div')?.textContent ??
            "";
        this.tags = LiteroticaParser.tagNames(article?.keywords);
        if (this.tags.length === 0) {
            this.tags = LiteroticaParser.tagNames(
                dom.querySelector<HTMLMetaElement>("meta[name='keywords']")?.content,
            );
        }
        if (this.tags.length === 0) {
            this.tags = [...dom.querySelectorAll('div[data-tab="tabpanel-tags"] a')]
                .map((a) => a.textContent.trim())
                .filter((tag) => tag !== "");
        }
        this.datePublished =
            article?.datePublished ??
            dom.querySelector<HTMLMetaElement>("meta[property='article:published_time']")
                ?.content ??
            null;
        return;
    }

    static articleMetadata(dom: Document): LiteroticaArticleLd | null {
        for (const element of dom.querySelectorAll("script[type='application/ld+json']")) {
            try {
                const data = JSON.parse(element.textContent) as
                    | LiteroticaArticleLd
                    | LiteroticaArticleLd[]
                    | { "@graph"?: LiteroticaArticleLd[] };
                const entries = Array.isArray(data)
                    ? data
                    : "@graph" in data && Array.isArray(data["@graph"])
                      ? data["@graph"]
                      : [data as LiteroticaArticleLd];
                const article = entries.find((entry) => {
                    const types = Array.isArray(entry?.["@type"])
                        ? entry["@type"]
                        : [entry?.["@type"]];
                    return types.includes("Article");
                });
                if (article != null) {
                    return article;
                }
            } catch (_error) {
                // Ignore unrelated or malformed structured data and use the DOM fallbacks.
            }
        }
        return null;
    }

    static authorName(author: LiteroticaAuthor | undefined): string {
        if (Array.isArray(author)) {
            return author
                .map((a) => LiteroticaParser.authorName(a))
                .filter((a) => a)
                .join(", ");
        }
        return typeof author === "string" ? author.trim() : (author?.name?.trim() ?? "");
    }

    static tagNames(keywords: string | LiteroticaTag[] | undefined): string[] {
        if (Array.isArray(keywords)) {
            return keywords.map((tag) => LiteroticaParser.tagName(tag)).filter((tag) => tag !== "");
        }
        return typeof keywords === "string"
            ? keywords
                  .split(",")
                  .map((tag) => tag.trim())
                  .filter((tag) => tag !== "")
            : [];
    }

    static tagName(tag: LiteroticaTag): string {
        if (typeof tag === "string") {
            return tag.trim();
        }
        return `${tag?.name ?? tag?.tag ?? tag?.keyword ?? ""}`.trim();
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractSubject() {
        const tags = this.tags;
        return tags.join(", ");
    }

    override extractDescription() {
        return this.description.trim();
    }

    override extractDatePublished() {
        return this.datePublished;
    }

    override findCoverImageUrl() {
        return "";
    }

    getUrlOfTopTocPages(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("span.pwrpr a:last-child ");
        const urls = [];
        if (link != null) {
            const limit = parseInt(link.text);
            for (let i = 1; i <= limit; i++) {
                urls.push(LiteroticaParser.buildTopUrl(link, i));
            }
        }
        return urls;
    }
    getUrlOfCategoryTocPages(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("div.b-alpha-links li:last-child a");

        const urls = [];
        if (link != null) {
            const limit = parseInt(link.href.split("/").pop() ?? "");

            for (let i = 1; i <= limit; i++) {
                urls.push(LiteroticaParser.buildCategoryUrl(link, i));
            }
        }

        return urls;
    }

    static buildTopUrl(link: HTMLAnchorElement, i: number) {
        link.search = `?page=${i}`;
        return link.href;
    }
    static buildCategoryUrl(link: HTMLAnchorElement, i: number) {
        const pathname = link.pathname.split("/").slice(0, -1);
        link.pathname = pathname.join("/") + `/${i}-page`;
        return link.href;
    }

    chaptersFromMemberPage(dom: Document) {
        const section = dom.baseURI.split("//")[1]?.split("/")[1] ?? "";

        if (section === "series") {
            const links = [...dom.querySelectorAll("ul li a._link_qr6sx_55")];
            return links.map((a) => util.hyperLinkToChapter(a));
        } else if (section === "s") {
            const content = dom.querySelector("div.aa_ht");
            return content === null ? [] : util.hyperlinksToChapterList(content);
        } else if (section === "stories") {
            const links = [
                ...dom.querySelectorAll(
                    "td.fc a, div.b-story-list-box h3 a, div.b-story-list h3 a",
                ),
            ];
            if (0 < links.length) {
                return links.map((a) => util.hyperLinkToChapter(a));
            }
            const content = dom.querySelector("div.b-story-list");
            return content === null ? [] : util.hyperlinksToChapterList(content);
        } else {
            const links = [...dom.querySelectorAll("td.mcol a:first-child")];
            if (0 < links.length) {
                return links.map((a) => util.hyperLinkToChapter(a));
            }
            const content = dom.querySelector("div.b-story-list");
            return content === null ? [] : util.hyperlinksToChapterList(content);
        }
    }

    override findContent(dom: Document) {
        const ret =
            dom.querySelector('div[itemprop="articleBody"]') || dom.querySelector("body div");
        if (!ret) {
            return null;
        }
        const firstChild = ret.firstChild as HTMLElement | null;
        if (firstChild?.style) {
            firstChild.style.removeProperty("max-height");
        }
        const lastChild = ret.lastChild as HTMLElement | null;
        if (lastChild && lastChild.innerText === "Report") {
            lastChild.remove();
        }
        return ret;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, this.moreChapterTextUrl);
    }

    moreChapterTextUrl(dom: Document, url?: string, count?: number): string | null {
        const prevnode =
            dom.querySelector('span[title="Previous Page"]') ??
            dom.querySelector('a[title="Previous Page"]');
        const prevparentnode = prevnode?.parentElement;
        const pageIds = prevparentnode
            ? [...prevparentnode.querySelectorAll<HTMLAnchorElement>("a")]
                  .map((o) => parseInt(o.href.split("=")[1] ?? ""))
                  .filter((t) => t !== 1)
            : [];
        const totalPages = 0 < pageIds.length ? (pageIds.pop() ?? 0) : 0;
        if (count !== undefined && url !== undefined && count <= totalPages) {
            return url + "?page=" + count;
        }
        return null;
    }
}
