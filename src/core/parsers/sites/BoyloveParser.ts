import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("boylove.cc", () => new BoyloveParser());

export class BoyloveParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("ul#playlist__item_title_1_url li:not(.chapterOff) a")].map(
            (a) => util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("section.reader-cartoon-chapter");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.stui-content div.title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.title");
    }

    override findCoverImageUrl(dom: Document) {
        const div = dom.querySelector("div.stui-content__thumb [style*=background-image]");
        return "https://boylove.cc" + util.extractUrlFromBackgroundImage(div);
    }

    override preprocessRawDom(webPageDom: Document) {
        if (webPageDom.body !== null) {
            util.resolveLazyLoadedImages(webPageDom.body, "article img.lazy", "data-original");
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p.desc")];
    }
}
