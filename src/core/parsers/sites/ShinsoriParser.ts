import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Template to use to create a new parser
*/

//dead url/ parser
parserFactory.register("shinsori.com", () => new ShinsoriParser());

export class ShinsoriParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            ShinsoriParser.extractPartialChapterList,
            ShinsoriParser.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        return [
            ...dom.querySelectorAll<HTMLLinkElement>("ul.lcp_paginator a:not(.lcp_nextlink)"),
        ].map((link) => link.href);
    }

    static extractPartialChapterList(dom: Document) {
        const lists = [...dom.querySelectorAll("ul.lcp_catlist")];
        return 0 === lists.length ? [] : util.hyperlinksToChapterList(lists[lists.length - 1]);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.section-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = util.getElement(dom, "strong", (e) => e.textContent === "Author:");
        return authorLabel === null
            ? super.extractAuthor(dom)
            : (authorLabel.nextSibling?.textContent ?? super.extractAuthor(dom));
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        util.removeElements(
            content.querySelectorAll("div.stream-item-below-post-content, div.post-bottom-meta"),
        );
        super.removeUnwantedElementsFromContentElement(content);
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("div.entry-header");
        if (title != null) {
            const junk = title.querySelector("h5");
            if (junk != null) {
                junk.remove();
            }
            return title;
        }
        return dom.querySelector("h1");
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        return util.moveIfParent(link, "p");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "li.post-item");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.block-custom-content, div.first-half-box")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "a");
    }
}
