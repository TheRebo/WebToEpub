import { Parser, type Chapter, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { VariableSizeImageCollector, type ImageCollector } from "../image-collector";
import { BakaTsukiParser } from "./BakaTsukiParser";
import type { EpubItem } from "../epub-items";

/*
  Parses www.ultimaguil.org
*/

//dead url/ parser
parserFactory.register(
    "ultimaguil.org",
    () => new UltimaguilParser(new VariableSizeImageCollector()),
);

export class UltimaguilParser extends Parser {
    constructor(imageCollector?: ImageCollector) {
        super(imageCollector);
    }

    override getChapterUrls(dom: Document) {
        return Promise.resolve(util.hyperlinksToChapterList(dom.documentElement));
    }

    override extractTitleImpl(_dom: Document) {
        return "Twintails";
    }

    override extractAuthor(_dom: Document) {
        return "Mizusawa Yume";
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        const div = dom.querySelector("div#inside");
        return div;
    }

    override populateUIImpl() {
        const el = document.getElementById("highestResolutionImagesRow");
        if (el) el.hidden = false;
    }

    override webPageToEpubItems(webPage: Chapter, epubItemIndex: number) {
        const content = this.convertRawDomToContent(webPage);
        let items: EpubItem[] = [];
        if (content != null) {
            items = this.splitContentIntoEpubItems(content, webPage.sourceUrl, epubItemIndex);
        }
        return items;
    }

    splitContentIntoEpubItems(content: Element, baseUri: string, epubItemIndex: number) {
        this.convertMidpartToHeaders(content);
        const items = BakaTsukiParser.splitContentOnHeadingTags(content);
        return BakaTsukiParser.itemsToEpubItems(items, epubItemIndex, baseUri);
    }

    convertMidpartToHeaders(content: Element) {
        const doc = content.ownerDocument;
        for (const midpart of content.querySelectorAll("div.part.midpart.gear")) {
            const parent = midpart.parentElement;
            const h3 = doc.createElement("h2");
            const link = midpart.querySelector("a");
            if (parent && link) {
                h3.appendChild(doc.createTextNode(link.getAttribute("title") ?? ""));
                parent.replaceWith(h3);
            }
        }
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        this.flattenContent(content);
        this.removeLinkFromHeaders(content);
    }

    /**
     *  "flatten" content.  Chapter parts may be <div> sections after the read_content span
     */
    flattenContent(content: Element) {
        const read_content = content.querySelector("span#read_content");
        if (read_content !== null) {
            const parent = read_content.parentElement;
            if (!parent) {
                return;
            }
            while (read_content.hasChildNodes()) {
                const node = read_content.childNodes[0];
                if (!node) {
                    break;
                }
                if (node instanceof Element && node.tagName.toLowerCase() === "div") {
                    const div = node;
                    while (div.hasChildNodes()) {
                        const child = div.childNodes[0];
                        if (!child) {
                            break;
                        }
                        parent.insertBefore(child, read_content);
                    }
                    div.remove();
                } else {
                    parent.insertBefore(node, read_content);
                }
            }
        }
    }

    removeLinkFromHeaders(content: Element) {
        const document = content.ownerDocument;
        for (const link of content.querySelectorAll("h2 a")) {
            link.replaceWith(document.createTextNode(link.textContent ?? ""));
        }
    }
}
