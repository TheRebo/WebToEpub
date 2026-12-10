import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("rtd.moe", () => new RtdMoeParser());

export class RtdMoeParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = this.findContent(dom);
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.wp-post-navigation, div.tags, table#amazon-polly-audio-table",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }
}
