import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("mangallama.com", () => new MangalamaParser());

export class MangalamaParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chaptersElement = dom.querySelector("table.table-striped");
        return Promise.resolve(util.hyperlinksToChapterList(chaptersElement).reverse());
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapcontainer");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div#titlecontainer")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("img.img-thumbnail")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#description")];
    }
}
