import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  parses japtem.com
*/

parserFactory.register("japtem.com", () => new JaptemParser());

export class JaptemParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = this.findContent(dom);
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.post-content");
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        return util.moveIfParent(link, "h2");
    }
}
