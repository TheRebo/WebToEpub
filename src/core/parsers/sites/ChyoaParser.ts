import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { EpubItem } from "../epub-items";

/*
  Parser for https://chyoa.com
  Full recursive branching-story support with nested TOC.

  Architecture note
  -----------------
  CHYOA is a "Choose Your Own Adventure" site – stories are *trees*, not lists.
*/

parserFactory.register("chyoa.com", () => new ChyoaParser());

interface ChyoaCsrfResponse {
    data: {
        csrf_token: string;
    };
}

interface ChyoaTocChapter {
    url: string;
    title: string;
    position: string;
    page: number;
}

interface ChyoaTocResponse {
    data: {
        nextOffset: number;
        hasMorePages: boolean;
        chapters: ChyoaTocChapter[];
    };
}

// ---------------------------------------------------------------------------
// ChyoaEpubItem
// A custom EpubItem that carries a tree-depth for the nested TOC.
// ---------------------------------------------------------------------------
export class ChyoaEpubItem extends EpubItem {
    tocDepth: number;

    /**
     * @param {string}  sourceUrl
     * @param {string}  title       Chapter title (shown in TOC)
     * @param {number}  index       Epub item index (determines filename)
     * @param {number}  tocDepth    Nesting level: 0 = root, 1 = first branch, …
     * @param {Node[]}  nodes       Array of DOM nodes to write into the XHTML file
     */
    constructor(chapter: Chapter, content: Element, index: number) {
        super(chapter.sourceUrl);
        super.setIndex(index);
        this.nodes = Array.from(content.childNodes);
        this.chapterTitle = chapter.title ?? null;
        this.tocDepth = typeof chapter.newArc === "number" ? chapter.newArc : 0;
    }

    // EpubItem.chapterInfo() is what EpubPacker iterates to build toc.ncx / nav.
    override *chapterInfo() {
        if (this.chapterTitle) {
            yield {
                depth: this.tocDepth,
                title: this.chapterTitle,
                src: this.getZipHref(),
            };
        }
    }
}

export class ChyoaParser extends Parser {
    constructor() {
        super();
    }

    override populateUIImpl() {
        const el = document.getElementById("removeChapterNumberRow");
        if (el) el.hidden = false;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tokenrsp = (
            await HttpClient.fetchJson<ChyoaCsrfResponse>("https://chyoa.com/csrf-token")
        ).json;
        const token = tokenrsp.data.csrf_token;
        const options = {
            headers: {
                Accept: "application/json, text/javascript, */*; q=0.01",
                "x-csrf-token": token,
                "x-requested-with": "XMLHttpRequest",
                "sec-fetch-site": "same-origin",
            },
        };
        const mapLink = [...dom.querySelectorAll("a")].find((a) =>
            a.href.includes("/map?chapter="),
        );
        if (!mapLink) {
            return [];
        }
        const basemapurl = new URL(mapLink.href);
        const basemaphref = basemapurl.origin + basemapurl.pathname;
        let resp = (
            await HttpClient.fetchJson<ChyoaTocResponse>(
                basemaphref + ".json?collapse_default=0&collapsed=&display_offset=0&expanded=",
                options,
            )
        ).json;
        let ChapterArray = this.reponseToToc(resp);
        chapterUrlsUI.showTocProgress(ChapterArray);
        let nextOffset = resp.data.nextOffset;
        while (resp.data.hasMorePages === true) {
            await this.rateLimitDelay();
            resp = (
                await HttpClient.fetchJson<ChyoaTocResponse>(
                    basemaphref +
                        ".json?collapse_default=0&collapsed=&display_offset=" +
                        nextOffset +
                        "&expanded=",
                    options,
                )
            ).json;
            const partialList = this.reponseToToc(resp);
            chapterUrlsUI.showTocProgress(partialList);
            ChapterArray = ChapterArray.concat(partialList);
            nextOffset = resp.data.nextOffset;
        }
        return ChapterArray;
    }

    reponseToToc(resp: ChyoaTocResponse) {
        return resp.data.chapters.map((a) => ({
            sourceUrl: a.url,
            title: this.userPreferences.removeChapterNumbers.value
                ? a.title
                : a.position + " " + a.title,
            newArc: a.page | 0,
        }));
    }

    override webPageToEpubItems(webPage: Chapter, epubItemIndex: number) {
        const content = this.convertRawDomToContent(webPage);
        const items = [];
        if (content != null) {
            items.push(new ChyoaEpubItem(webPage, content, epubItemIndex));
        }
        return items;
    }

    override async fetchChapter(url: string) {
        const dom = await super.fetchChapter(url);
        return dom ? this.buildChapter(dom, url) : null;
    }

    buildChapter(dom: Document, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = dom.querySelector(".chapter>header>h1")?.textContent ?? "";
        newDoc.content.appendChild(title);
        const maincontent =
            dom.querySelector("div.chapter-content") ||
            dom.querySelector("div.layout-content-wrapper");
        const question = dom.querySelector("section.question");
        if (question) {
            util.removeChildElementsMatchingSelector(
                question,
                "div.rd-story-navigation, li.dropdown",
            );
        }
        if (maincontent) {
            util.moveChildElements(maincontent, newDoc.content);
        }
        if (question) {
            util.moveChildElements(question, newDoc.content);
        }
        return newDoc.dom;
    }

    override extractTitleImpl(dom: Document) {
        // Story root has <header class="story-header"><h1>…</h1>
        const h1 = dom.querySelector("header.story-header h1");
        if (h1) return h1.textContent.trim();
        return Parser.extractTitleDefault(dom);
    }

    override extractAuthor(dom: Document) {
        // Author link is inside <p class="meta"><a …>AuthorName</a>
        const a = dom.querySelector("p.meta a");
        if (a) return a.textContent.trim();
        return "<unknown>";
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("div.cover img");
        return img ? img.src : null;
    }

    // =========================================================================
    // Cleanup
    // =========================================================================
    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "footer, div.chyoa-adzone, div.ratings, div.links, nav, script, noscript, input, button",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    /**
     * For CHYOA we must NOT strip the choice links that appear in content –
     * they ARE the story navigation. Override to do nothing.
     */
    override removeNextAndPreviousChapterHyperlinks() {
        // intentionally empty
    }
}
