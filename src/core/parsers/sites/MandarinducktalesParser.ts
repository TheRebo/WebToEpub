import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("mandarinducktales.com", () => new MandarinducktalesParser());

export class MandarinducktalesParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".wp-container-10 p a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector(".wp-container-10");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".wp-container-10")];
    }
}
