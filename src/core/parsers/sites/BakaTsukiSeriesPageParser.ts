import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { BakaTsukiImageCollector, BakaTsukiParser } from "./BakaTsukiParser";

/*
  Parses "Series Page" web page on www.baka-tsuki.org
  (i.e. Has volumes in a series and links to chapters)
*/

parserFactory.registerManualSelect("Baka-Tsuki Series Page", () => new BakaTsukiSeriesPageParser());

export class BakaTsukiSeriesPageParser extends Parser {
    constructor() {
        super(new BakaTsukiImageCollector());
    }

    static register() {
        parserFactory.reregister("baka-tsuki.org", function (url?: unknown) {
            if (typeof url === "string" && BakaTsukiSeriesPageParser.isFullTextPage(url)) {
                return new BakaTsukiParser(new BakaTsukiImageCollector());
            } else {
                return new BakaTsukiSeriesPageParser();
            }
        });
    }

    static registerBakaParsers(includeSeriesPage: boolean) {
        if (includeSeriesPage) {
            BakaTsukiSeriesPageParser.register();
        } else {
            BakaTsukiParser.register();
        }
    }

    static isFullTextPage(url: string) {
        const param = util.getParamFromUrl(url, "title");
        return param?.includes(":") ?? false;
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div#content");
        return Promise.resolve(
            util.hyperlinksToChapterList(menu, BakaTsukiSeriesPageParser.possibleChapterLink),
        );
    }

    static possibleChapterLink(link: Element) {
        const href = (link as HTMLAnchorElement).href ?? "";
        return !href.includes("#") && !href.includes("redlink=1");
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#mw-content-text");
    }

    override populateUIImpl() {
        {
            const el = document.getElementById("highestResolutionImagesRow");
            if (el) el.hidden = false;
        }
        const el = document.getElementById("unSuperScriptAlternateTranslations");
        if (el) el.hidden = false;
        {
            const el = document.getElementById("translatorRow");
            if (el) el.hidden = false;
        }
        {
            const el = document.getElementById("fileAuthorAsRow");
            if (el) el.hidden = false;
        }
    }

    // title of the story  (not to be confused with title of each chapter)
    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#firstHeading");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        BakaTsukiParser.stripGalleryBox(content);
        if (this.userPreferences.unSuperScriptAlternateTranslations.value) {
            BakaTsukiParser.unSuperScriptAlternateTranslations(content);
        }
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(element.querySelectorAll("div#toc, div#printfooter"));

        // remove "Jump Up" text that appears beside the up arrow from translator notes
        util.removeElements(element.querySelectorAll("span.cite-accessibility-label"));

        BakaTsukiParser.removeUnwantedTable(element);

        // hyperlinks that allow editing text
        util.removeElements(element.querySelectorAll("span.mw-editsection"));
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#firstHeading");
    }
}
