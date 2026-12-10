import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

//dead url/ parser
parserFactory.register("comrademao.com", () => new ComrademaoParser());
HttpClient.blockedSites.add("comrademao.com");

export class ComrademaoParser extends Parser {
    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override populateUIImpl() {
        const el = document.getElementById("removeOriginalRow");
        if (el) el.hidden = false;
    }

    override getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            ComrademaoParser.extractPartialChapterList,
            ComrademaoParser.getUrlsOfTocPages,
            chapterUrlsUI,
        ).then((urls) => urls.reverse());
    }

    static getUrlsOfTocPages(dom: Document) {
        const pagination = dom.querySelector("nav.pagination");
        const tocUrls = [];
        if (pagination != null) {
            const tocLinks = [
                ...dom.querySelectorAll<HTMLAnchorElement>("a.page-numbers:not(.next)"),
            ].map((a) => a.href);
            if (0 < tocLinks.length) {
                const maxPageUrl = tocLinks[tocLinks.length - 1];
                if (maxPageUrl) {
                    const index = maxPageUrl.lastIndexOf("/", maxPageUrl.length - 2);
                    const base = maxPageUrl.substring(0, index + 1);
                    const maxPage = parseInt(maxPageUrl.substring(index + 1));
                    if (1 < maxPage) {
                        for (let i = 2; i <= maxPage; ++i) {
                            tocUrls.push(`${base}${i}/`);
                        }
                    }
                }
            }
        }
        return tocUrls;
    }

    static extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("table.table");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".site-main article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "button, nav, div#comments");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#thumbnail");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#Description")];
    }
}
