import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("edanglarstranslations.com", () => new EdanglarstranslationsParser());

export class EdanglarstranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("article a")].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("article div[property='schema:text']");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("p")];
    }
}
