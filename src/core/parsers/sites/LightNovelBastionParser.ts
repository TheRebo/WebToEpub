import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("lightnovelbastion.com", () => new LightNovelBastionParser());

export class LightNovelBastionParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.listing-chapters_wrap");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reading-content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("ol.breadcrumb li.active")?.textContent ?? null;
    }

    override extractTitleImpl(dom: Document) {
        const element = dom.querySelector("div.post-title");
        if (element !== null) {
            util.removeChildElementsMatchingSelector(element, "span");
            return element.textContent;
        }
        return null;
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "div.lnbad-tag");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary__content p:not(.zeno_font_resizer)")];
    }
}
