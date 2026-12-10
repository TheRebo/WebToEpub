import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("shmtranslations.com", () => new ShmtranslationsParser());

export class ShmtranslationsParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override findContent(dom: Document) {
        let content = super.findContent(dom);
        if (content !== null) {
            return content;
        }

        // site changed 2019-10-27.  Look for new content and clean
        content = dom.querySelector("article");
        if (content !== null) {
            ShmtranslationsParser.cleanLaterContent(content);
        }
        return content;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    static cleanLaterContent(content: Element) {
        const spanParents = [...content.querySelectorAll("span[style='color: #ffffff;']")]
            .map((s) => s.parentElement)
            .filter((p): p is HTMLElement => p !== null && p.tagName.toLowerCase() === "p");
        const junk: Element[] = [
            ...spanParents,
            ...content.querySelectorAll("footer, div.awac-wrapper"),
        ];
        util.removeElements(junk);
    }
}
