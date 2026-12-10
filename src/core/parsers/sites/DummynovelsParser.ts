import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("dummynovels.com", () => new DummynovelsParser());

export class DummynovelsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.chapter-arc-accordion p a")].map(
            (link) => ({
                sourceUrl: link.href,
                title: link.querySelector<HTMLElement>("label")?.innerText.trim() ?? "",
            }),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector(".elementor-widget-theme-post-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".elementor-heading-title");
    }

    override findChapterTitle(dom: Document) {
        return [...dom.querySelectorAll(".chapter-heading")].pop();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.site-content");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-synopsis-content")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script, iframe, .code-block");
    }
}
