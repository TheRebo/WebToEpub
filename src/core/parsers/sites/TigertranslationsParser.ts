import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("tigertranslations.org", () => new TigertranslationsParser());

export class TigertranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.the-content");
        if (menu === null) return [];
        this.cleanInitialDom(menu);
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.the-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "p.taxonomies, " + ".tiger-after-content, .jp-relatedposts",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override async fetchChapter(url: string) {
        const urls = new Set<string>();
        urls.add(url);
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const content = this.findContent(dom);
        if (content !== null) {
            this.cleanInitialDom(content);
            let nextUrl = this.findNextPageOfChapterUrl(content, urls, url);
            while (nextUrl != null) {
                const newDom = (await HttpClient.wrapFetch(nextUrl)).responseXML;
                const newContent = this.findContent(newDom);
                if (newContent !== null) {
                    this.cleanInitialDom(newContent);
                    nextUrl = this.findNextPageOfChapterUrl(newContent, urls, url);
                    util.moveChildElements(newContent, content);
                } else {
                    nextUrl = null;
                }
            }
        }
        return dom;
    }

    findNextPageOfChapterUrl(content: Element, urls: Set<string>, url: string) {
        const chapterName = util.extractFilenameFromUrl(url);
        const candidates = [...content.querySelectorAll("a")]
            .filter((a) => Boolean(a.href) && util.extractFilename(new URL(a.href)) === chapterName)
            .filter((a) => !urls.has(a.href));

        let nextPageUrl: string | null = null;
        const firstCandidate = candidates[0];
        if (firstCandidate) {
            nextPageUrl = firstCandidate.href;
            urls.add(nextPageUrl);
        }

        const toRemove = [...content.querySelectorAll("a")].filter(this.isTigerTranslationsHost);
        util.removeElements(toRemove);

        return nextPageUrl;
    }

    isTigerTranslationsHost(link: HTMLAnchorElement) {
        return new URL(link.href).host === "tigertranslations.org";
    }

    cleanInitialDom(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "p.taxonomies, " + ".tiger-after-content, .jp-relatedposts, .sharedaddy",
        );
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.the-content")];
    }

    override cleanInformationNode(node: Element) {
        this.cleanInitialDom(node);
        const toRemove = [...node.querySelectorAll("p")].filter(
            (p) => p.querySelector("a") !== null,
        );
        util.removeElements(toRemove);
    }
}
