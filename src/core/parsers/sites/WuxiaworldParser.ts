import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parses www.wuxiaworld.com
*/

interface WuxiaworldNovelItem {
    name?: string;
    slug?: string;
    chapterInfo?: unknown;
    isTeaser?: boolean;
    authorName?: {
        value?: string;
    };
}

interface ReactQueryEntry {
    queryKey?: unknown[];
    state?: {
        data?: {
            item?: WuxiaworldNovelItem;
        };
    };
}

interface ReactQueryState {
    queries?: ReactQueryEntry[];
}

interface DjacParams {
    series_name?: string;
}

interface JsonLdNode {
    "@type"?: string | string[];
    "@graph"?: unknown;
    isAccessibleForFree?: boolean | string;
    hasPart?: unknown;
}

interface ChapterStatusResult {
    ready: boolean;
    paragraphCount?: number;
    uidParagraphCount?: number;
    articleAccess?: boolean | null;
    reactIsTeaser?: boolean | null;
    spoilerTeaser?: boolean;
    teaserLink?: boolean;
    href?: string;
    title?: string;
    timedOut?: boolean;
    error?: string;
}

parserFactory.register("wuxiaworld.com", () => new WuxiaworldParser());

export class WuxiaworldParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        let chapters: Chapter[] = [];
        const chaptersElement = dom.querySelector("div.content div.panel-group");
        if (chaptersElement != null) {
            chapters = util.hyperlinksToChapterList(
                chaptersElement,
                WuxiaworldParser.isChapterHref,
                WuxiaworldParser.getChapterArc,
            );
            WuxiaworldParser.removeArcsWhenOnlyOne(chapters);
        }
        if (0 === chapters.length) {
            chapters = [...dom.querySelectorAll("li.chapter-item a")].map((link) =>
                util.hyperLinkToChapter(link),
            );
        }
        if (0 === chapters.length) {
            const novelUrlMatch = dom.baseURI.match(/wuxiaworld\.com\/novel\/([^/?#]+)/);
            if (novelUrlMatch) {
                const novelSlug = novelUrlMatch[1];
                const searchArea = dom.body;
                const links = [...searchArea.querySelectorAll("a")].filter((a) => {
                    const href = a.getAttribute("href");
                    const isChapter =
                        href &&
                        href.startsWith(`/novel/${novelSlug}/`) &&
                        href.length > `/novel/${novelSlug}/`.length;

                    if (isChapter && a.classList.contains("group")) {
                        const statusDiv = a.querySelector("div[role='status']");
                        if (statusDiv && statusDiv.innerHTML.trim() !== "") {
                            // If the status div has an SVG, check if it's a lock/wait icon.
                            // If it's just a bookmark icon, we shouldn't filter it out.
                            // Wuxiaworld wait icons usually have a clock, locked chapters have a lock.
                            if (
                                statusDiv.innerHTML.includes("svg") &&
                                !statusDiv.innerHTML.includes("bookmark")
                            ) {
                                return false; // Filter locked/wait chapters
                            }
                        }
                        return true;
                    }
                    return false;
                });

                const seen = new Set();
                chapters = links
                    .filter((a) => {
                        const href = a.href;
                        if (seen.has(href)) return false;
                        seen.add(href);
                        return true;
                    })
                    .map((a) => {
                        const titleSpan = a.querySelector(
                            ".font-set-sb16 span, .line-clamp-1 span",
                        );
                        return {
                            sourceUrl: a.href,
                            title: titleSpan ? titleSpan.textContent.trim() : a.textContent.trim(),
                        };
                    });

                chapters.reverse();
            }
        }
        return Promise.resolve(chapters);
    }

    static isChapterHref(link: Element) {
        const parent = link.parentElement;
        return (
            parent !== null &&
            parent.tagName.toLowerCase() === "li" &&
            parent.className === "chapter-item"
        );
    }

    static getChapterArc(link: Element) {
        const isPanel = function (element: Element) {
            return (
                element.tagName.toLowerCase() === "div" &&
                element.className === "panel panel-default"
            );
        };

        let parent: Element | null = link;
        do {
            parent = parent.parentElement;
            if (parent === null) {
                return null;
            }
        } while (!isPanel(parent));

        const arc = parent.querySelector("span.title a");
        return arc === null ? null : arc.textContent.trim();
    }

    override extractTitleImpl(dom: Document) {
        // Modern Wuxiaworld novel pages contain many h4 headings ("Details",
        // "Reviews", etc.).  The old selector `span[data-testid='title'], h4`
        // could grab the "Details" h4 and make every EPUB filename "Details".
        // Prefer the explicit series name first, then the main novel h1.
        const seriesName = WuxiaworldParser.getSeriesNameFromDjac(dom);
        if (seriesName) {
            return seriesName;
        }

        const novel = WuxiaworldParser.getNovelFromReactState(dom);
        if (novel && novel.name) {
            return novel.name.trim();
        }

        const h1 = [...dom.querySelectorAll("main h1, h1")].find((e) => {
            const text = e.textContent.trim();
            return text !== "" && text !== "Related Novels";
        });
        if (h1) {
            return h1.textContent.trim();
        }

        const chapterTitle = dom.querySelector("span[data-testid='title']");
        if (chapterTitle && chapterTitle.textContent.trim() !== "") {
            return chapterTitle.textContent.trim();
        }

        const badHeadings = new Set([
            "Details",
            "Reviews",
            "Translator's Notice",
            "Related Novels",
            "Chapters",
            "About",
        ]);
        const h4 = [...dom.querySelectorAll("h4")].find((e) => {
            const text = e.textContent.trim();
            return text !== "" && !badHeadings.has(text);
        });
        return h4 ? h4.textContent.trim() : super.extractTitleImpl(dom);
    }

    static removeArcsWhenOnlyOne(chapters: Chapter[]) {
        const arcCount = chapters.reduce((p, c) => p + (c.newArc != null ? 1 : 0), 0);
        if (arcCount < 2) {
            chapters.forEach((c) => {
                c.newArc = null;
            });
        }
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        const candidates = [...dom.querySelectorAll("div.fr-view:not(.panel-body)")];
        let content = WuxiaworldParser.elementWithMostParagraphs(candidates);
        if (!content) {
            // Tab-scraped pages use div.chapter-content > div.fr-view
            const chapterContent = dom.querySelector("div.chapter-content div.fr-view");
            if (chapterContent) {
                content = chapterContent;
            }
        }
        this.cleanContent(content);
        return content;
    }

    static elementWithMostParagraphs(elements: Element[]): Element | null {
        if (elements.length === 0) {
            return null;
        }
        return elements
            .map((e) => ({ e: e, numParagraphs: [...e.querySelectorAll("p")].length }))
            .reduce((a, c) => (a.numParagraphs < c.numParagraphs ? c : a)).e;
    }

    cleanContent(content: Element | null) {
        if (content == null) {
            return;
        }
        util.removeChildElementsMatchingSelector(
            content,
            "button, #spoiler_teaser, span[aria-hidden='true']",
        );
        const toDelete = [...content.querySelectorAll("a")].filter(
            (a) => a.textContent === "Teaser",
        );
        util.removeElements(toDelete);
    }

    override findChapterTitle(dom: Document) {
        const titleNode = dom.querySelector(
            "h4[data-testid='heading'] span[data-testid='title'], h4[data-testid='heading']",
        );
        if (titleNode && titleNode.textContent.trim() !== "") {
            return titleNode;
        }

        // Fallback to extracting from the page <title> tag (React SSR returns empty skeletons for headings)
        const docTitle = dom.querySelector("title");
        if (docTitle && docTitle.textContent.includes(" - ")) {
            const parts = docTitle.textContent.split(" - ");
            const chapterTitle = parts.slice(1).join(" - ").trim();
            if (chapterTitle) {
                const h1 = dom.createElement("h1");
                h1.textContent = chapterTitle;
                return h1;
            }
        }

        return dom.querySelector("div.caption h4");
    }

    override findCoverImageUrl(dom: Document) {
        const oldCover = util.getFirstImgSrc(dom, "div.novel-index");
        if (oldCover) {
            return oldCover;
        }
        const newCover = dom.querySelector<HTMLImageElement>("img[src*='/covers/']");
        return newCover ? newCover.src : super.findCoverImageUrl(dom);
    }

    override extractAuthor(dom: Document) {
        // Use a more specific selector to avoid scanning all divs on the page
        const labels = [...dom.querySelectorAll("div.flex-row > div, div.text-gray-t3 > div")];
        const authorLabel = labels.find((div) => div.textContent.trim() === "Author:");
        if (authorLabel && authorLabel.nextElementSibling) {
            return authorLabel.nextElementSibling.textContent.trim();
        }

        const stateNovel = WuxiaworldParser.getNovelFromReactState(dom);
        if (stateNovel && stateNovel.authorName && stateNovel.authorName.value) {
            return stateNovel.authorName.value.trim();
        }
        return super.extractAuthor(dom);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const nodes = [...dom.querySelectorAll("div.media-novel-index div.media-body")];
        const summary = [...dom.querySelectorAll("div.fr-view")];
        const secondSummary = summary[1];
        const firstSummary = summary[0];
        if (secondSummary !== undefined) {
            nodes.push(secondSummary);
        } else if (firstSummary !== undefined) {
            nodes.push(firstSummary);
        }
        return nodes;
    }

    // ── Helper methods for React state and JSON-LD parsing ──

    static parseAssignedJson(text: string, variableName: string): ReactQueryState | null {
        const varIndex = text.indexOf(variableName);
        if (varIndex < 0) {
            return null;
        }

        const start = text.indexOf("{", varIndex);
        if (start < 0) {
            return null;
        }

        let depth = 0;
        let inString = false;
        let escaped = false;
        for (let i = start; i < text.length; ++i) {
            const ch = text[i];
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (ch === "\\") {
                    escaped = true;
                } else if (ch === '"') {
                    inString = false;
                }
                continue;
            }

            if (ch === '"') {
                inString = true;
            } else if (ch === "{") {
                ++depth;
            } else if (ch === "}") {
                --depth;
                if (depth === 0) {
                    return JSON.parse(text.substring(start, i + 1)) as ReactQueryState;
                }
            }
        }

        return null;
    }

    static getReactQueryState(dom: Document): ReactQueryState | null {
        const scripts = [...dom.querySelectorAll("script")].filter(
            (s) => s.textContent && s.textContent.includes("__REACT_QUERY_STATE__"),
        );

        for (const script of scripts) {
            try {
                const state = WuxiaworldParser.parseAssignedJson(
                    script.textContent,
                    "__REACT_QUERY_STATE__",
                );
                if (state) {
                    return state;
                }
            } catch (e) {
                console.error(
                    "Wuxiaworld React state parse error: " +
                        (e instanceof Error ? e.message : String(e)),
                );
            }
        }
        return null;
    }

    static getSeriesNameFromDjac(dom: Document) {
        const nodes = [...dom.querySelectorAll("[data-djac-params]")];
        for (const node of nodes) {
            try {
                const attr = node.getAttribute("data-djac-params");
                if (!attr) {
                    continue;
                }
                const params = JSON.parse(attr) as DjacParams | null;
                if (params && params.series_name) {
                    return params.series_name.trim();
                }
            } catch (_e) {
                // Ignore malformed analytics payloads.
            }
        }
        return null;
    }

    static getNovelFromReactState(dom: Document): WuxiaworldNovelItem | null {
        const state = WuxiaworldParser.getReactQueryState(dom);
        for (const query of (state && state.queries) || []) {
            const data = query.state && query.state.data;
            const item = data && data.item;
            if (item && item.name && item.slug && item.chapterInfo) {
                return item;
            }
            if (item && item.name && item.chapterInfo) {
                return item;
            }
        }
        return null;
    }

    static getArticleAccessFromJsonLd(dom: Document) {
        const scripts = [...dom.querySelectorAll("script[type='application/ld+json']")];

        const asBool = function (value: unknown): boolean | null {
            if (value === true || value === "true") {
                return true;
            }
            if (value === false || value === "false") {
                return false;
            }
            return null;
        };

        const flatten = function (value: unknown): JsonLdNode[] {
            if (value == null) {
                return [];
            }
            if (Array.isArray(value)) {
                return value.flatMap(flatten);
            }
            if (typeof value === "object") {
                const node = value as JsonLdNode;
                let items: JsonLdNode[] = [node];
                if (node["@graph"] !== undefined) {
                    items = items.concat(flatten(node["@graph"]));
                }
                return items;
            }
            return [];
        };

        let sawTrue = false;
        let sawFalse = false;
        for (const script of scripts) {
            try {
                const items = flatten(JSON.parse(script.textContent.trim()));
                for (const item of items) {
                    const type = item["@type"];
                    const isArticle =
                        type === "Article" || (Array.isArray(type) && type.includes("Article"));
                    if (!isArticle) {
                        continue;
                    }

                    const itemFree = asBool(item.isAccessibleForFree);
                    let partFree: boolean | null = null;
                    const parts = flatten(item.hasPart);
                    for (const part of parts) {
                        const value = asBool(part.isAccessibleForFree);
                        if (value != null) {
                            partFree = value;
                            break;
                        }
                    }

                    if (itemFree === true || partFree === true) {
                        sawTrue = true;
                    }
                    if (itemFree === false || partFree === false) {
                        sawFalse = true;
                    }
                }
            } catch (_e) {
                // Ignore non-JSON or malformed JSON-LD blocks.
            }
        }
        if (sawTrue) {
            return true;
        }
        if (sawFalse) {
            return false;
        }
        return null;
    }

    static hasTeaserMarkers(dom: Document) {
        if (dom.querySelector("#spoiler_teaser")) {
            return true;
        }

        // The teaser view/link can appear as a text link or button.  Keep this
        // narrow so ordinary prose containing the word "teaser" does not count.
        const teaserLinks = [...dom.querySelectorAll("a, button")].some(
            (e) => e.textContent && e.textContent.trim() === "Teaser",
        );
        if (teaserLinks) {
            return true;
        }

        return WuxiaworldParser.getArticleAccessFromJsonLd(dom) === false;
    }

    // ── Tab-scraping helpers for unlocked chapter fetching ──

    /*
      Wait for the real/full Wuxiaworld chapter, not merely for any chapter
      paragraph.  The teaser and the real page can both contain
      div.chapter-content/div.fr-view/p, so the old selector-only wait can stop
      too early.  The full hydrated chapter is marked by Wuxiaworld's Article
      JSON-LD changing to isAccessibleForFree:true, while the teaser/locked
      version has isAccessibleForFree:false.  We require that full-page marker
      plus actual chapter paragraphs before closing the tab and scraping HTML.
    */
    static async waitForFullChapter(
        tabId: number,
        { minParagraphs = 1, timeout = 60000, pollInterval = 250 } = {},
    ): Promise<ChapterStatusResult> {
        try {
            const results = await chrome.scripting.executeScript({
                target: { tabId: tabId },
                func: (min: number, to: number, interval: number) => {
                    return new Promise<ChapterStatusResult>((resolve) => {
                        const asBool = (value: unknown): boolean | null => {
                            if (value === true || value === "true") return true;
                            if (value === false || value === "false") return false;
                            return null;
                        };

                        const flatten = (value: unknown): JsonLdNode[] => {
                            if (value == null) return [];
                            if (Array.isArray(value)) return value.flatMap(flatten);
                            if (typeof value === "object") {
                                const node = value as JsonLdNode;
                                let items: JsonLdNode[] = [node];
                                if (node["@graph"] !== undefined) {
                                    items = items.concat(flatten(node["@graph"]));
                                }
                                return items;
                            }
                            return [];
                        };

                        const getArticleAccessFromJsonLd = () => {
                            const scripts = [
                                ...document.querySelectorAll("script[type='application/ld+json']"),
                            ];
                            let sawTrue = false;
                            let sawFalse = false;
                            for (const script of scripts) {
                                try {
                                    const items = flatten(JSON.parse(script.textContent.trim()));
                                    for (const item of items) {
                                        const type = item["@type"];
                                        const isArticle =
                                            type === "Article" ||
                                            (Array.isArray(type) && type.includes("Article"));
                                        if (!isArticle) continue;

                                        const itemFree = asBool(item.isAccessibleForFree);
                                        let partFree: boolean | null = null;
                                        const parts = flatten(item.hasPart);
                                        for (const part of parts) {
                                            const value = asBool(part.isAccessibleForFree);
                                            if (value != null) {
                                                partFree = value;
                                                break;
                                            }
                                        }

                                        if (itemFree === true || partFree === true) sawTrue = true;
                                        if (itemFree === false || partFree === false)
                                            sawFalse = true;
                                    }
                                } catch (_e) {
                                    // Ignore malformed JSON-LD while React is updating.
                                }
                            }
                            if (sawTrue) return true;
                            if (sawFalse) return false;
                            return null;
                        };

                        const getReactIsTeaser = () => {
                            const state = (
                                window as Window & { __REACT_QUERY_STATE__?: ReactQueryState }
                            ).__REACT_QUERY_STATE__;
                            if (state && Array.isArray(state.queries)) {
                                for (const query of state.queries) {
                                    if (query.queryKey && query.queryKey[0] === "chapter") {
                                        const item =
                                            query.state &&
                                            query.state.data &&
                                            query.state.data.item;
                                        if (item && typeof item.isTeaser === "boolean") {
                                            return item.isTeaser;
                                        }
                                    }
                                }
                            }
                            return null;
                        };

                        const getStatus = (): ChapterStatusResult => {
                            const content = document.querySelector(
                                "div.chapter-content div.fr-view",
                            );
                            const paragraphCount = content
                                ? content.querySelectorAll("p").length
                                : 0;
                            const uidParagraphCount = content
                                ? content.querySelectorAll("p[data-uid]").length
                                : 0;
                            const articleAccess = getArticleAccessFromJsonLd();
                            const reactIsTeaser = getReactIsTeaser();
                            const spoilerTeaser = !!document.querySelector("#spoiler_teaser");
                            const teaserLink = [...document.querySelectorAll("a, button")].some(
                                (e) => e.textContent && e.textContent.trim() === "Teaser",
                            );

                            const hasEnoughText = !!content && paragraphCount >= min;
                            const fullAccessMarker = articleAccess === true;
                            const teaserMarker =
                                articleAccess === false ||
                                reactIsTeaser === true ||
                                spoilerTeaser ||
                                teaserLink;
                            const ready = hasEnoughText && fullAccessMarker && !teaserMarker;

                            return {
                                ready: ready,
                                paragraphCount: paragraphCount,
                                uidParagraphCount: uidParagraphCount,
                                articleAccess: articleAccess,
                                reactIsTeaser: reactIsTeaser,
                                spoilerTeaser: spoilerTeaser,
                                teaserLink: teaserLink,
                                href: location.href,
                                title: document.title,
                            };
                        };

                        let settled = false;
                        let observer: MutationObserver | null = null;
                        let pollTimer: ReturnType<typeof setInterval> | null = null;
                        let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

                        const finish = (status: ChapterStatusResult) => {
                            if (settled) return;
                            settled = true;
                            if (observer) observer.disconnect();
                            if (pollTimer) clearInterval(pollTimer);
                            if (timeoutTimer) clearTimeout(timeoutTimer);
                            resolve(status);
                        };

                        const check = () => {
                            const status = getStatus();
                            if (status.ready) {
                                finish(status);
                            }
                            return status;
                        };

                        let lastStatus: ChapterStatusResult = check();
                        if (settled) return;

                        observer = new MutationObserver(() => {
                            lastStatus = check();
                        });
                        observer.observe(document.documentElement, {
                            childList: true,
                            subtree: true,
                            characterData: true,
                        });

                        pollTimer = setInterval(() => {
                            lastStatus = check();
                        }, interval);

                        timeoutTimer = setTimeout(() => {
                            lastStatus = getStatus();
                            lastStatus.ready = false;
                            lastStatus.timedOut = true;
                            finish(lastStatus);
                        }, to);
                    });
                },
                args: [minParagraphs, timeout, pollInterval],
            });

            const firstResult = results?.[0]?.result as ChapterStatusResult | undefined;
            if (firstResult) {
                return firstResult;
            }
        } catch (e) {
            console.error(
                "waitForFullChapter failed: " + (e instanceof Error ? e.message : String(e)),
            );
        }

        return { ready: false, error: "waitForFullChapter failed" };
    }

    static waitForTabLoad(tabId: number, timeout = 20000): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            let done = false;
            let timer: ReturnType<typeof setTimeout> | null = null;

            const finish = (value: boolean) => {
                if (done) return;
                done = true;
                if (timer) clearTimeout(timer);
                chrome.tabs.onUpdated.removeListener(listener);
                resolve(value);
            };

            const listener = (updatedTabId: number, changeInfo: { status?: string }) => {
                if (updatedTabId === tabId && changeInfo.status === "complete") {
                    finish(true);
                }
            };

            chrome.tabs.onUpdated.addListener(listener);
            chrome.tabs.get(tabId, (tab) => {
                if (chrome.runtime.lastError || !tab) {
                    finish(false);
                } else if (tab.status === "complete") {
                    finish(true);
                }
            });

            timer = setTimeout(() => finish(false), timeout);
        });
    }

    override async fetchChapter(url: string) {
        // Fast background fetch first
        let dom = await super.fetchChapter(url);

        let needsTabScrape = dom == null;

        if (dom != null) {
            // 1. Check if the server explicitly marked it as a teaser in the React state
            const state = WuxiaworldParser.getReactQueryState(dom);
            for (const query of (state && state.queries) || []) {
                if (query.queryKey && query.queryKey[0] === "chapter") {
                    if (query.state && query.state.data && query.state.data.item) {
                        if (query.state.data.item.isTeaser) {
                            needsTabScrape = true;
                        }
                    }
                }
            }

            // 2. New Wuxiaworld pages expose teaser/full state in Article JSON-LD.
            //    Teaser/locked pages have isAccessibleForFree:false; the hydrated
            //    full chapter has isAccessibleForFree:true.  If the background fetch
            //    sees the teaser marker, force a real-tab scrape.
            if (!needsTabScrape && WuxiaworldParser.hasTeaserMarkers(dom)) {
                needsTabScrape = true;
            }

            // 3. Check if the content div is completely missing from the SSR HTML
            if (!needsTabScrape && !this.findContent(dom)) {
                needsTabScrape = true;
            }
        }

        if (needsTabScrape) {
            let tabId: number | null = null;
            try {
                tabId = await new Promise<number>((resolve, reject) => {
                    chrome.tabs.create({ url: url, active: false }, (tab) => {
                        if (tab?.id !== undefined) {
                            resolve(tab.id);
                        } else {
                            reject(new Error("Failed to create tab"));
                        }
                    });
                });

                await WuxiaworldParser.waitForTabLoad(tabId, 20000);

                // Do not stop at "some paragraph exists"; teasers can also have
                // chapter-content/fr-view paragraphs.  Wait for the full-only
                // Article JSON-LD marker (isAccessibleForFree:true) AND chapter
                // paragraphs before grabbing the tab HTML.
                const status = await WuxiaworldParser.waitForFullChapter(tabId, {
                    minParagraphs: 1,
                    timeout: 60000,
                    pollInterval: 250,
                });

                if (!status.ready) {
                    throw new Error(
                        "Timed out waiting for full chapter content; refusing to scrape teaser. Last status: " +
                            JSON.stringify(status),
                    );
                }

                // Extract the DOM from the tab only after the full chapter marker is present.
                const html = await new Promise<string>((resolve, reject) => {
                    if (tabId === null) {
                        reject(new Error("Missing tabId"));
                        return;
                    }
                    chrome.scripting.executeScript(
                        {
                            target: { tabId: tabId },
                            func: () => document.documentElement.outerHTML,
                        },
                        (results) => {
                            if (chrome.runtime.lastError) {
                                reject(new Error(chrome.runtime.lastError.message));
                            } else if (
                                results &&
                                results.length > 0 &&
                                results[0]?.result !== undefined
                            ) {
                                resolve(String(results[0].result));
                            } else {
                                reject(new Error("No HTML returned"));
                            }
                        },
                    );
                });

                if (html) {
                    const parser = new DOMParser();
                    dom = parser.parseFromString(html, "text/html");
                    util.setBaseTag(url, dom);
                }
            } catch (err) {
                console.error(
                    "Tab-scraping fallback failed for " +
                        url +
                        ": " +
                        (err instanceof Error ? err.message : String(err)),
                );
                // Do not silently return the teaser DOM as if it were the full chapter.
                throw err;
            } finally {
                if (tabId !== null) {
                    chrome.tabs.remove(tabId);
                }
            }
        }

        return dom;
    }
}
