import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { ErrorLog } from "../runtime";

parserFactory.register("wxscs.com", () => new WxscsParser());

export class WxscsParser extends Parser {
    indexDom: Document | null = null;
    indexUrl: string | null = null;

    constructor() {
        super();
        this.indexDom = null;
        this.indexUrl = null;
    }

    override async onLoadFirstPage(url: string, firstPageDom: Document) {
        // If we're on a chapter page, fetch and cache the index page
        if (!firstPageDom.querySelector("div#all-chapter")) {
            const bookId = this.extractBookId(firstPageDom);
            if (bookId) {
                this.indexUrl = `https://www.wxscs.com/book/${bookId}/`;
                this.indexDom = (await HttpClient.wrapFetch(this.indexUrl)).responseXML;
                // Update firstPageDom to be the index page
                firstPageDom = this.indexDom;
                url = this.indexUrl;
            }
        } else {
            // We're already on the index page
            this.indexDom = firstPageDom;
            this.indexUrl = url;
        }

        this.state.firstPageDom = firstPageDom;
        this.state.chapterListUrl = url;

        super.onLoadFirstPage(url, firstPageDom);
    }

    override async getChapterUrls(dom: Document) {
        // Extract urls from the chapter list div if it exists
        let chapterList = dom.querySelector("div#all-chapter");
        if (!chapterList && this.indexDom) {
            // We're on a chapter page and have cached index, use its chapter list
            chapterList = this.indexDom.querySelector("div#all-chapter");
        }

        if (chapterList) {
            return [...chapterList.querySelectorAll(".panel-body a")].map((a) =>
                util.hyperLinkToChapter(a),
            );
        }
        return [];
    }

    // Get the actual content by handling pagination
    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const extraPages = this.getExtraPageUrls(dom);
        return this.fetchAndAddExtraContent(dom, extraPages);
    }

    // Extract urls of additional pages from the pagination div
    getExtraPageUrls(dom: Document) {
        const urls = [];
        const pagination = dom.querySelector("div.page");
        if (pagination) {
            const pages = [...pagination.querySelectorAll<HTMLAnchorElement>("ul.pagination li a")]
                .map((a) => a.href)
                .filter((h) => h); // Filter out any null/empty urls
            urls.push(...pages);
        }
        return urls;
    }

    // Fetch additional pages and combine content
    async fetchAndAddExtraContent(dom: Document, extraPages: string[]) {
        const mainContent = this.findContent(dom);

        for (const pageUrl of extraPages) {
            try {
                const pageDom = (await HttpClient.wrapFetch(pageUrl)).responseXML;
                const pageContent = this.findContent(pageDom);
                if (pageContent && mainContent) {
                    // Append the content from additional pages
                    mainContent.appendChild(pageContent);
                }
            } catch (error) {
                ErrorLog.log(`Failed to fetch page ${pageUrl}: ${error}`);
            }
        }
        return dom;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#cont-body");
    }

    extractBookId(dom: Document) {
        // Try to get book ID from script tag
        const scripts = [...dom.querySelectorAll("script")]
            .map((s) => s.textContent)
            .filter((s) => s.includes("book.id="));

        if (scripts.length > 0) {
            const match = (scripts[0] ?? "").match(/book\.id="(\d+)"/);
            if (match) {
                return match[1];
            }
        }

        // Fallback: try to get from URL
        const url = new URL(dom.baseURI);
        const parts = url.pathname.split("/");
        if (parts.length >= 3 && parts[1] === "book") {
            return parts[2];
        }

        return null;
    }

    // Get chapter title from h1 element
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.cont-title");
    }

    // Get novel title
    override extractTitleImpl(dom: Document) {
        // Use index page title if available
        if (this.indexDom) {
            const indexTitle = this.indexDom.querySelector("h1.book-name");
            if (indexTitle) {
                return indexTitle;
            }
        }
        return dom.querySelector("h1.book-name");
    }

    override findCoverImageUrl(dom: Document) {
        // Use index page cover if available
        if (this.indexDom) {
            const coverImg = this.indexDom.querySelector<HTMLImageElement>(".book-img-middel");
            if (coverImg?.src) {
                return coverImg.src;
            }
        }
        const coverImg = dom.querySelector<HTMLImageElement>(".book-img-middel");
        if (coverImg?.src) {
            return coverImg.src;
        }
        return null;
    }

    getInformationEpubItemChildNodes() {
        if (this.indexDom) {
            // Get book description
            const description = this.indexDom.querySelector("div.book-detail");
            if (description) {
                const descriptionClone = description.cloneNode(true) as Element;
                // Cleanup description
                this.removeUnwantedElementsFromContentElement(descriptionClone);
                return [descriptionClone];
            }
        }
        return [];
    }

    // Get author (optional)
    override extractAuthor(dom: Document) {
        // Try book info div (for index page)
        const authorLink = dom.querySelector("div.book-info a[href*='author']");
        if (authorLink?.textContent) {
            return authorLink.textContent;
        }

        // Try meta tag
        const metaAuthor = dom.querySelector<HTMLMetaElement>(
            "meta[property='og:novel:author']",
        )?.content;
        if (metaAuthor) {
            return metaAuthor;
        }

        // Try book object in script (for chapter pages)
        const scripts = [...dom.querySelectorAll("script")]
            .map((s) => s.textContent)
            .filter((s) => s.includes("book.author="));

        if (scripts.length > 0) {
            const match = (scripts[0] ?? "").match(/book\.author="([^"]+)"/);
            if (match) {
                return match[1];
            }
        }

        return super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        // Remove any ads or unwanted elements here
        util.removeChildElementsMatchingSelector(element, "script");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
