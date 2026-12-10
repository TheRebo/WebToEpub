import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.xklxsw.net", () => new XklxswParser());

export class XklxswParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("#allChapters2");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#nr");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".cover h2 a");
    }
    override findChapterTitle(dom: Document) {
        return dom.querySelector("#nr_title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".intro_info")];
    }
}
