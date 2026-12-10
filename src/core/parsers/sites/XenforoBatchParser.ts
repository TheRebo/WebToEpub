import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { FetchCache } from "../runtime";

interface XenforoSubParser extends Parser {
    isLinkToChapter?: (link: Element) => boolean;
    getInformationEpubItemChildNodes?: (dom: Document) => Node[];
}

parserFactory.registerManualSelect("Xenforo Batch Post Parser", () => new XenforoBatchParser());

export class XenforoBatchParser extends Parser {
    cache: FetchCache;
    subParser: XenforoSubParser | null = null;

    constructor() {
        super();
        this.cache = new FetchCache();
        this.subParser = null;
    }

    getSubParser(dom: Document): XenforoSubParser | null {
        if (!this.subParser) {
            this.subParser = parserFactory.fetchByUrl(dom.baseURI) as XenforoSubParser | null;
            if (this.subParser !== null) {
                this.minimumThrottle = this.subParser.minimumThrottle;
            }
        }
        return this.subParser;
    }

    // returns promise with the URLs of the chapters to fetch
    // promise is used because may need to fetch the list of URLs from internet
    override async getChapterUrls(dom: Document) {
        let pagingUriComponent = "page-";
        let baseURI = dom.baseURI;
        let pageCount = 1;
        const lastPage = dom.querySelector<HTMLAnchorElement>("div.pageNav li:last-child a");
        if (lastPage !== null) {
            baseURI = lastPage.baseURI;
            const pageRegexResult = /\d+\/?$/.exec(lastPage.href);
            if (pageRegexResult) {
                pageCount = parseInt(pageRegexResult[0]);
            }
            pagingUriComponent =
                new RegExp(baseURI + "(.*?)\\d+/?$").exec(lastPage.href)?.[1] ?? pagingUriComponent;
        }
        return [...Array(pageCount).keys()].map((index) => ({
            sourceUrl: `${baseURI}${pagingUriComponent}${index}`,
            title: `Page ${index + 1}`,
        }));
    }

    override async fetchChapter(url: string) {
        const fetchedDom = await this.cache.fetch(url);
        const newDoc = Parser.makeEmptyDocForContent(url);
        [...fetchedDom.querySelectorAll("article.message")].forEach((parent) => {
            const author = (parent as HTMLElement).dataset["author"];
            const postIdElement = parent.querySelector(
                "header.message-attribution ul.message-attribution-opposite li:last-child a",
            );
            let title = "";

            const chapterBody = parent.querySelector("article.message-body");
            let titleElement = parent.querySelector("span.threadmarkLabel");
            if (titleElement) {
                title = titleElement.textContent.trim();
            } else {
                title = postIdElement?.textContent ?? "";
                const possibleTitle =
                    chapterBody?.querySelector("div.bbWrapper")?.firstChild?.textContent;
                if (possibleTitle && possibleTitle.length < 100) {
                    //prevent overly-long titles
                    title = `${title}: ${possibleTitle}`;
                }
            }
            title = `${title} — ${author ?? ""}`;
            titleElement = newDoc.dom.createElement("h1");
            titleElement.textContent = title;
            newDoc.content.appendChild(titleElement);
            if (chapterBody !== null) {
                util.resolveLazyLoadedImages(chapterBody, "img.lazyload");
                newDoc.content.appendChild(chapterBody);
            }
        });
        return newDoc.dom;
    }

    isLinkToChapter(link: Element) {
        return this.subParser?.isLinkToChapter?.(link) ?? false;
    }

    override findContent(dom: Document) {
        return this.getSubParser(dom)?.findContent(dom) ?? null;
    }

    override extractTitleImpl(dom: Document) {
        return this.getSubParser(dom)?.extractTitleImpl(dom) ?? null;
    }

    override extractAuthor(dom: Document) {
        return this.getSubParser(dom)?.extractAuthor(dom) ?? super.extractAuthor(dom);
    }

    //addTitleToChapter(newDoc, parent) {}

    getInformationEpubItemChildNodes(dom: Document): Node[] {
        return this.getSubParser(dom)?.getInformationEpubItemChildNodes?.(dom) ?? [];
    }
}
