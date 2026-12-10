import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("soafp.com", () => new SoafpParser());

export class SoafpParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".novel-chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    override extractAuthor() {
        //The site doesn't provide any author for books, so we're just using the TL
        return "Soafp";
    }

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll("#novel-genres-list a")];
        const tags = [...dom.querySelectorAll("#novel-tags-list a")];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".entry-synopsis")?.textContent?.trim() ?? "";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "button");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".post-thumbnail");
    }
}
