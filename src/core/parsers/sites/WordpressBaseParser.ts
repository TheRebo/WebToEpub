import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Basic functionality for parsing wordpress (I hope)
*/

parserFactory.register("bakapervert.wordpress.com", () => new WordpressBaseParser());
parserFactory.register("crimsonmagic.me", () => new WordpressBaseParser());
parserFactory.register("shalvationtranslations.wordpress.com", () => new WordpressBaseParser());
parserFactory.register("frostfire10.wordpress.com", () => new WordpressBaseParser());
parserFactory.register("isekaicyborg.wordpress.com", () => new WordpressBaseParser());
parserFactory.register("moonbunnycafe.com", () => new WordpressBaseParser());
//dead url
parserFactory.register("rainingtl.org", () => new WordpressBaseParser());
//dead url
parserFactory.register("raisingthedead.ninja", () => new WordpressBaseParser());
//dead url
parserFactory.register("skythewoodtl.com", () => new WordpressBaseParser());
//dead url
parserFactory.register("yoraikun.wordpress.com", () => new WordpressBaseParser());
parserFactory.register("wanderertl130.id", () => new Wanderertl130Parser());
parserFactory.register("sasakitomyiano.wordpress.com", () => new WordpressBaseParser());

parserFactory.registerRule(
    // return probability (0.0 to 1.0) web page is a Wordpress page
    function (_url: string, dom: Document) {
        return WordpressBaseParser.findContentElement(dom) != null &&
            WordpressBaseParser.findChapterTitleElement(dom) != null
            ? 0.5
            : 0;
    },
    () => new WordpressBaseParser(),
);

parserFactory.registerManualSelect("Wordpress", () => new WordpressBaseParser());

export class WordpressBaseParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const contentNode = this.findContent(dom);
        if (contentNode === null) {
            return [];
        }
        const content = contentNode.cloneNode(true) as Element;
        this.removeUnwantedElementsFromContentElement(content);
        return util.hyperlinksToChapterList(content);
    }

    static findContentElement(dom: Document) {
        return (
            dom.querySelector("div.entry-content") ||
            dom.querySelector("div.post-content") ||
            dom.querySelector("ul.wp-block-post-template") ||
            dom.querySelector(".wp-block-cover__inner-container")
        );
    }

    // find the node(s) holding the story content
    override findContent(dom: Document): Element | null {
        return WordpressBaseParser.findContentElement(dom);
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        // "next" and "previous" chapter links may be inside <strong> then <p> tag
        const toRemove = util.moveIfParent(link, "strong");
        return util.moveIfParent(toRemove, "p");
    }

    static findChapterTitleElement(dom: Document) {
        return (
            dom.querySelector(".entry-title") ||
            dom.querySelector(".page-title") ||
            dom.querySelector("header.post-title h1") ||
            dom.querySelector(".post-title") ||
            dom.querySelector("#chapter-heading") ||
            dom.querySelector(".wp-block-post-title")
        );
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return WordpressBaseParser.findChapterTitleElement(dom);
    }

    moveFootnotes(dom: Document, content: Element | null, footnotes: Element[]): void {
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
}

export class Wanderertl130Parser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        const footnotes = [...webPageDom.querySelectorAll("span.modern-footnotes-footnote__note")];
        this.moveFootnotes(webPageDom, content, footnotes);
    }
}
