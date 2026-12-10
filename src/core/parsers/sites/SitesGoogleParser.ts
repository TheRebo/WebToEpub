import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("sites.google.com", () => new SitesGoogleParser());

export class SitesGoogleParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let menu = dom.querySelector("ul[role='navigation']");
        if (menu === null) {
            menu = this.findContent(dom);
        }
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div[role='main']");
    }
}
