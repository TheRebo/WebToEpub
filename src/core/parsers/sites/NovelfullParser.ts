import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("allnovel.org", () => new NovelfullParser());
parserFactory.register("allnovelbin.net", () => new NovelfullParser());
parserFactory.register("allnovelfull.app", () => new NovelfullParser());
parserFactory.register("allnovelfull.com", () => new NovelfullParser());
//dead url
parserFactory.registerDeadSite("allnovelfull.org", () => new NovelfullParser());
parserFactory.register("allnovelfull.net", () => new NovelfullParser());
parserFactory.register("allnovelnext.com", () => new NovelfullParser());
parserFactory.register("all-novelfull.net", () => new NovelfullParser());
parserFactory.register("boxnovelfull.com", () => new NovelfullParser());
//dead url
parserFactory.registerDeadSite("freenovelsread.com", () => new NovelfullParser());
parserFactory.register("freewn.com", () => new NovelfullParser());
parserFactory.register("novel-bin.com", () => new NovelHyphenBinParser());
parserFactory.register("novel-bin.net", () => new NovelHyphenBinParser());
parserFactory.register("novel-bin.org", () => new NovelHyphenBinParser());
parserFactory.register("novel-next.com", () => new NovelfullParser());
//dead url
parserFactory.registerDeadSite("novel35.com", () => new Novel35Parser());
parserFactory.register("novelactive.org", () => new NovelfullParser());
parserFactory.register("novelbin.com", () => new NovelbinParser());
parserFactory.register("novelbin.me", () => new NovelfullParser());
parserFactory.register("novelbin.net", () => new NovelfullParser());
parserFactory.register("novelbin.org", () => new NovelfullParser());
parserFactory.register("noveldrama.org", () => new NovelfullParser());
//dead url
parserFactory.registerDeadSite("novelebook.net", () => new NovelfullParser());
parserFactory.register("novelfull.com", () => new NovelfullParser());
parserFactory.register("novelfull.net", () => new NovelfullNetParser());
parserFactory.register("novelfullbook.com", () => new NovelfullParser());
parserFactory.register("novelfulll.com", () => new NovelfullParser());
//dead url
parserFactory.registerDeadSite("novelhulk.net", () => new NovelfullParser());
parserFactory.register("novellume.com", () => new NovelfullParser());
parserFactory.register("novelmax.net", () => new NovelfullParser());
parserFactory.register("novelnext.com", () => new NovelfullParser());
parserFactory.register("novelnext.dramanovels.io", () => new NovelfullParser());
parserFactory.register("novelnext.net", () => new NovelfullParser());
parserFactory.register("novelnextz.com", () => new NovelfullParser());
parserFactory.register("novelping.com", () => new NovelpingParser());
//dead url
parserFactory.registerDeadSite("noveltop1.org", () => new NovelfullParser());
parserFactory.register("noveltrust.net", () => new NovelfullParser());
parserFactory.register("novelusb.com", () => new NovelfullParser());
parserFactory.register("novelusb.net", () => new NovelfullParser());
parserFactory.register("novelxo.net", () => new NovelfullParser());
parserFactory.register("novlove.com", () => new NovelfullParser());
parserFactory.register("readnovelfull.me", () => new NovelfullParser());
//dead url
parserFactory.registerDeadSite("thenovelbin.org", () => new NovelfullParser());
parserFactory.register("topnovelfull.com", () => new NovelfullParser());
parserFactory.register("zinnovel.net", () => new NovelfullParser());

parserFactory.registerManualSelect("NovelNext", () => new NovelfullParser());

