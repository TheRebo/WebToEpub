import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("nineheavens.org", () => new NineHeavensParser());

export class NineHeavensParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ol.chapter-group__list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article.chapter__article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.story__identity-title");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("section.story__summary")?.textContent?.trim();
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.chapter__actions, a.chapter__story-link, em.chapter__author, footer.chapter__footer",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "figure.story__thumbnail");
    }

    override async fetchChapter(url: string) {
        return (await HttpClient.wrapFetch(url)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("section.story__summary")];
    }
}
