import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  parses krytykal.org
*/

parserFactory.register("krytykal.org", () => new KrytykalParser());

export class KrytykalParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.nav-menu");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#content article");
    }
}
