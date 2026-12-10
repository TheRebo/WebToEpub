import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("readhive.org", () => new ReadhiveParser());

export class ReadhiveParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tab = this.getTab(dom, "releases");
        if (tab == null) {
            return [];
        }
        return [...tab.querySelectorAll<HTMLAnchorElement>("a")]
            .map(ReadhiveParser.linkToChapter)
            .reverse();
    }

    static linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: (link.querySelector("span.ml-1")?.textContent ?? "").trim(),
        };
    }

    getTab(dom: Document, filter: string) {
        return [...dom.querySelectorAll("main div[x-show]")]
            .filter((d) => d.getAttribute("x-show")?.includes(filter))
            ?.pop();
    }

    override findContent(dom: Document) {
        return dom.querySelector("main div.justify-center:not([x-data])");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1 strong");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        for (const e of content.querySelectorAll("div")) {
            const toRemove: string[] = [];
            for (const attr of e.attributes) {
                if (attr.name.startsWith("@")) {
                    toRemove.push(attr.name);
                }
            }
            for (const attr of toRemove) {
                e.removeAttribute(attr);
            }
        }
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "div[x-data]");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const tab = this.getTab(dom, "about");
        return tab == null ? [] : [...tab.querySelectorAll("p")];
    }
}
