import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { BakaTsukiParser } from "./BakaTsukiParser";
import type { ImageCollector } from "../image-collector";
import type { EpubItem } from "../epub-items";

/*
  Parses unlimitednovelfailures.mangamatters.com
*/

//dead url/ parser
parserFactory.register(
    "unlimitednovelfailures.mangamatters.com",
    () => new UnlimitedNovelFailuresParser(),
);

export class UnlimitedNovelFailuresParser extends Parser {
    constructor(imageCollector?: ImageCollector) {
        super(imageCollector);
    }

    override getChapterUrls(dom: Document) {
        return Promise.resolve(util.hyperlinksToChapterList(dom.documentElement));
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return WordpressBaseParser.findContentElement(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override webPageToEpubItems(webPage: Chapter, epubItemIndex: number) {
        const content = this.convertRawDomToContent(webPage);
        let items: EpubItem[] = [];
        if (content != null) {
            items = this.splitContentIntoEpubItems(content, webPage.sourceUrl, epubItemIndex);
        }
        BakaTsukiParser.fixupInternalHyperLinks(items);
        return items;
    }

    splitContentIntoEpubItems(content: Element, baseUri: string, epubItemIndex: number) {
        this.convertAnchorsToHeaders(content);
        const items = BakaTsukiParser.splitContentOnHeadingTags(content);
        return BakaTsukiParser.itemsToEpubItems(items, epubItemIndex, baseUri);
    }

    convertAnchorsToHeaders(content: Element) {
        const document = content.ownerDocument;
        for (const link of content.querySelectorAll("a[id]")) {
            const h2 = document.createElement("h2");
            h2.id = link.id;
            h2.appendChild(document.createTextNode(link.textContent ?? ""));
            const parent = link.parentElement;
            if (parent && parent.tagName.toLowerCase() === "p") {
                parent.after(h2);
                link.remove();
            } else {
                link.replaceWith(h2);
            }
        }
    }
}
