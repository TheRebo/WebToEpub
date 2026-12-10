import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("isekaiscan.com", () => new IsekaiScanParser());

export class IsekaiScanParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.version-chap");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.reading-content");
        if (content !== null) {
            for (const i of content.querySelectorAll("img")) {
                const data_src = i.getAttribute("data-src");
                if (data_src !== null && !util.isNullOrEmpty(data_src)) {
                    i.src = data_src;
                }
            }
        }
        return content;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("divsummary__content")];
    }
}
