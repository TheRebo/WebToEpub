import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("mtlnovels.com", () => new MtlnovelsParser());
parserFactory.register("mtlnovel.com", () => new MtlnovelsParser());
parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith(".mtlnovels.com"),
    () => new MtlnovelsParser(),
);
parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith(".mtlnovel.com"),
    () => new MtlnovelsParser(),
);

export class MtlnovelsParser extends Parser {
    constructor() {
        super();
    }

    override populateUIImpl() {
        const el = document.getElementById("removeOriginalRow");
        if (el) el.hidden = false;
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("#panelchapterlist > a")?.href;
        if (!tocUrl) {
            return [];
        }

        const chapterDom = (await HttpClient.fetchHtml(tocUrl)).responseXML;

        return [...chapterDom.querySelectorAll<HTMLAnchorElement>(".ch-list > p > a")]
            .map((a) => ({
                title: (a.textContent ?? "").trim(),
                sourceUrl: a.href,
            }))
            .reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.single-page");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("#author");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        let original = "";
        if (this.userPreferences.removeOriginal.value) {
            original = ", p.cn";
        }
        util.removeChildElementsMatchingSelector(
            element,
            ".crumbs, .chapter-nav, .lang-btn, .sharer," +
                " amp-embed, .link-title, ol.link-box, a.view-more, button, span[hidden]" +
                original,
        );
        for (const e of [...element.querySelectorAll("div")]) {
            e.removeAttribute("[class]");
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#panelnovelinfo div.desc")];
    }
}
