import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
   parser for *.wixsite.com
   This site unusual as it does not put the content directly in the HTML for each "chapter/page".
   Instead the javascript in the chapter/page makes an AJAX/REST call to get the content.
   So, this parser needs to obtain the URL for the AJAX/REST calls for the content and use them.
*/

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith(".wixsite.com"),
    () => new WixParser(),
);

interface WixPage {
    pageUriSEO: string;
    pageJsonFileName: string;
}

interface WixPublicModel {
    externalBaseUrl: string;
    pageList: {
        topology: Array<{
            baseUrl: string;
            parts: string;
        }>;
        pages: WixPage[];
    };
}

interface WixChapterJson {
    structure: {
        components: Array<{
            styleId: string;
            dataQuery: string;
        }>;
    };
    data: {
        document_data: Record<string, { text: string }>;
    };
}

export class WixParser extends Parser {
    mapPageUrltoRestUrl: Map<string, string> = new Map();
    mapPageUrlToPageTitle: Map<string, string | undefined> = new Map();

    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        this.mapPageUrltoRestUrl = this.buildMapOfPageUrltoRestUrlWithContent(dom);
        const chapters = util.hyperlinksToChapterList(dom.body);
        this.mapPageUrlToPageTitle = this.buildMapOfPageUrlsToPageTitles(chapters);
        return Promise.resolve(chapters);
    }

    buildMapOfPageUrltoRestUrlWithContent(dom: Document) {
        const json = this.findJsonWithRestUrls(dom);
        return this.extractRestUrlsFromJson(json);
    }

    findJsonWithRestUrls(dom: Document): WixPublicModel | null {
        for (const script of dom.querySelectorAll("script")) {
            const text = script.textContent;
            const json = util.locateAndExtractJson(text, "var publicModel =");
            if (json != null) {
                return json as WixPublicModel;
            }
        }
        return null;
    }

    extractRestUrlsFromJson(json: WixPublicModel | null): Map<string, string> {
        if (json == null) {
            return new Map();
        }
        const topology = json.pageList.topology[0];
        if (topology == null) {
            return new Map();
        }
        const urlsFromPage = function (page: WixPage) {
            return {
                pageUrl: json.externalBaseUrl + "/" + page.pageUriSEO,
                restUrl:
                    topology.baseUrl + topology.parts.replace("{filename}", page.pageJsonFileName),
            };
        };
        return json.pageList.pages
            .map((page) => urlsFromPage(page))
            .reduce((acc, urls) => acc.set(urls.pageUrl, urls.restUrl), new Map<string, string>());
    }

    buildMapOfPageUrlsToPageTitles(chapters: Chapter[]): Map<string, string | undefined> {
        return chapters.reduce(
            (acc, c) => acc.set(c.sourceUrl, c.title),
            new Map<string, string | undefined>(),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div");
    }

    override async fetchChapter(url: string) {
        const restUrl = this.mapPageUrltoRestUrl.get(url);
        if (restUrl == null) {
            throw new Error(`No REST URL found for ${url}`);
        }
        const handler = await HttpClient.fetchJson<WixChapterJson>(restUrl);
        const content = this.findContentInJson(handler.json);
        return this.constructDoc(content, url);
    }

    findContentInJson(json: WixChapterJson): string {
        // find names of the document_data fields holding content
        const contentFieldNames = json.structure.components
            .filter((c) => c.styleId === "txtNew")
            .map((f) => f.dataQuery.substring(1));

        // get content
        const content = contentFieldNames.map((f) => json.data.document_data[f]?.text ?? "");

        // assume longest content is the story
        return content.reduce((a, b) => (a.length > b.length ? a : b), "");
    }

    constructDoc(content: string, url: string) {
        const html =
            "<html><head><title></title><body><div>" +
            "<h1>" +
            (this.mapPageUrlToPageTitle.get(url) ?? "") +
            "</h1>" +
            content +
            "</div></body></html>";
        const doc = util.sanitize(html) as Document & { baseUrl?: string };
        doc.baseUrl = url;
        return doc;
    }
}
