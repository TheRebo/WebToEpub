import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient, type FetchInit } from "../http-client";
import { parserFactory } from "../registry";

interface Ixdzs8ChapterEntry {
    ordernum: number | string;
    title: string;
}

interface Ixdzs8ChapterListResponse {
    data: Ixdzs8ChapterEntry[];
}

parserFactory.register("ixdzs.tw", () => new IxdzsParser());
parserFactory.register("ixdzs8.com", () => new Ixdzs8Parser());

export class IxdzsParser extends Parser {
    tocPathName: string = "";

    constructor() {
        super();
        this.tocPathName = "/novel/html/";
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const tocUrl = new URL(dom.baseURI);
        const bid = this.extractBid(tocUrl.pathname);
        tocUrl.pathname = this.tocPathName;
        const options = {
            method: "POST",
            credentials: "include" as const,
            body: this.makeFormData(bid),
        };
        return await this.fetchChapterUrls(tocUrl.href, options, dom.baseURI);
    }

    async fetchChapterUrls(url: string, options: FetchInit, _baseUri: string): Promise<Chapter[]> {
        const xhr = await HttpClient.wrapFetch(url, { fetchOptions: options });
        return util.hyperlinksToChapterList(xhr.responseXML.body);
    }

    makeFormData(bid: string) {
        const formData = new FormData();
        formData.append("bid", bid);
        return formData;
    }

    extractBid(path: string): string {
        return (
            path
                .split("/")
                .filter((s) => !util.isNullOrEmpty(s))
                .pop() ?? ""
        );
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("section");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel = dom.querySelector("a.bauthor");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage(): string | null | undefined {
        return "zh";
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h2");
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.n-img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const epubDescription = [...dom.querySelectorAll("p.pintro")];
        return epubDescription.map((e) =>
            e.textContent
                .replace(/(^\s*)|(\s*$)/gi, "")
                .replace(/[ ]{2,}/gi, "\n\n")
                .replace(/\u3000/g, ""),
        );
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "p.abg");
        super.removeUnwantedElementsFromContentElement(element);
    }
}

export class Ixdzs8Parser extends IxdzsParser {
    override tocPathName: string = "";

    constructor() {
        super();
        this.tocPathName = "/novel/clist/";
    }

    override async fetchChapterUrls(
        url: string,
        options: FetchInit,
        baseUri: string,
    ): Promise<Chapter[]> {
        if (!baseUri.endsWith("/")) {
            baseUri += "/";
        }
        const json = (await HttpClient.fetchJson<Ixdzs8ChapterListResponse>(url, options)).json;
        return json.data.map((d) => ({
            sourceUrl: `${baseUri}p${d.ordernum}.html`,
            title: d.title,
        }));
    }

    override async fetchChapter(url: string) {
        let dom = (await HttpClient.wrapFetch(url)).responseXML;
        let count = 0;
        while (!this.findContent(dom)) {
            const responseUrl = this.buildChallengeResponseUrl(dom, url);
            dom = (await HttpClient.wrapFetch(responseUrl)).responseXML;
            if (++count > 10) {
                break;
            }
        }
        return dom;
    }

    buildChallengeResponseUrl(dom: Document, url: string) {
        const script = dom.querySelector("script")?.textContent ?? "";
        const token = script.split('"')[1] ?? "";
        return url + "?challenge=" + encodeURIComponent(token);
    }
}
