import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("indomtl.com", () => new IndomtlParser());

export class IndomtlParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll("div#panelchapterlist div[role='list'] a")];
        return links.map(IndomtlParser.linkToChapter).reverse();
    }

    static linkToChapter(link: Element) {
        util.removeChildElementsMatchingSelector(link, "span.time");
        return util.hyperLinkToChapter(link);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "amp-ad, p.china, .pub-date, .chapter-nav, .snpconainer, .overlay",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.info")];
    }
}
