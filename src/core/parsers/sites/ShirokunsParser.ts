import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("shirokuns.com", () => new ShirokunsParser());

export class ShirokunsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.blog-post li a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.main h1");
    }

    override preprocessRawDom(chapterDom: Document) {
        if (chapterDom.body) {
            util.removeChildElementsMatchingSelector(
                chapterDom.body,
                "p.author, div.col-md-12 img",
            );
        }
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("article p img");
        return img === null ? null : img.src;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#editdescription")];
    }
}
