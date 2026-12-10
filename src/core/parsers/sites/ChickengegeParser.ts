import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("chickengege.org", () => new ChickengegeParser());

export class ChickengegeParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul#novelList, ul#extraList, table#novelList");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("article div.entry-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".m-a-box, .m-a-box-container");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.entry-title");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        const footnotes = this.extractFootnotes(webPageDom);
        this.moveFootnotes(webPageDom, content, footnotes);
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

    extractFootnotes(dom: Document) {
        return [...dom.querySelectorAll("script")]
            .filter((s) => (s.textContent ?? "").includes("{ toolTips("))
            .map((s) => this.scriptToSpan(s, dom));
    }

    scriptToSpan(script: HTMLScriptElement, dom: Document) {
        const span = dom.createElement("span");
        span.textContent = this.extractFootnoteText(script);
        return span;
    }

    extractFootnoteText(script: HTMLScriptElement) {
        const content = (script.textContent ?? "").replace('jQuery("document")', "");
        const start = content.indexOf('"') + 1;
        const end = content.lastIndexOf("\",'");
        return content.substring(start, end);
    }
}
