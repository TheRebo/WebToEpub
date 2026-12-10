// Ai generated + Gemini 3.8 Flash
// Migrated from `plugin/js/parsers/KaystlsParser.js` on the `legacy` branch.
// The parser's logic is unchanged; only the module wiring is new.

import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("kaystls.site", () => new KaystlsParser());

interface KaystlsChapter {
    href: string;
    title?: string;
}

interface KaystlsTocData {
    isChapter?: boolean;
    seriesHref?: string;
    chapters: KaystlsChapter[];
}

export class KaystlsParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1000;
    }

    override async getChapterUrls(dom: Document) {
        let tocData = this.extractTocFromScript(dom);

        // If user opened extension on a chapter page, fetch series page for full metadata
        if (tocData?.isChapter && tocData?.seriesHref) {
            try {
                const seriesDom = (await HttpClient.fetchHtml(tocData.seriesHref)).responseXML;
                if (seriesDom) {
                    this.state.firstPageDom = seriesDom;
                    const seriesToc = this.extractTocFromScript(seriesDom);
                    if (seriesToc && seriesToc.chapters.length > 0) {
                        tocData = seriesToc;
                    }
                }
            } catch {
                // If fetch fails, keep current tocData
            }
        }

        if (tocData && tocData.chapters.length > 0) {
            return tocData.chapters
                .map((c) => ({
                    sourceUrl: new URL(c.href, dom.baseURI).href,
                    title: c.title?.trim(),
                }))
                .filter((c) => util.isUrl(c.sourceUrl) && !util.isNullOrEmpty(c.title));
        }

        // Fallback: DOM navigation links
        const chapterElements = dom.querySelectorAll(
            "div.wp-block-columns a.wp-block-navigation-item__content, " +
                ".wp-block-navigation a.wp-block-navigation-item__content, " +
                ".kstoc-list a, " +
                "div.entry-content a[href*='/chapter-']",
        );
        return [...chapterElements].map((a) => util.hyperLinkToChapter(a));
    }

    extractTocFromScript(dom: Document): KaystlsTocData | null {
        const script = dom.querySelector("script#kay-series-toc-js-js-after");
        const scriptElements = script ? [script] : dom.querySelectorAll("script");
        for (const s of scriptElements) {
            const text = s.textContent;
            if (text && text.includes("KaySeriesTOCData")) {
                const start = text.indexOf("window.KaySeriesTOCData");
                const braceStart = text.indexOf("{", start);
                let end = text.indexOf("};\n", braceStart);
                if (end === -1) {
                    end = text.indexOf("};", braceStart);
                }
                if (braceStart !== -1 && end !== -1) {
                    try {
                        const jsonStr = text.substring(braceStart, end + 1);
                        const data = JSON.parse(jsonStr) as Partial<KaystlsTocData>;
                        if (Array.isArray(data.chapters) && data.chapters.length > 0) {
                            return data as KaystlsTocData;
                        }
                    } catch {
                        // ignore JSON parse error
                    }
                }
            }
        }
        return null;
    }

    override findContent(dom: Document) {
        // Chapters are formatted into columns where one column holds story paragraphs
        const columns = dom.querySelectorAll(
            "div.entry-content div.wp-block-columns > div.wp-block-column",
        );
        let bestColumn = null;
        let maxParagraphs = 0;
        for (const col of columns) {
            const count = col.querySelectorAll("p.wp-block-paragraph, p").length;
            if (count > maxParagraphs) {
                maxParagraphs = count;
                bestColumn = col;
            }
        }
        if (bestColumn && maxParagraphs >= 3) {
            return bestColumn;
        }

        return (
            dom.querySelector("div.entry-content div.wp-block-columns") ??
            dom.querySelector("div.entry-content") ??
            dom.querySelector("article")
        );
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector(
            "div.wp-block-columns.alignwide h1, div.wp-block-columns h1",
        );
        if (!title) {
            const h1s = dom.querySelectorAll("article h1, .entry-content h1, h1");
            for (const h1 of h1s) {
                if (!h1.closest(".wp-block-cover")) {
                    return h1;
                }
            }
        }
        return title;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(
            "div.entry-content h3.wp-block-heading, div.entry-content h3, div.entry-content h2",
        );
    }

    override extractAuthor(dom: Document) {
        const meta = dom.querySelector<HTMLMetaElement>('meta[name="author"]');
        if (meta && meta.content) {
            return meta.content.trim();
        }
        const authorNode = dom.querySelector(".author a, .byline a, span.author");
        return authorNode?.textContent?.trim() ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return (
            util.getFirstImgSrc(dom, "div.wp-block-cover") ??
            dom.querySelector("img.wp-block-cover__image-background")?.getAttribute("src") ??
            null
        );
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.code-block, #nav_inner_page_backwards, #nav_inner_page_forwards, " +
                "#message_content, .donate, .ko-fi-button, .kay-subscribe-row, div.wp-block-buttons",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }
}
