import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).includes("69shu"),
    () => new ShuParser(),
);
parserFactory.register("69shuba.tw", () => new _69shuTwParser());
parserFactory.registerDeadSite("69yuedu.net", () => new _69yueduParser());

export class ShuParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1000;
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("a.more-btn")?.href;
        if (!tocUrl) {
            return [];
        }
        const toc = (await HttpClient.wrapFetch(tocUrl, this.makeOptions())).responseXML;
        const menu = toc.querySelector("#catalog ul");
        return util.hyperlinksToChapterList(menu).reverse();
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("div.txtnav");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("div.booknav2 h1")?.textContent;
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.bookbox");
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel = dom.querySelectorAll(".booknav2 a")[1];
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage(): string | null | undefined {
        return "zh";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".txtinfo, #txtright, .bottom-ad");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override extractSubject(dom: Document): string | null | undefined {
        const genres = [...dom.querySelectorAll(".booknav2 > p:nth-child(3) a")];

        const tagHeader = dom.querySelector(".tagtitle");
        if (tagHeader?.textContent === "标签") {
            const tags = [...dom.querySelectorAll("#tagul a")];
            return [...genres, ...tags].map((e) => e.textContent).join(", ");
        }

        return genres.map((e) => e.textContent).join(", ");
    }

    override extractDescription(dom: Document): string | null | undefined {
        // We only take the first p element that holds the description, the second one holds the story keywords.
        return dom.querySelector(".navtxt > p:nth-child(1)")?.textContent?.trim();
    }

    override async fetchChapter(url: string) {
        // site does not tell us gb18030 is used to encode text
        return (await HttpClient.wrapFetch(url, this.makeOptions())).responseXML;
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gb18030"),
        };
    }
}

export class _69yueduParser extends ShuParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>("a.btn")?.href;
        if (!tocUrl) {
            return [];
        }
        const toc = (await HttpClient.wrapFetch(tocUrl, this.makeOptions())).responseXML;
        const menu = toc.querySelector("#chapters ul");
        return util.hyperlinksToChapterList(menu);
    }

    override makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.content");
    }
}

export class _69shuTwParser extends ShuParser {
    override async getChapterUrls(dom: Document) {
        const base = "https://69shuba.tw";

        const tocUrl = dom.querySelector<HTMLAnchorElement>(
            ".book-op > tbody tr td:nth-child(2) a",
        )?.href;
        if (!tocUrl) {
            return [];
        }

        const tocDom = (await HttpClient.wrapFetch(tocUrl)).responseXML;

        const pageUrls = [
            ...tocDom.querySelectorAll<HTMLSelectElement>("#indexselect-top option"),
        ].map((o) => new URL(o.value, base).href);

        const chapters = [];

        for (const pageUrl of pageUrls) {
            const pageDom = (await HttpClient.wrapFetch(pageUrl)).responseXML;

            const nodes = [
                ...pageDom.querySelectorAll<HTMLElement>(
                    ".last9 li:not(.title) :is(a, span.protected-chapter-link)",
                ),
            ];

            const links = nodes.map((el) => {
                if (el.tagName === "A") return el;

                const a = pageDom.createElement("a");
                a.href = new URL(el.dataset.cidUrl ?? "", base).href;
                a.textContent = el.textContent.trim();
                return a;
            });

            chapters.push(...links.map((a) => util.hyperLinkToChapter(a)));
        }

        return chapters;
    }

    override async fetchChapter(url: string) {
        return (await HttpClient.wrapFetch(url)).responseXML;
    }

    override findContent(dom: Document) {
        return dom.querySelector("#nr1");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".info h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".info p:nth-child(2) a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".book-tags a")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".intro p")?.textContent?.trim();
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#nr_title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".bookinfo");
    }
}
