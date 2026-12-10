import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("shitouxs.com", () => new ShitouxsParser());

export class ShitouxsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("#listsss");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#TextContent");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#mlfy_main_text > h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".bookcover");
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".red");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".bookintromore")];
    }
}
