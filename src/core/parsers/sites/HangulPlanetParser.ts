import { Parser, NULL_TOC_PROGRESS, type Chapter, type TocProgress } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("hangulplanet.com", () => new HangulPlanetParser());

export class HangulPlanetParser extends Parser {
    novelDom: Document | null = null;

    constructor() {
        super();
        this.minimumThrottle = 1500;
        this.novelDom = null;
    }

    novelUrl(dom: Document) {
        const url = new URL(dom.baseURI);
        const [, route, novelSlug] = url.pathname.split("/");
        if (route !== "novel" || !novelSlug) {
            throw new Error("Open a Hangul Planet novel or chapter page first.");
        }
        return `${url.origin}/novel/${novelSlug}`;
    }

    override async loadEpubMetaInfo(dom: Document) {
        this.novelDom = dom.querySelector("#chapters")
            ? dom
            : (await HttpClient.wrapFetch(this.novelUrl(dom))).responseXML;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUi: TocProgress = NULL_TOC_PROGRESS) {
        const novelUrl = this.novelUrl(dom);
        const firstPageUrl = `${novelUrl}?order=asc`;
        const firstPage = (await HttpClient.wrapFetch(firstPageUrl)).responseXML;
        const seenChapterUrls = new Set<string>();
        const chapters = await this.walkTocPages(
            firstPage,
            (page) => {
                this.restoreStreamedChapters(page);
                const toc = page.querySelector("#chapters");
                if (!toc) {
                    throw new Error("Could not find Hangul Planet's public chapter list.");
                }
                return this.extractPublicChapters(toc, novelUrl, seenChapterUrls);
            },
            (page) => {
                const toc = page.querySelector("#chapters");
                if (!toc) {
                    throw new Error("Could not find Hangul Planet's public chapter list.");
                }
                return this.findNextTocPageUrl(toc, novelUrl);
            },
            {
                showTocProgress: (chapters) => chapterUrlsUi?.showTocProgress(chapters),
            },
        );
        if (!chapters.length) {
            throw new Error("No public chapters found on Hangul Planet.");
        }
        return chapters;
    }

    extractPublicChapters(toc: Element, novelUrl: string, seenChapterUrls: Set<string>): Chapter[] {
        const chapters: Chapter[] = [];
        for (const link of toc.querySelectorAll("a[href]")) {
            const href = link.getAttribute("href");
            if (!href) {
                continue;
            }
            const chapterUrl = new URL(href, novelUrl);
            if (!chapterUrl.href.startsWith(`${novelUrl}/`)) {
                continue;
            }
            chapterUrl.search = "";
            chapterUrl.hash = "";
            if (seenChapterUrls.has(chapterUrl.href)) {
                continue;
            }
            seenChapterUrls.add(chapterUrl.href);
            chapters.push({
                sourceUrl: chapterUrl.href,
                title: (link.querySelector(".line-clamp-1") || link).textContent.trim(),
            });
        }
        return chapters;
    }

    findNextTocPageUrl(toc: Element, novelUrl: string): string | null {
        const nextPageLink = toc.querySelector("a[rel=next][href]:not([aria-disabled=true])");
        const href = nextPageLink?.getAttribute("href");
        if (!href) {
            return null;
        }
        const nextPageUrl = new URL(href, novelUrl);
        const novelPageUrl = new URL(novelUrl);
        if (
            nextPageUrl.origin !== novelPageUrl.origin ||
            nextPageUrl.pathname !== novelPageUrl.pathname
        ) {
            throw new Error("Hangul Planet pagination left the novel page.");
        }
        nextPageUrl.hash = "";
        return nextPageUrl.href;
    }

    restoreStreamedChapters(dom: Document) {
        for (const placeholder of dom.querySelectorAll('template[id^="P:"]')) {
            const streamedContentId = `S:${placeholder.id.slice(2)}`;
            const streamedContent = dom.getElementById(streamedContentId);
            if (streamedContent) {
                placeholder.replaceWith(...streamedContent.childNodes);
                streamedContent.remove();
            }
        }
    }

    override findContent(dom: Document) {
        return dom.querySelector("article[data-reader-article] .reader-prose");
    }

    override extractTitleImpl(dom: Document) {
        return Parser.extractTitleDefault(this.novelDom || dom);
    }

    override findCoverImageUrl(dom: Document) {
        return (
            (this.novelDom || dom).querySelector<HTMLMetaElement>('meta[property="og:image"]')
                ?.content || null
        );
    }

    override extractDescription(dom: Document) {
        const page = this.novelDom || dom;
        const synopsis = [...page.querySelectorAll("section")].find(
            (section) => section.querySelector("h2")?.textContent.trim() === "Synopsis",
        );
        return synopsis?.querySelector(".prose")?.textContent.trim() || "";
    }

    override extractSubject(dom: Document) {
        return [...(this.novelDom || dom).querySelectorAll('a[href*="/browse?genre="]')]
            .map((link) => link.textContent.trim())
            .join(", ");
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        for (const paragraph of content.querySelectorAll("p")) {
            const paragraphText = paragraph.textContent.trim().toLowerCase();
            if (paragraphText.startsWith("join our discord server:")) {
                paragraph.remove();
            }
        }
        super.removeUnwantedElementsFromContentElement(content);
    }
}
