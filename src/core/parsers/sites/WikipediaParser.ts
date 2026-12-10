import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parses files on wikipedia.org
*/

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith(".wikipedia.org"),
    () => new WikipediaParser(),
);

parserFactory.registerManualSelect("Wikipedia", () => new WikipediaParser());

export class WikipediaParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        // special case, just return URL of current page
        const chapter = {
            sourceUrl: dom.baseURI,
            title: dom.title,
        };
        return Promise.resolve([chapter]);
    }

    // returns the element holding the story content in a chapter
    override findContent(dom: Document) {
        return dom.getElementById("bodyContent");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);
        this.removeEditElements(element);
        this.removeExternalLinkTables(element);
        this.removeExternalHyperlinks(element);
    }

    removeEditElements(element: Element) {
        util.removeElements(element.querySelectorAll("span.mw-editsection"));
    }

    removeExternalLinkTables(element: Element) {
        util.removeElements(element.querySelectorAll("div.navbox"));
    }

    removeExternalHyperlinks(element: Element) {
        for (const a of util.getElements(element, "a", (e) => !this.isLinkToKeep(e))) {
            this.replaceHyperlinkWithTextContent(a);
        }
    }

    isLinkToKeep(hyperlink: HTMLAnchorElement) {
        return (
            !util.isNullOrEmpty(hyperlink.hash) || hyperlink.querySelector("img, image") !== null
        );
    }

    replaceHyperlinkWithTextContent(hyperlink: HTMLAnchorElement) {
        const newText = hyperlink.textContent ?? "";
        if (util.isNullOrEmpty(newText)) {
            hyperlink.remove();
        } else {
            const textNode = hyperlink.ownerDocument.createTextNode(newText);
            hyperlink.replaceWith(textNode);
        }
    }
}
