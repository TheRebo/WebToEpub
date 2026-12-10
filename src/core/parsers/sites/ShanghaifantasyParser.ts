import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface ShanghaifantasyChapterItem {
    locked?: boolean;
    title: string;
    permalink: string;
}

parserFactory.register("shanghaifantasy.com", () => new ShanghaifantasyParser());

export class ShanghaifantasyParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const category = dom.querySelector("ul#chapterList")?.getAttribute("data-cat");
        let allChapters: Chapter[] = [];
        let page = 1;
        const hasMore = true;
        while (hasMore) {
            const tocUrl = `https://shanghaifantasy.com/wp-json/fiction/v1/chapters?category=${category}&order=asc&page=${page}&per_page=100`;
            try {
                const json = (await HttpClient.fetchJson<ShanghaifantasyChapterItem[]>(tocUrl))
                    .json;
                if (!json || json.length === 0) {
                    break;
                }
                const chapters = this.buildChapterUrls(json);
                allChapters = allChapters.concat(chapters);

                if (chapterUrlsUI) {
                    chapterUrlsUI.showTocProgress(chapters);
                }

                if (json.length < 100) {
                    break;
                }
                page++;
                await this.rateLimitDelay();
            } catch (err) {
                if (allChapters.length > 0) {
                    break;
                } else {
                    throw err;
                }
            }
        }
        return allChapters;
    }

    buildChapterUrls(json: ShanghaifantasyChapterItem[]) {
        return json
            .filter((a) => !a.locked)
            .map((a) => ({
                title: a.title,
                sourceUrl: a.permalink,
            }));
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.contenta");
        const childCount = content?.querySelectorAll("div, p").length ?? 0;
        return childCount <= 3 ? dom.querySelector("body > div.flex") : content;
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("p.font-secondary")?.textContent;
        return title || super.extractTitleImpl(dom);
    }

    override extractAuthor(dom: Document) {
        const pElements = [...dom.querySelectorAll("div.grid p")];
        const authorElement = pElements.find((p) => (p.textContent ?? "").includes("Author:"));
        if (authorElement) {
            return (authorElement.textContent ?? "").replace("Author:", "").trim();
        }
        return super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".patreon1, section, nav, button, template, #comments, footer, .hideme",
        );

        for (const e of [...element.querySelectorAll("div")]) {
            e.removeAttribute(":style");
            e.removeAttribute(":class");
            e.removeAttribute("@click.outside");
        }

        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("title")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("div.md\\:max-w-3xl > img");
        return img ? img.src : super.findCoverImageUrl(dom);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#editdescription")];
    }
}
