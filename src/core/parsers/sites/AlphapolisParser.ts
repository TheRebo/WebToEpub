import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("alphapolis.co.jp", () => new AlphapolisParser());
export class AlphapolisParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 15000;
    }
    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.episodes");
        return util.hyperlinksToChapterList(menu);
    }
    override findContent(dom: Document) {
        return dom.querySelector("div#novelBody");
    }
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.content-main .title");
    }
    override extractAuthor(dom: Document) {
        const authorLink = dom.querySelector("div.author a");
        return authorLink === null ? super.extractAuthor(dom) : authorLink.textContent;
    }
    override extractLanguage() {
        return "jp";
    }
    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.episode-title");
    }
    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.content-info .cover");
    }
    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.abstract")];
    }
}
