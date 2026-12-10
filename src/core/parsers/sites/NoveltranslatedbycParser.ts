import { util } from "../util";
import { parserFactory } from "../registry";
import { BlogspotParser } from "./BlogspotParser";

//dead url/ parser
parserFactory.register("noveltranslatedbyc.blogspot.com", () => new NoveltranslatedbycParser());

export class NoveltranslatedbycParser extends BlogspotParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("article button")].map(
            NoveltranslatedbycParser.buttonToChapter,
        );
    }

    static buttonToChapter(button: Element) {
        const onClick = button.getAttribute("onclick") ?? "";
        const start = onClick.indexOf("https");
        const end = onClick.lastIndexOf("'");
        return {
            title: button.textContent.trim(),
            sourceUrl: onClick.substring(start, end),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("article center");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "button");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }
}
