import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("snowycodex.com", () => new SnowyCodexParser());

export class SnowyCodexParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.entry-content h2");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.entry-content p")];
    }
}
