import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  parses nanodesu
*/

// nanodesu URLs have hostnames like '*thetranslation.wordpress.com'
parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith("thetranslation.wordpress.com"),
    () => new NanodesuParser(),
);

export class NanodesuParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul#nav");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.page-body");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.page-title");
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        return util.moveIfParent(link, "p");
    }
}
