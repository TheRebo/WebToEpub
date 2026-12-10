import { Parser, type Chapter, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("arcanetranslations.com", () => new NoblemtlParser());
//dead url
parserFactory.register("bookalb.com", () => new NoblemtlParser());
parserFactory.register("ckandawrites.online", () => new KnoxtspaceParser());
parserFactory.register("daotranslate.com", () => new NoblemtlParser());
parserFactory.register("daotranslate.us", () => new NoblemtlParser());
//dead url
parserFactory.register("faloomtl.com", () => new NoblemtlParser());
//dead url
parserFactory.register("genesistls.com", () => new NoblemtlParser());
parserFactory.register("hoxionia.com", () => new NoblemtlParser());
parserFactory.register("jobnib.com", () => new NoblemtlParser());
parserFactory.register("moonlightnovel.com", () => new NoblemtlParser());
parserFactory.register("noblemtl.com", () => new NoblemtlParser());
parserFactory.register("novelcranel.org", () => new NoblemtlParser());
//dead url
parserFactory.register("novelsparadise.net", () => new NoblemtlParser());
//dead url
parserFactory.register("readfreebooksonline.org", () => new NoblemtlParser());
//dead url
parserFactory.register("tamagotl.com", () => new NoblemtlParser());
parserFactory.register("taonovel.com", () => new NoblemtlParser());
parserFactory.register("knoxt.space", () => new KnoxtspaceParser());
parserFactory.register("lazygirltranslations.com", () => new LazygirltranslationsParser());
//dead url
parserFactory.register("novelsknight.com", () => new NoblemtlParser());
parserFactory.register("novelsknight.punchmanga.online", () => new NovelsknightlParser());
parserFactory.register("cyborg-tl.com", () => new CyborgTlParser());

parserFactory.register("pandamtl.com", () => new NoblemtlParser());
parserFactory.register("universalnovel.com", () => new NoblemtlParser());
parserFactory.register("whitemoonlightnovels.com", () => new WhitemoonlightnovelsParser());

parserFactory.register("my-novel.online", () => new MyNovelOnlineParser());

parserFactory.registerRule(
    (_url: string, dom: Document) => (NoblemtlParser.isNoblemtlTheme(dom) ? 0.7 : 0),
    () => new NoblemtlParser(),
);

export class NoblemtlParser extends Parser {
    constructor() {
        super();
    }

    static isNoblemtlTheme(dom: Document) {
        return (
            dom.querySelector("div.eplister a") != null &&
            dom.querySelector(".thumbook, .sertothumb") != null
        );
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.eplister a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        const titleName = link.querySelector(".epl-title")?.textContent?.trim() ?? "";
        const title = NoblemtlParser.extractChapterNum(link).trim() + " " + titleName;
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    static extractChapterNum(link: Element) {
        const eplnum = link.querySelector(".epl-num");
        if (eplnum == null) {
            return "";
        }
        const chapnum = eplnum.querySelector(".chapter_num");
        return (chapnum == null ? eplnum.textContent : chapnum.textContent) ?? "";
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector(".entry-content");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h1.entry-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const toRemove = [...element.querySelectorAll("p")].filter((p) => p.style.opacity === "0");
        util.removeElements(toRemove);
        util.removeElements(this.findEmptySpanElements(element));
        util.removeChildElementsMatchingSelector(element, "span.modern-footnotes-footnote__note");
        util.removeChildElementsMatchingSelector(element, "span.footnote_tooltip");
        util.removeChildElementsMatchingSelector(element, "div#hpk");
        super.removeUnwantedElementsFromContentElement(element);
    }

    findEmptySpanElements(element: Element) {
        return [...element.querySelectorAll("span")].filter((s) => !s.firstChild);
    }

    override findChapterTitle(
        _dom: Document,
        webPage?: Chapter,
    ): Element | string | null | undefined {
        return webPage?.title;
    }

    static buildChapterTitle(dom: Document) {
        let title = "";
        const addText = (selector: string) => {
            const element = dom.querySelector(selector);
            if (element != null) {
                title += " " + element.textContent;
            }
        };
        addText("h1.entry-title");
        addText(".cat-series");
        return title;
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, ".thumbook, .sertothumb");
    }

    override preprocessRawDom(webPageDom: Document) {
        util.removeChildElementsMatchingSelector(
            webPageDom.documentElement,
            "div.saboxplugin-wrap, div.code-block",
        );
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const info = dom.querySelector("div.synp .entry-content, div.sersys.entry-content");
        return info == null ? [] : [info];
    }
}

export class KnoxtspaceParser extends NoblemtlParser {
    constructor() {
        super();
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return NoblemtlParser.buildChapterTitle(dom);
    }

    stripAdverts(node: ParentNode) {
        // On Knoxt chapters, first code-block contains chapter text and advert
        for (const block of node.querySelectorAll("div.code-block")) {
            util.removeChildElementsMatchingSelector(block, "center, div.ad-container");
            util.flattenNode(block);
        }
    }

    override preprocessRawDom(webPageDom: Document) {
        this.stripAdverts(webPageDom);
        super.preprocessRawDom(webPageDom);
    }

    override cleanInformationNode(node: Element) {
        this.stripAdverts(node);
    }
}

export class WhitemoonlightnovelsParser extends NoblemtlParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.eplister a")].map((link) =>
            this.linkToChapter(link),
        );
    }

    override findChapterTitle(dom: Document) {
        return NoblemtlParser.buildChapterTitle(dom);
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, ".code-block");
    }
}

export class LazygirltranslationsParser extends KnoxtspaceParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        if (dom.querySelector("div.eplister a")) {
            return super.getChapterUrls(dom);
        }
        const menu = dom.querySelector(".page");
        return util.hyperlinksToChapterList(menu);
    }
}

export class MyNovelOnlineParser extends NoblemtlParser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".epheader .entry-title");
    }

    override findContent(dom: Document) {
        const content = dom.querySelector(".epwrapper .epcontent");
        if (content != null) {
            //there are random links embeded everywhere i think it is to boost other sites on google as the other site is "relevant"
            for (const e of content.querySelectorAll<HTMLElement>("p.chapter a.num-link")) {
                const pnode = dom.createElement("span");
                pnode.textContent = e.innerText;
                e.replaceWith(pnode);
            }
        }
        return content;
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        util.removeElements(
            content.querySelectorAll("div.post-views, div.chapter-protected-message"),
        );
        super.removeUnwantedElementsFromContentElement(content);
    }
}

export class NovelsknightlParser extends NoblemtlParser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override findContent(dom: Document) {
        return dom.querySelector("[itemprop='text']");
    }
}

export class CyborgTlParser extends NoblemtlParser {
    constructor() {
        super();
    }

    override customRawDomToContentStep(chapter: WebPage) {
        const crypt = chapter.rawDom?.querySelector("#js-post-content");
        if (crypt) {
            crypt.textContent = crypt.getAttribute("data-obf");
        }
    }
}
