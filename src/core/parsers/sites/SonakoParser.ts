import { util } from "../util";
import { parserFactory } from "../registry";
import { BakaTsukiImageCollector, BakaTsukiParser } from "./BakaTsukiParser";
import type { EpubMetaInfo } from "../epub-items";

/*
  Parses files on sonako.org
*/

parserFactory.register("sonako.wikia.com", () => new SonakoParser());
parserFactory.register("sonako.fandom.com", () => new SonakoParser());

//-----------------------------------------------------------------------------
// class SonakoImageCollector  (derives from ImageCollector)
//-----------------------------------------------------------------------------

export class SonakoImageCollector extends BakaTsukiImageCollector {
    constructor() {
        super();
    }

    //  Assume all images can be found on a web page with URL
    //  http://sonako.wikia.com/wiki/File:{data-image-name}
    //  where {data-image-name} is data-image-name element of the img tag.
    //
    override extractWrappingUrl(element: Element): string {
        const tagName = element.tagName.toLowerCase();
        if (tagName === "a") {
            return (element as HTMLAnchorElement).href;
        }
        const link = element.querySelector("a");
        if (link !== null) {
            return link.href;
        }
        const img =
            tagName === "img" ? (element as HTMLImageElement) : element.querySelector("img");
        if (img === null) {
            return "";
        }
        const dataImageName = img.getAttribute("data-image-name");

        // ToDo, use utilresolveRelativeUrl() rather than string concatanation
        return dataImageName === null
            ? img.src
            : "http://sonako.wikia.com/wiki/File:" + dataImageName;
    }

    override isImageWrapperElement(element: Element) {
        return element.tagName === "FIGURE" || super.isImageWrapperElement(element);
    }
}

//-----------------------------------------------------------------------------
// class SonakoParser
//-----------------------------------------------------------------------------

export class SonakoParser extends BakaTsukiParser {
    constructor() {
        super(new SonakoImageCollector());
    }

    override extractTitleImpl(dom: Document) {
        return dom.title;
    }

    override extractLanguage(_dom: Document) {
        // ToDo find language
        return "vi-VN";
    }

    override extractSeriesInfo(_dom: Document, _metaInfo: EpubMetaInfo) {
        // This parser does not currently support this functionality
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return dom.querySelector("div.mw-content-ltr");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(
            element.querySelectorAll(
                "script, " +
                    "noscript, " +
                    // discard table of contents (will generate one from tags later)
                    "div#toc-wrapper, " +
                    "a.toc-link, " +
                    "a.wikia-photogallery-add, " +
                    "div.print-no",
            ),
        );
        util.removeElements(util.getElements(element, "div", (e) => e.id.startsWith("INCONTENT")));

        util.removeComments(element);
        // hyperlinks that allow editing text
        util.removeElements(element.querySelectorAll("table, span.editsection"));

        // fix source for delay loaded image tags
        util.fixDelayLoadedImages(element, "data-src");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
