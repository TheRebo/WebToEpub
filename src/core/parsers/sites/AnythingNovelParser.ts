import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("anythingnovel.com", () => new AnythingNovelParser());

export class AnythingNovelParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll("div#content li a")]
            .reverse()
            .map((link) => util.hyperLinkToChapter(link));
        return Promise.resolve(links);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div#content h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);
        util.removeElements(element.querySelectorAll("div.ads, div#pagination, div.sharebar"));
        this.removeShareThisChapterLink(element);
    }

    removeShareThisChapterLink(element: Element) {
        const share = element.querySelector("a h2");
        if (share != null) {
            share.parentElement?.remove();
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#content div:not(.clearfix)")];
    }

    override cleanInformationNode(node: Element) {
        const strip = [...node.querySelectorAll("img")]
            .map((e) => e.parentElement)
            .filter((e): e is HTMLElement => e !== null);
        util.removeElements(strip);
    }
}
