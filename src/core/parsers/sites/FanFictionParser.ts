import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parses files on www.fanfiction.net
*/

parserFactory.register("www.fanfiction.net", () => new FanFictionParser());

// fictionpress.com has same format as fanfiction.net
parserFactory.register("www.fictionpress.com", () => new FanFictionParser());

export class FanFictionParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 3050;
    }

    override async getChapterUrls(dom: Document) {
        const baseUrl = this.getBaseUrl(dom);
        const options = this.getOptions(dom);
        // no list of chapters found, assume it's a single chapter story
        return options.length === 0
            ? this.singleChapterStory(baseUrl, dom)
            : options.map((option) => this.optionToChapterInfo(baseUrl, option));
    }

    getOptions(dom: Document) {
        return [...dom.querySelectorAll<HTMLOptionElement>("select#chap_select option")];
    }

    optionToChapterInfo(baseUrl: string, optionElement: HTMLOptionElement) {
        // constructing the URL is a bit complicated as the value is only part of URL.
        const onchange = (optionElement.parentElement?.getAttribute("onchange") ?? "").split("'");
        const url = new URL(baseUrl);
        url.pathname =
            (onchange[1] ?? "") + (optionElement.getAttribute("value") ?? "") + (onchange[3] ?? "");
        return {
            sourceUrl: url.href,
            title: optionElement.innerText,
        };
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return dom.querySelector("div.storytext");
    }

    extractTextFromProfile(dom: Document, tag: string) {
        return (dom.querySelector("div#profile_top " + tag)?.textContent ?? "").trim();
    }

    override extractTitleImpl(dom: Document) {
        return this.extractTextFromProfile(dom, "b");
    }

    override extractAuthor(dom: Document) {
        return this.extractTextFromProfile(dom, "a");
    }

    override async fetchChapter(url: string) {
        const dom = await super.fetchChapter(url);
        if (dom) {
            this.addTitleToChapter(url, dom);
        }
        return dom;
    }

    override async fetchWebPageContent(webPage: Chapter): Promise<void> {
        try {
            return await super.fetchWebPageContent(webPage);
        } catch (ex) {
            //Determine if path contains extra parameters. Immediately fail if already shortened.
            //Shortened URI is not always ideal solution; apparently related to caching on server.
            const regex = /(https?:\/\/(?:www\.)?\w+\.\w+\/s\/\d+\/\d+\/)[a-z\-0-9]+/i;
            const shortUri = regex.exec(webPage.sourceUrl);
            if (shortUri?.[1]) {
                //Primary failure condition - catch where fanfiction controller fails to forward view
                console.warn(
                    `Failed to load URI [${webPage.sourceUrl}] - Attempting alternative. [${shortUri[1]}]`,
                );
                //Await throttle timer again for second page fetch.
                await this.rateLimitDelay();
                webPage.sourceUrl = shortUri[1];
                return await this.fetchWebPageContent(webPage);
            } else if (webPage.sourceUrl.endsWith("/")) {
                //Secondary failure condition - catch where fanfiction controller failed to load from cache
                const newUrl = webPage.sourceUrl.slice(0, -1);
                console.warn(
                    `Failed to load URI [${webPage.sourceUrl}] - Attempting alternative. [${newUrl}]`,
                );
                //Await throttle timer again for second page fetch.
                await this.rateLimitDelay();
                webPage.sourceUrl = newUrl;
                return await this.fetchWebPageContent(webPage);
            } else {
                throw ex;
            }
        }
    }

    addTitleToChapter(url: string, dom: Document) {
        const path = url.split("/");
        const chapterId = path[path.length - 2];
        for (const option of this.getOptions(dom)) {
            if (chapterId === option.getAttribute("value")) {
                const title = dom.createElement("H1");
                title.appendChild(dom.createTextNode(option.textContent ?? ""));
                const content = this.findContent(dom);
                if (content) {
                    content.insertBefore(title, content.firstChild);
                }
                break;
            }
        }
    }

    override populateInfoDiv(infoDiv: Element, dom: Document) {
        for (const n of this.getInformationEpubItemChildNodes(dom).filter((n) => n != null)) {
            const clone = util.sanitizeNode(n);
            if (clone instanceof Element) {
                this.cleanInformationNode(clone);
                // convert dates to avoid '19hours ago'
                for (const s of clone.querySelectorAll("span[data-xutime]")) {
                    const time = new Date(1000 * Number(s.getAttribute("data-xutime") ?? "0"));
                    s.textContent = time.toLocaleString();
                }
                // fix relative url links.
                for (const a of clone.querySelectorAll<HTMLAnchorElement>("a[href]")) {
                    a.href = new URL(a.getAttribute("href") ?? "", dom.baseURI).href;
                }
                // Fix for > from CSS
                for (const s of clone.querySelectorAll("span.icon-chevron-right")) {
                    s.textContent = " > ";
                }
                infoDiv.appendChild(clone);
            }
        }
        // this "page" doesn't go through image collector, so strip images
        util.removeChildElementsMatchingSelector(infoDiv, "img");
    }

    override findCoverImageUrl(dom: Document) {
        const big = dom.querySelector("div#img_large img");
        if (big !== null) {
            const img = big.getAttribute("data-original");
            if (!util.isNullOrEmpty(img)) {
                return "https://www.fanfiction.net" + img;
            }
        }
        return util.getFirstImgSrc(dom, "div#profile_top");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#pre_story_links, div#profile_top")];
    }

    override extractSubject(dom: Document) {
        const textNodes = [
            ...(dom.querySelector("#profile_top  span.xgray")?.childNodes ?? []),
        ].filter((a) => a.nodeName === "#text");
        const tagsRaw = textNodes[1]?.textContent ?? "";
        const regex = new RegExp(/( - Chapters: .*)|( - Words: .*)/);
        const tags = tagsRaw
            .replace(regex, "")
            .replaceAll(",", ";")
            .replaceAll(" - ", ", ")
            .split(",");
        return tags
            .map((e) => e.trim())
            .filter((a) => a !== "")
            .join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("#profile_top div.xcontrast_txt")?.textContent?.trim();
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "button, span[title]");
    }
}
