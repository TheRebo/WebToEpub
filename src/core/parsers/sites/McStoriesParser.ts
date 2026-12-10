import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  parses mcstories.com
  Notes:
  * For this to work, need to go to page with set of chapters.
*/

parserFactory.register("mcstories.com", () => new McStoriesParser());

export class McStoriesParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chaptersElement = dom.querySelector("table#index, div.chapter");
        return Promise.resolve(util.hyperlinksToChapterList(chaptersElement));
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector("article a[href*='/Authors/']");
        return author === null ? super.extractAuthor(dom) : author.textContent;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [util.dctermsToTable(dom)];
    }
}