export class NovelfullParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1000;
    }

    // This site uses lots of hostname aliases in the chapter URLs
    // and changes them frequently.  Resulting in WtE not picking the
    // correct parser for the chapters
    // See: https://github.com/dteviot/WebToEpub/issues/1345
    override async addParsersToPages(pagesToFetch: Chapter[]) {
        for (const page of pagesToFetch) {
            page.parser = this;
        }
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[] | null | undefined> {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            this.extractPartialChapterList,
            this.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    getUrlsOfTocPages(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("li.last a");
        const urls = [];
        if (link != null) {
            let limit = link.getAttribute("data-page");
            // data-page / page_num are 0-indexed; page is 1-indexed (novelfull.com)
            let pageIsOneIndexed = false;
            if (limit == null) {
                const url = new URL(link.href);
                if (url.searchParams.has("page")) {
                    limit = url.searchParams.get("page");
                    pageIsOneIndexed = true;
                } else {
                    limit = url.searchParams.get("page_num") || null;
                }
            }
            const maxPage = pageIsOneIndexed ? parseInt(limit || "0") : parseInt(limit || "-1") + 1;
            // page 1 is already extracted from the initial TOC dom
            for (let i = 2; i <= maxPage; ++i) {
                urls.push(NovelfullParser.buildUrlForTocPage(link, i));
            }
        }
        return urls;
    }

    static buildUrlForTocPage(link: HTMLAnchorElement, i: number) {
        const hostname = link.hostname;
        if (hostname === "freenovelsread.com") {
            link.pathname = link.pathname.split("/")[1] + "/" + i;
        } else if (hostname === "novelfulll.com") {
            link.search = `?page_num=${i}`;
        } else {
            link.search = `?page=${i}&per-page=50`;
        }
        return link.href;
    }

    extractPartialChapterList(dom: Document) {
        if (!dom.querySelector("ul")) {
            const templateElement = dom.querySelector("template");
            return templateElement
                ? [...templateElement.content.querySelectorAll("li a")].map((link) =>
                      util.hyperLinkToChapter(link),
                  )
                : [];
        }
        return [...dom.querySelectorAll("ul.list-chapter a")].map((link) =>
            util.hyperLinkToChapter(link),
        );
    }

    // returns the element holding the story content in a chapter
    override findContent(dom: Document): Element | null {
        return dom.querySelector("#chr-content") || dom.querySelector("#chapter-content");
    }

    // title of the story  (not to be confused with title of each chapter)
    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h3.title");
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const items = [...dom.querySelectorAll("ul.info-meta li")]
            .filter((u) => u.querySelector("h3")?.textContent === "Author:")
            .map((u) => u.querySelector("a")?.textContent);
        return 0 < items.length ? items[0] : super.extractAuthor(dom);
    }

    override preprocessRawDom(dom: Document) {
        this.tagWatermark(dom);
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h2")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.book");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc-text, div.info")];
    }

    tagWatermark(dom: Document) {
        const watermark = this.findWatermark(dom);
        if (watermark) {
            const paragraphs = [...dom.querySelectorAll("p")].filter((p) =>
                p.textContent.includes(watermark),
            );
            for (const p of paragraphs) {
                p.textContent = p.textContent.replace(watermark, "");
                p.appendChild(this.makeSpanWithWatermark(dom, watermark));
            }
        }
    }

    findWatermark(dom: Document) {
        const searchToken = 'original11Content.replace("';
        const script = [...dom.querySelectorAll("script")]
            .filter((s) => s.innerHTML.includes(searchToken))
            .map((s) => s.innerHTML)[0];
        if (!script) {
            return null;
        }
        const line = script.substring(script.indexOf(searchToken) + searchToken.length);
        return line.substring(0, line.indexOf('"'));
    }

    makeSpanWithWatermark(dom: Document, watermark: string) {
        const span = dom.createElement("span");
        span.textContent = watermark;
        span.id = "span";
        span.hidden = true;
        return span;
    }
}

export class Novel35Parser extends NovelfullParser {
    constructor() {
        super();
    }

    override getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const paginateUrls = [
            ...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a:not([rel])"),
        ];
        const lastLink = paginateUrls.pop();
        if (lastLink) {
            const url = new URL(lastLink.href);
            const maxPage = parseInt(url.searchParams.get("page") ?? "");
            for (let i = 2; i <= maxPage; ++i) {
                url.searchParams.set("page", String(i));
                urls.push(url.href);
            }
        }
        return urls;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.chapter-title")?.textContent ?? null;
    }
}

export class NovelHyphenBinParser extends NovelfullParser {
    constructor() {
        super();
    }

    override extractSubject(dom: Document) {
        const genres = [...dom.querySelectorAll(".info > li:nth-child(2) a")];

        const tagHeader = dom.querySelector(".info > li:nth-child(3) h3");
        if (tagHeader?.textContent === "Tag:") {
            const tags = [...dom.querySelectorAll(".info > li:nth-child(3) a")];
            return [...genres, ...tags].map((e) => e.textContent).join(", ");
        }

        return genres.map((e) => e.textContent).join(", ");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const marks = [...element.querySelectorAll(".novel_online, .unlock-buttons")];
        for (const mark of marks) {
            mark.nextSibling?.nextSibling?.remove();
            mark.remove();
        }
        super.removeUnwantedElementsFromContentElement(element);
    }
}

