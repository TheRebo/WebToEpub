import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { FootnoteExtractor } from "../runtime";

parserFactory.register("idleturtle-translations.com", () => new IdleturtletranslationsParser());

export class IdleturtletranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.pt-cv-wrapper");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div[itemprop='articleBody']");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("article h3");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("article h1");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        const footnotes = new FootnoteExtractor().scriptElementsToFootnotes(webPageDom);
        this.moveFootnotes(webPageDom, content, footnotes);
    }

    moveFootnotes(dom: Document, content: Element | null, footnotes: Element[]) {
        if (0 < footnotes.length && content !== null) {
            const list = dom.createElement("ol");
            for (const f of footnotes) {
                const item = dom.createElement("li");
                f.removeAttribute("style");
                item.appendChild(f);
                list.appendChild(item);
            }
            const header = dom.createElement("h2");
            header.appendChild(dom.createTextNode("Footnotes"));
            content.appendChild(header);
            content.appendChild(list);
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }
}
