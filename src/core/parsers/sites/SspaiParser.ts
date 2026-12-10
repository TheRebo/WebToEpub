import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Very basic parser for sspai.com
*/

parserFactory.register("sspai.com", () => new SspaiParser());

export class SspaiParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("body");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.wangEditor-txt");
    }
}
