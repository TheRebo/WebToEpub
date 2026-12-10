import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("jade-rabbit.net", () => new JadeRabbitParser());

export class JadeRabbitParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.walkTocPages(
            dom,
            JadeRabbitParser.chaptersFromDom,
            JadeRabbitParser.nextTocPageUrl,
            chapterUrlsUI,
        );
    }

    static chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll("h2.entry-title a")].map((a) => util.hyperLinkToChapter(a));
    }

    static nextTocPageUrl(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("div.older a");
        return link === null ? null : link.href;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.post-entry");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.wp-block-ugb-container, " +
                "div.wp-block-uagb-buttons, div.notranslate, div.post-tags",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.post-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const summary = dom.querySelector("div.post-entry");
        return summary === null ? [] : [summary];
    }
}