export class NovelbinParser extends NovelfullParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const url = new URL(dom.baseURI);
        const parts = url.pathname.split("/").filter((a) => a !== "");
        const slug = parts[parts.length - 1] ?? "";
        const tocHtml = (
            await HttpClient.wrapFetch("https://novelbin.com/ajax/chapter-archive?novelId=" + slug)
        ).responseXML;
        const chapters = this.extractPartialChapterList(tocHtml);
        return chapters;
    }

    override extractSubject(dom: Document): string | null | undefined {
        const genres = [...dom.querySelectorAll(".info > li:nth-child(2) a")];
        const tags = [...dom.querySelectorAll(".tag-container a")];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override extractPublisher(): string | null | undefined {
        return "NovelBin";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".unlock-buttons");
        super.removeUnwantedElementsFromContentElement(element);
    }
}

// novelbin.com -> novelarrow.com -> novelping.com, which is back on Novelbin's layout
// See: https://github.com/dteviot/WebToEpub/issues/3012
export class NovelpingParser extends NovelbinParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = new URL("/ajax/chapter-archive", dom.baseURI);
        tocUrl.searchParams.set("novelId", NovelpingParser.novelSlug(dom.baseURI) ?? "");
        const tocHtml = (await HttpClient.wrapFetch(tocUrl.href)).responseXML;
        return this.extractPartialChapterList(tocHtml);
    }

    // link text also holds the comment count, so use the title attribute
    override extractPartialChapterList(dom: Document) {
        return [
            ...(dom
                .querySelector("template")
                ?.content.querySelectorAll<HTMLAnchorElement>("li a") ?? []),
        ].map((link) => ({
            sourceUrl: link.href,
            title: link.title,
            newArc: null,
        }));
    }

    // ToC is /novel/<slug> or /book/<slug>, chapters are /book/<slug>/<chapter>
    static novelSlug(url: string) {
        return new URL(url).pathname.split("/").filter((s) => s !== "")[1];
    }

    override extractPublisher() {
        return "NovelPing";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".js-ad-slot");
        super.removeUnwantedElementsFromContentElement(element);
    }
}

export class NovelfullNetParser extends NovelfullParser {
    override getInformationEpubItemChildNodes(dom: Document) {
        const nodes = [...dom.querySelectorAll(".m-book1 .txt, #novel-summary-inner")];
        return nodes.length > 0 ? nodes : super.getInformationEpubItemChildNodes(dom);
    }

    override getUrlsOfTocPages(dom: Document) {
        const tocPages = dom.querySelectorAll<HTMLOptionElement>("select#indexselect option");
        const urls = [];
        for (const tocPage of tocPages) {
            const path = tocPage.getAttribute("data-url");
            if (tocPage.selected || !path) {
                continue;
            }
            const url = new URL(path, dom.baseURI);
            if (url.origin === new URL(dom.baseURI).origin) {
                urls.push(url.href);
            }
        }

        return urls;
    }
    override extractPartialChapterList(dom: Document) {
        return [
            ...dom.querySelectorAll("#list-chapter ul.ul-list5 a.con, ul#idData.ul-list5 a.con"),
        ].map((link) => util.hyperLinkToChapter(link));
    }
    static override buildUrlForTocPage(link: HTMLAnchorElement, i: number) {
        link.search = `?page_num=${i}`;
        return link.href;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("a.truyen-title") || dom.querySelector("h1.tit");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("span.chapter-heading-text")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.pic");
    }

    override extractAuthor(dom: Document) {
        const items = [...dom.querySelectorAll("div.item")]
            .filter((u) => u.querySelector("span")?.getAttribute("title") === "Author")
            .map((u) => u.querySelector("a.a1")?.textContent.trim())
            .filter(Boolean);
        return 0 < items.length ? items[0] : super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        const info_div = dom.querySelector("div#novel-summary-inner.inner");
        if (!info_div) {
            return super.extractDescription(dom);
        }
        const text = [...info_div.querySelectorAll("p")]
            .map((paragraph) => paragraph.textContent.trim())
            .join("\n\n");

        return text;
    }

    // extractSubject -> for tags metadata
    override extractSubject(dom: Document) {
        const [genre_div] = [...dom.querySelectorAll("div.item")].filter(
            (u) => u.querySelector("span")?.getAttribute("title") === "Genre",
        );

        if (!genre_div) {
            return super.extractSubject(dom);
        }
        const tags = [...genre_div.querySelectorAll("div.right a")].map((u) => u.textContent);
        return tags.join(", ");
    }
}
