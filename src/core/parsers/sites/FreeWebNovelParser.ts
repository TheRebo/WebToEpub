import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface FreeWebNovelTocResponse {
    code?: number;
    html?: string;
}

parserFactory.register("freewebnovel.com", () => new FreeWebNovelComParser());
parserFactory.register("bednovel.com", () => new FreeWebNovelParser());
parserFactory.register("innnovel.com", () => new FreeWebNovelParser());
parserFactory.register("libread.com", () => new FreeWebNovelParser());
parserFactory.register("novellive.com", () => new NovelliveParser());
parserFactory.register("novellive.app", () => new NovelliveParser());
parserFactory.register("novellive.net", () => new NovelliveParser());
parserFactory.register("readwn.org", () => new NovelliveParser());

export class FreeWebNovelParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1000;
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[] | null | undefined> {
        const menu = dom.querySelector("ul#idData");
        let chapters = util.hyperlinksToChapterList(menu);

        let totalPage = 1;
        const indexSelect = dom.querySelector("#indexselect");
        if (indexSelect) {
            totalPage = indexSelect.querySelectorAll("option").length;
        } else {
            const scripts = [...dom.querySelectorAll("script")];
            for (const script of scripts) {
                const match = /totalPage:\s*(\d+)/.exec(script.textContent);
                if (match?.[1]) {
                    totalPage = parseInt(match[1]);
                    break;
                }
            }
        }

        if (totalPage > 1) {
            chapterUrlsUI.showTocProgress(chapters);
            const baseUrl = dom.baseURI;
            const urlObj = new URL(baseUrl);
            urlObj.search = "";
            urlObj.hash = "";
            const baseNovelUrl = urlObj.toString();

            for (let page = 2; page <= totalPage; ++page) {
                await this.rateLimitDelay();
                const url = `${baseNovelUrl}?ajax=chapters&page=${page}`;
                try {
                    const response = await HttpClient.fetchJson<FreeWebNovelTocResponse>(url);
                    if (response?.json?.code === 200 && response.json.html) {
                        const parser = new DOMParser();
                        const tempDom = parser.parseFromString(response.json.html, "text/html");
                        util.setBaseTag(url, tempDom);
                        const partialChapters = util.hyperlinksToChapterList(tempDom.body);
                        if (partialChapters.length > 0) {
                            chapterUrlsUI.showTocProgress(partialChapters);
                            chapters = chapters.concat(partialChapters);
                        }
                    }
                } catch (e) {
                    console.error("Failed to fetch TOC page: " + page, e);
                }
            }
        }

        return chapters;
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h1.tit");
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const element = dom.querySelector("[title=Author]");
        return element?.parentElement?.querySelector("a")?.textContent?.trim() ?? "";
    }

    override extractSubject(dom: Document): string | null | undefined {
        const element = dom.querySelector("[title=Genre]");
        if (!element) {
            return "";
        }
        const tags = [...(element.parentElement?.querySelectorAll("a") ?? [])];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.pic");
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return dom.querySelector("span.chapter");
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("div#article") || dom.querySelector("div.txt");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.inner")];
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        // Remove ads injected by third-party ad networks (such as SSP ads and PubFuture networks)
        // whose div IDs start with 'bg-ssp-' or 'pf-'
        util.removeChildElementsMatchingSelector(content, "div[id^='bg-ssp-'], div[id^='pf-']");

        // Clean up any remaining ad divs or empty wrapper divs left behind after ads are deleted
        for (const div of content.querySelectorAll("div")) {
            if (div.id.startsWith("bg-ssp-") || div.id.startsWith("pf-")) {
                div.remove();
            }
            // Remove parent wrapper divs if they are now completely empty
            if (div.children.length === 0 && div.textContent.trim() === "") {
                div.remove();
            }
        }

        // Convert escaped/literal HTML tags (like &lt;strong&gt; or &lt;b&gt;) in text nodes to actual DOM elements
        let walker = content.ownerDocument.createTreeWalker(content, NodeFilter.SHOW_TEXT, null);
        const nodesToReplace: Text[] = [];
        let node: Node | null;
        while ((node = walker.nextNode())) {
            const val = node.nodeValue;
            if (node instanceof Text && val && /(<strong|<b|<i|<em|<span|<br)/i.test(val)) {
                nodesToReplace.push(node);
            }
        }
        for (const tNode of nodesToReplace) {
            const parent = tNode.parentNode;
            if (parent && tNode.nodeValue !== null) {
                const doc = util.sanitize(tNode.nodeValue);
                const body = doc.body;
                while (body.firstChild) {
                    parent.insertBefore(body.firstChild, tNode);
                }
                tNode.remove();
            }
        }

        // Clean embedded obfuscated/standard watermarks inside text nodes (e.g. freewebnovel.com, reewebnovel.com)
        // Re-walk to ensure we also clean watermarks in any newly parsed text nodes
        walker = content.ownerDocument.createTreeWalker(content, NodeFilter.SHOW_TEXT, null);
        while ((node = walker.nextNode())) {
            const val = node.nodeValue;
            if (val) {
                // Normalize using NFKD to convert mathematical/stylized characters to standard ASCII
                const normalized = val.normalize("NFKD");
                if (/reewebnovel/i.test(normalized)) {
                    node.nodeValue = normalized.replace(
                        /f?reewebnovel(?:\s*\.\s*com|\s+com)?/gi,
                        "",
                    );
                }
            }
        }

        super.removeUnwantedElementsFromContentElement(content);
    }
}

export class NovelliveParser extends FreeWebNovelParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            this.extractPartialChapterList,
            this.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    getUrlsOfTocPages(dom: Document) {
        // lastUrl should be example https://novellive.com/book/<some-novel-name>/<index>
        const lastUrl = [
            ...dom.querySelectorAll<HTMLAnchorElement>(".page a.index-container-btn"),
        ].pop()?.href;
        const urls: string[] = [];
        if (lastUrl) {
            const lastTocIndex = lastUrl.lastIndexOf("/");
            const lastIndexPageName = lastUrl.substring(lastTocIndex + 1);
            const lastIndex = parseInt(lastIndexPageName);
            const tocHasMultiplePages = !isNaN(lastIndex);
            if (tocHasMultiplePages) {
                const baseUrl = lastUrl.substring(0, lastTocIndex + 1);
                for (let i = 2; i <= lastIndex; ++i) {
                    urls.push(baseUrl + i);
                }
            }
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        return [...(dom.querySelector(".m-newest2")?.querySelectorAll("ul li a") ?? [])].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }
}

export class FreeWebNovelComParser extends FreeWebNovelParser {
    constructor() {
        super();
    }
    override removeUnwantedElementsFromContentElement(content: Element) {
        // Remove 'sub' elements inside paragraphs (which are sometimes used to hide watermarks or corrupt text)
        util.removeChildElementsMatchingSelector(content, "p sub");

        // Remove anti-scraping watermark paragraphs warning users to support the author on the original site
        for (const p of content.querySelectorAll("p")) {
            const text = p.textContent.toLowerCase();
            if (
                text.includes("this story originates from") ||
                text.includes("ensure the author gets the support")
            ) {
                p.remove();
            }
        }

        super.removeUnwantedElementsFromContentElement(content);
    }
}
