import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("findnovel.net", () => new FindNovelParser());
parserFactory.register("novelpeak.org", () => new FindNovelParser());
parserFactory.register("lightnovelcave.com", () => new LightNovelWorldParser());
parserFactory.register("lightnovelworld.co", () => new LightNovelWorldParser());
parserFactory.register("lightnovelworld.com", () => new LightNovelWorldParser());
parserFactory.register("lightnovelpub.com", () => new LightNovelPubParser());
parserFactory.register("lightnovelpub.fan", () => new LightNovelWorldParser());
parserFactory.register("novelfire.docsachhay.net", () => new LightNovelWorldParser());
parserFactory.register("novelbob.org", () => new LightNovelWorldParser());
parserFactory.register("novelphoenix.com", () => new NovelPhoenixParser());
parserFactory.register("novelpub.com", () => new LightNovelWorldParser());
parserFactory.register("novelfire.net", () => new NovelfireParser());
parserFactory.register("boxnovel.art", () => new NovelfireParser());
parserFactory.register("webnovelpub.com", () => new LightNovelWorldParser());
parserFactory.register("webnovelpub.pro", () => new LightNovelWorldParser());
parserFactory.register("pandanovel.co", () => new LightNovelWorldParser());

export class LightNovelWorldParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[] | null | undefined> {
        if (!dom.baseURI.endsWith("/chapters")) {
            dom = (await HttpClient.wrapFetch(dom.baseURI + "/chapters")).responseXML;
        }
        let chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);

        for (const url of urlsOfTocPages) {
            await this.rateLimitDelay();
            const newDom = (await HttpClient.wrapFetch(url)).responseXML;
            const partialList = this.extractPartialChapterList(newDom);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    getVerificationToken(dom: Document) {
        const element = dom.querySelector("input[name='__RequestVerificationToken']");
        return element?.getAttribute("value") ?? null;
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("ul.chapter-list a")].map(
            this.linkToChapterIfo,
        );
    }

    linkToChapterIfo(link: HTMLAnchorElement) {
        const title = link.querySelector(".chapter-title")?.textContent.trim() ?? "";
        const isChapter = title.toLowerCase().includes("chapter");
        let chaperNo = link.querySelector(".chapter-no")?.textContent?.trim() ?? "";
        if (!isChapter && chaperNo !== "") {
            chaperNo += ": ";
        } else {
            chaperNo = "";
        }
        return {
            sourceUrl: link.href,
            title: chaperNo + title,
            newArc: null,
        };
    }

    getUrlsOfTocPages(dom: Document) {
        const urls: string[] = [];
        const paginateUrls = [...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a")].map(
            (a) => a.href,
        );
        const firstUrl = paginateUrls[0];
        if (firstUrl !== undefined) {
            const maxPage = this.maxPageId(paginateUrls);
            const url = new URL(firstUrl);
            for (let i = 2; i <= maxPage; ++i) {
                url.searchParams.set("page", String(i));
                urls.push(url.href);
            }
        }
        return urls;
    }

    // last URL isn't always last ToC page
    maxPageId(urls: string[]) {
        const pageNum = function (url: string) {
            const pageNo = new URL(url).searchParams.get("page");
            return parseInt(pageNo ?? "0");
        };
        return urls.reduce((p, c) => Math.max(p, pageNum(c)), 0);
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("div.chapter-content") || dom.querySelector("div#content");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("div.novel-info h1");
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel = dom.querySelector("span[itemprop='author']");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const toRemove = [...element.querySelectorAll("p")].filter(this.isWatermark);
        util.removeElements(toRemove);

        const nestedStrong = [...element.querySelectorAll("strong")]
            .map((e) => e.parentElement)
            .filter((p): p is HTMLElement => p !== null && p.tagName === "STRONG");
        util.removeElements(nestedStrong);

        const dlContainers = [...element.querySelectorAll("div > dl > dt")]
            .map((e) => e.parentElement?.parentElement)
            .filter((p): p is HTMLElement => p !== null && p !== undefined);
        util.removeElements(dlContainers);

        super.removeUnwantedElementsFromContentElement(element);
    }

    isWatermark(element: Element) {
        return !!element.className;
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return dom.querySelector("span.chapter-title");
    }

    override findCoverImageUrl(dom: Document): string | null {
        const metaImage = dom.querySelector<HTMLMetaElement>("meta[property*='og:image']")?.content;
        return metaImage || util.getFirstImgSrc(dom, "div.header-body");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-info, section#info")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "nav.links");
    }
}

export class LightNovelPubParser extends LightNovelWorldParser {
    constructor() {
        super();
        this.minimumThrottle = 1200;
    }
}

export class FindNovelParser extends LightNovelWorldParser {
    constructor() {
        super();
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeHTMLUnknownElement(element);
        super.removeUnwantedElementsFromContentElement(element);
    }
}

