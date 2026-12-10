import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("secondlifetranslations.com", () => new SecondlifetranslationsParser());

export class SecondlifetranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("button.accordion")?.nextElementSibling;
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("img.novelcover");
        return img === null ? null : img.src;
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (content) {
            util.removeChildElementsMatchingSelector(content, ".code-block");
            const footnotes = [...content.querySelectorAll("span.modern-footnotes-footnote__note")];
            this.moveFootnotes(webPageDom, content, footnotes);
        }
    }

    moveFootnotes(dom: Document, content: Element | null, footnotes: Element[]) {
        if (content && 0 < footnotes.length) {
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

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-entry-content")];
    }
}
