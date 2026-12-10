import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("27k.net", () => new _27kParser());

export class _27kParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("#chapterlist");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".txtnav");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#article_list_content h3");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("#article_list_content label a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".baocuo, .bottom-ad");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".imgbox");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#article_list_content ol")];
    }
}
