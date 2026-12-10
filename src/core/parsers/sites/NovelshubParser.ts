import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelshub.org", () => new NovelshubParser());
export class NovelshubParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.mt-4");
        const chapters = util.hyperlinksToChapterList(menu) || [];
        // Keep existing reversal behavior, then override titles with "Chapter X"
        const reversed = chapters.reverse();
        return reversed.map((ch, idx) => Object.assign({}, ch, { title: `Chapter ${idx + 1}` }));
    }
    override findContent(dom: Document) {
        return dom.querySelector("div.p-6");
    }
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.text-2xl");
    }
    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(
            "div.flex:nth-child(3) > div:nth-child(2) > p:nth-child(1)",
        );
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }
    override extractDescription(dom: Document) {
        const description = dom.querySelector("meta[name='description']")?.getAttribute("content");
        return description?.trim() ?? "";
    }
    override findChapterTitle(dom: Document) {
        return dom.querySelector("meta[property='og:title']")?.getAttribute("content");
    }
    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article section");
    }
}
