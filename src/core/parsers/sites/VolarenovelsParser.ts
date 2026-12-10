import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("volarenovels.com", () => new VolarenovelsParser());

export class VolarenovelsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("ul.list-chapters a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.panel-body div.fr-view");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.title");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div#Details")?.textContent.trim() ?? "";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.panel-body h4");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#content-container");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#Details")];
    }
}
