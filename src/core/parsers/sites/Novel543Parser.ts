import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("novel543.com", () => new Novel543Parser());
parserFactory.register("twbook.cc", () => new Novel543Parser());

export class Novel543Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = new URL(dom.baseURI);
        const [bookId] = tocUrl.pathname.split("/").filter(Boolean);
        tocUrl.pathname = `/${bookId}/dir`;
        tocUrl.hash = "";
        tocUrl.search = "";
        const nextDom = (await HttpClient.wrapFetch(tocUrl.href)).responseXML;
        const menu = nextDom.querySelector("div.chaplist ul:nth-of-type(2)");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("div.chapter-content h1") ?? dom.querySelector("h1.title");
        if (title !== null && title.textContent !== null) {
            // strip the page part marker of split chapters, e.g. "第1章 xxx (1/2)"
            title.textContent = title.textContent.replace(/\s*\(\d+\/\d+\)\s*$/, "");
        }
        return title;
    }

    /**
     * Clean junk out of each fetched chapter page before content extraction and
     * image collection, so promo banners are not packed as images.
     * @param { Document } dom
     */
    override preprocessRawDom(dom: Document) {
        this.removeNovel543Junk(dom);
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        if (content === null) {
            return;
        }
        // split chapters show a title on every part page,
        // e.g. "第1章 xxx (1/2)", "第1章 xxx (2/2)": keep only the first one
        const headings = [...content.querySelectorAll("h1")];
        const isPagePartTitle = (heading: Element) =>
            /\(\d+\/\d+\)\s*$/.test(heading.textContent ?? "");
        util.removeElements(headings.slice(1).filter(isPagePartTitle));
        for (const heading of content.querySelectorAll("h1")) {
            heading.textContent = (heading.textContent ?? "").replace(/\s*\(\d+\/\d+\)\s*$/, "");
        }
        this.removeNovel543Junk(content);
    }

    /**
     * Remove ad slots, the "溫馨提示" site notice text, and the VIP membership
     * promo banner. Runs on the whole document pre-collection and again on the
     * extracted content when packing (idempotent).
     * @param { Element | Document } root
     */
    removeNovel543Junk(root: Element | Document) {
        util.removeElements(root.querySelectorAll("div.adBlock, div.gadBlock"));
        for (const tip of root.querySelectorAll("p span[style*='ff6666']")) {
            tip.closest("p")?.remove();
        }
        for (const img of root.querySelectorAll("img[src*='vip.png']")) {
            img.closest("div")?.remove();
        }
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("span.author");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        return dom.querySelector("p.meta a[href*='bookstack']")?.textContent?.trim();
    }

    override extractLanguage() {
        return "zh";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover");
    }

    override async fetchChapter(url: string) {
        return this.walkPagesOfChapter(url, (dom, baseUrl) =>
            this.moreChapterTextUrl(dom, baseUrl),
        );
    }

    /**
     * @param { Document } dom
     * @param { string } baseUrl
     * @private
     */
    moreChapterTextUrl(dom: Document, baseUrl?: string) {
        if (!baseUrl) {
            return null;
        }
        /**
         * Extract chapter base from original URL (e.g., "8096_1" from "8096_1.html" or "8096_1_2.html")
         *
         * @param { string  } url
         */
        const getChapterBase = (url: string) => {
            const match = url.match(/\/(\d+_\d+)(?:_\d+)?\.html/);
            return match ? match[1] : null;
        };

        const baseChapter = getChapterBase(baseUrl);
        if (!baseChapter) return null;

        // Find the last link in foot-nav (next chapter link)
        const nextLink = [...dom.querySelectorAll<HTMLAnchorElement>(".foot-nav a")].pop();
        if (!nextLink) return null;

        const nextUrl = nextLink.href;
        // Check if the next URL is a continuation of the same chapter
        // (e.g., 8096_1_2.html is a continuation of 8096_1.html)
        if (nextUrl.includes(`/${baseChapter}_`)) {
            return nextUrl;
        }
        return null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.intro")];
    }
}