export class NovelfireParser extends FindNovelParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        if (!dom.baseURI.endsWith("/chapters")) {
            dom = (await HttpClient.wrapFetch(dom.baseURI + "/chapters")).responseXML;
        }

        const chapterListUrl = this.buildChapterListRequestUrl(dom);
        if (chapterListUrl == null) {
            return super.getChapterUrls(dom, chapterUrlsUI);
        }
        const json = (
            await HttpClient.fetchJson<{ data: { n_sort: number | string; title: string }[] }>(
                chapterListUrl,
            )
        ).json;

        const root = this.getChapterUrlRoot(dom);
        return json.data.map((d) => NovelfireParser.dataToChapter(d, root));
    }

    buildChapterListRequestUrl(dom: Document) {
        const prefix = "/listChapterDataAjax";
        const script = [...dom.querySelectorAll("script")]
            .filter((s) => s.textContent.includes(prefix))
            .map((s) => s.textContent)[0];
        if (script) {
            const startIndex = script.indexOf(prefix);
            const endIndex = script.indexOf('",', startIndex);
            const fragment = script.substring(startIndex, endIndex);

            const host = new URL(dom.baseURI).hostname;
            return (
                "https://" +
                host +
                fragment +
                "&draw=1&columns%5B0%5D%5Bdata%5D=title&columns%5B0%5D%5Bname%5D=&columns%5B0%5D%5Bsearchable%5D=true&columns%5B0%5D%5Borderable%5D=false&columns%5B0%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B0%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B1%5D%5Bdata%5D=created_at&columns%5B1%5D%5Bname%5D=&columns%5B1%5D%5Bsearchable%5D=true&columns%5B1%5D%5Borderable%5D=true&columns%5B1%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B1%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B2%5D%5Bdata%5D=n_sort&columns%5B2%5D%5Bname%5D=&columns%5B2%5D%5Bsearchable%5D=false&columns%5B2%5D%5Borderable%5D=true&columns%5B2%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B2%5D%5Bsearch%5D%5Bregex%5D=false&order%5B0%5D%5Bcolumn%5D=2&order%5B0%5D%5Bdir%5D=asc&start=0&length=-1&search%5Bvalue%5D=&search%5Bregex%5D=false"
            );
        }
        return null;
    }

    getChapterUrlRoot(dom: Document) {
        const root = dom.baseURI;
        return root.endsWith("/chapters") ? root.replace("/chapters", "") : root;
    }

    static dataToChapter(data: { n_sort: number | string; title: string }, root: string) {
        return {
            sourceUrl: root + "/chapter-" + data.n_sort,
            title: data.title,
        };
    }
}

export class NovelPhoenixParser extends LightNovelWorldParser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[] | null | undefined> {
        const url = new URL(dom.baseURI);
        const cleanPath = url.pathname.replace(/\/+$/, "");
        if (!cleanPath.endsWith("/chapters") || url.search !== "") {
            url.pathname = cleanPath.endsWith("/chapters") ? cleanPath : cleanPath + "/chapters";
            url.search = "";
            dom = (await HttpClient.wrapFetch(url.href)).responseXML;
        }
        return super.getChapterUrls(dom, chapterUrlsUI);
    }

    override getUrlsOfTocPages(dom: Document): string[] {
        const urls: string[] = [];
        const linkUrls = [
            ...dom.querySelectorAll<HTMLAnchorElement>("div.chapter-range-pager a[href]"),
        ].map((a) => a.href);
        const optionUrls = [
            ...dom.querySelectorAll<HTMLOptionElement>(
                "[aria-label='Chapter range'] > option, div.chapter-range-pager select > option",
            ),
        ]
            .map((o) => o.value)
            .filter((v) => v.includes("page="))
            .map((v) => new URL(v, dom.baseURI).href);

        const paginateUrls = linkUrls.length > 0 ? linkUrls : optionUrls;
        const firstUrl = paginateUrls[0];
        if (firstUrl !== undefined) {
            const maxPage = this.maxPageId(paginateUrls);
            const url = new URL(firstUrl);
            for (let i = 2; i <= maxPage; ++i) {
                url.searchParams.set("page", String(i));
                urls.push(url.href);
            }
        }
        return urls;
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h1.novel-title") ?? super.extractTitleImpl(dom);
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel =
            dom.querySelector("span[itemprop='author']") ??
            dom.querySelector("div.author a.property-item");
        return authorLabel?.textContent?.trim() ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document): string | null | undefined {
        const tags = [...dom.querySelectorAll("div.categories > ul > li > a.property-item")];
        return tags
            .map((e) => e.textContent?.trim() ?? "")
            .filter((t) => t !== "")
            .join(", ");
    }

    override removeUnwantedElementsFromContentElement(element: Element): void {
        util.removeChildElementsMatchingSelector(element, "div.nf-ads");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override getInformationEpubItemChildNodes(dom: Document) {
        const content = [...dom.querySelectorAll("div.summary div.content")];
        return content.length > 0 ? content : [...dom.querySelectorAll("div.summary")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "div.expand");
    }
}
