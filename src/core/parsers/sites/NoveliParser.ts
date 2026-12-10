// Ai generated + Copilot
// Migrated from `plugin/js/parsers/NoveliParser.js` on the `legacy` branch.
// The parser's logic is unchanged; only the module wiring is new.

import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NoveliChapterEntry {
    id?: string | number | null;
    title?: unknown;
    chapter_number?: number | string | null;
}

interface NoveliChaptersResponse {
    success?: boolean;
    message?: string;
    chapters?: NoveliChapterEntry[];
}

parserFactory.register("noveli.to", () => new NoveliParser());

export class NoveliParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 5000;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const pageUrl = new URL(dom.baseURI);
        const novelSlug = pageUrl.pathname.match(/^\/novel\/([^/]+)/)?.[1];
        if (novelSlug == null) {
            throw new Error(`Could not determine the Noveli novel slug from ${pageUrl.href}`);
        }

        const chaptersUrl = new URL(
            `/api/novels/${encodeURIComponent(novelSlug)}/chapters`,
            pageUrl.origin,
        );
        const response = (await HttpClient.fetchJson<NoveliChaptersResponse>(chaptersUrl.href))
            .json;
        if (!response?.success || !Array.isArray(response.chapters)) {
            throw new Error(
                `Could not load the Noveli chapter list for ${novelSlug}: ` +
                    (response?.message || "Unexpected API response"),
            );
        }

        const chapters = response.chapters
            .map((chapter, index) => {
                if (chapter?.id == null) {
                    throw new Error(`Noveli returned a chapter without an ID at index ${index}`);
                }
                let title = typeof chapter.title === "string" ? chapter.title.trim() : "";
                if (!title) {
                    title = `Chapter ${chapter.chapter_number ?? index + 1}`;
                }
                return {
                    chapterNumber: Number(chapter.chapter_number),
                    sourceUrl: new URL(
                        `/novel/${encodeURIComponent(novelSlug)}/chapter/${encodeURIComponent(String(chapter.id))}`,
                        pageUrl.origin,
                    ).href,
                    title,
                };
            })
            .sort((left, right) => {
                if (!Number.isFinite(left.chapterNumber) || !Number.isFinite(right.chapterNumber)) {
                    return 0;
                }
                return left.chapterNumber - right.chapterNumber;
            })
            .map(({ sourceUrl, title }) => ({ sourceUrl, title }));

        chapterUrlsUI.showTocProgress(chapters);
        return chapters;
    }

    override async fetchChapter(url: string) {
        let tabId: number | undefined;
        try {
            tabId = await new Promise<number>((resolve, reject) => {
                chrome.tabs.create({ url: url, active: false }, (tab) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else if (tab?.id == null) {
                        reject(new Error(`Could not open the Noveli reading page ${url}`));
                    } else {
                        resolve(tab.id);
                    }
                });
            });

            await NoveliParser.waitForTabLoad(tabId);
            await util.sleep(5000);

            const html = await new Promise<string>((resolve, reject) => {
                chrome.scripting.executeScript(
                    {
                        target: { tabId: tabId as number },
                        func: () => document.documentElement.outerHTML,
                    },
                    (results) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else if (typeof results?.[0]?.result === "string" && results[0].result) {
                            resolve(results[0].result);
                        } else {
                            reject(
                                new Error(`No rendered HTML returned for Noveli chapter ${url}`),
                            );
                        }
                    },
                );
            });

            const dom = new DOMParser().parseFromString(html, "text/html");
            util.setBaseTag(url, dom);
            const content = this.findContent(dom);
            if (content == null || content.querySelectorAll("p, img, image, hr").length === 0) {
                throw new Error(`Noveli did not render readable chapter content at ${url}`);
            }
            return dom;
        } finally {
            if (tabId != null) {
                chrome.tabs.remove(tabId);
            }
        }
    }

    static waitForTabLoad(tabId: number, timeout = 30000): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            let done = false;
            const finish = (error?: Error) => {
                if (done) {
                    return;
                }
                done = true;
                clearTimeout(timer);
                chrome.tabs.onUpdated.removeListener(listener);
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            };
            const listener = (updatedTabId: number, changeInfo: { status?: string }) => {
                if (updatedTabId === tabId && changeInfo.status === "complete") {
                    finish();
                }
            };
            const timer = setTimeout(
                () => finish(new Error(`Timed out loading Noveli reading page in tab ${tabId}`)),
                timeout,
            );
            chrome.tabs.onUpdated.addListener(listener);
            chrome.tabs.get(tabId, (tab) => {
                if (chrome.runtime.lastError) {
                    finish(new Error(chrome.runtime.lastError.message));
                } else if (tab?.status === "complete") {
                    finish();
                }
            });
        });
    }

    override findContent(dom: Document) {
        return dom.querySelector("main .chapter-content, main #chapter-content, main");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);

        const findTextElement = (text: string) =>
            [...element.querySelectorAll("*")]
                .filter((candidate) => candidate.textContent.includes(text))
                .sort((left, right) => left.textContent.length - right.textContent.length)[0];
        const audioHeading = findTextElement("AI Audiobook Narration");
        const playAudioButton = findTextElement("Play Chapter Audio");
        if (audioHeading != null && playAudioButton != null) {
            let audioPanel: Element | null = audioHeading;
            while (audioPanel != null && !audioPanel.contains(playAudioButton)) {
                audioPanel = audioPanel.parentElement;
            }
            if (audioPanel != null && audioPanel !== element) {
                audioPanel.remove();
            } else {
                audioHeading.remove();
                playAudioButton.remove();
            }
        }

        util.removeChildElementsMatchingSelector(
            element,
            "button, [role='button'], [aria-label*='comment' i], [title*='comment' i]",
        );
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".text-2xl") ?? dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("p.text-sm > span:nth-child(1)");
        return authorLabel?.textContent.trim() || super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.space-y-2:nth-child(3) > div:nth-child(1)")];
        return tags
            .map((element) => element.textContent.trim())
            .filter(Boolean)
            .join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.leading-relaxed")?.textContent.trim() ?? "";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "img.w-full");
    }
}
