import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
  Parser for World Literature Publishing websites
*/

parserFactory.register("finestories.com", () => new WLPublishingParser());
parserFactory.register("scifistories.com", () => new WLPublishingParser());
parserFactory.register("storiesonline.net", () => new WLPublishingParser());

parserFactory.registerManualSelect("WLPublishing", () => new WLPublishingParser());

export class WLPublishingParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const index = dom.querySelector("div#index-list");
        if (index === null) {
            const baseUrl = this.getBaseUrl(dom);
            return this.singleChapterStory(baseUrl, dom);
        }
        for (const link of index.querySelectorAll("a")) {
            if (link.hasAttribute("title") && link.getAttribute("title") === "download") {
                link.remove();
            }
        }
        return util.hyperlinksToChapterList(index);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const title = dom.querySelector("title")?.textContent;
        if (title != null) {
            return title.substring(0, title.indexOf(":"));
        }
        return super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "div.date");
        util.removeChildElementsMatchingSelector(element, "span.conTag");
        util.removeChildElementsMatchingSelector(element, "span.curr");
        util.removeChildElementsMatchingSelector(element, "div.pager");
        util.removeChildElementsMatchingSelector(element, "div.end-note");
        util.removeChildElementsMatchingSelector(element, "div.vform");
        util.removeChildElementsMatchingSelector(element, "div.sale-link");
        util.removeChildElementsMatchingSelector(element, "div.reco");
        util.removeChildElementsMatchingSelector(element, ".end");
        util.removeChildElementsMatchingSelector(element, "h4.c");
        util.removeMicrosoftWordCrapElements(element);
        util.removeScriptableElements(element);
        util.removeComments(element);
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2");
    }

    override async fetchChapter(url: string) {
        let chapterDom = (await HttpClient.wrapFetch(url)).responseXML;
        const extraURLs = WLPublishingParser.findURLsOfChapterPages(chapterDom);
        for (const pageUrl of extraURLs) {
            const pageDom = (await HttpClient.wrapFetch(pageUrl)).responseXML;
            chapterDom = this.addPageToChapter(chapterDom, pageDom);
        }
        return chapterDom;
    }

    /*
      Chapters are composed of multiple pages.
      There are links to all of the pages in the chapter at the top and bottom of each page.
      Along with the link to each page of the chapter, there is a link to the next page, which is a duplicate.
      Single page chapters have no pager element.
    */
    static findURLsOfChapterPages(dom: Document) {
        const urls = [];
        const pager = dom.querySelector("div.pager");
        if (pager) {
            for (const link of pager.querySelectorAll("a")) {
                if (link.textContent !== "Next") {
                    urls.push(link.href);
                }
            }
        }
        return urls;
    }

    addPageToChapter(chapterDom: Document, pageDom: Document) {
        const chapterContent = this.findContent(chapterDom);
        const pageContent = this.findContent(pageDom);
        if (!chapterContent || !pageContent) {
            return chapterDom;
        }
        while (pageContent.childNodes.length > 0) {
            const child = pageContent.childNodes[0];
            if (!child) break;
            // The chapter title appears on each page in the chapter and we only want it from the first.
            if (child instanceof Element && (child.tagName === "H1" || child.tagName === "H2")) {
                child.remove();
            } else {
                chapterContent.appendChild(child);
            }
        }
        return chapterDom;
    }
}
