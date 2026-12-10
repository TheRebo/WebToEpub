import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("wordexcerpt.com", () => new WordexcerptParser());

export class WordexcerptParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.listing-chapters_wrap");
        return Promise.resolve(util.hyperlinksToChapterList(menu).reverse());
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading-content div.text-left");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.post-title h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const ads = [...element.querySelectorAll("div.adsbyvli")]
            .map((e) => e.parentElement)
            .filter((p): p is HTMLElement => p !== null && p.tagName.toUpperCase() === "CENTER");
        util.removeElements(ads);
        for (const node of util.getElements(element, "B:IF")) {
            util.flattenNode(node);
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("ol.breadcrumb li.active")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary__content p")];
    }
}
