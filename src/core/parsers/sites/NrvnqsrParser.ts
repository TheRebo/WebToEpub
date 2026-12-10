import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("forums.nrvnqsr.com", () => new NrvnqsrParser());

export class NrvnqsrParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.postlist");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        const postId = util.getParamFromUrl(dom.baseURI, "p");
        const selector =
            postId === null ? "div.postbody div.content" : "div#post_message_" + postId;
        return dom.querySelector(selector);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("span.threadtitle");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.userinfo a.username");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }
}
