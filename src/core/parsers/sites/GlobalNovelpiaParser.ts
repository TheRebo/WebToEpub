import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { ErrorLog } from "../runtime";

interface GlobalNovelpiaChapterItem {
    episode_no: string | number;
    epi_num: string | number;
    epi_title: string;
}

interface GlobalNovelpiaCursorResponse {
    result: {
        list: GlobalNovelpiaChapterItem[];
    };
}

interface GlobalNovelpiaContentResponse {
    result: {
        data: Record<string, string>;
    };
}

parserFactory.register("global.novelpia.com", () => new GlobalNovelpiaParser());

export class GlobalNovelpiaParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 3000;
    }

    override async getChapterUrls(dom: Document) {
        const rows = 9999;
        const sort = "ASC";
        const regex = /\/novel\/(\d+)/;
        const novelId = dom.baseURI.match(regex)?.[0].slice(7);
        const apiUrl = `https://api-global.novelpia.com/v1/novel/episode/cursor-list?novel_no=${novelId}&rows=${rows}&sort=${sort}`;
        try {
            const response = (await HttpClient.fetchJson<GlobalNovelpiaCursorResponse>(apiUrl))
                .json;
            const data = response.result.list;
            return data.map((chapter) => {
                return {
                    sourceUrl: `https://global.novelpia.com/viewer/${chapter.episode_no}`,
                    title: chapter.epi_num + " - " + chapter.epi_title,
                };
            });
        } catch (error) {
            ErrorLog.showErrorMessage(error);
            return undefined;
        }
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".nv-tit");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".info-author");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang") ?? null;
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".nv-tag")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".synopsis-text")?.textContent?.trim() ?? "";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".in-ch-txt");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".cover-box");
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.fetchHtml(url)).responseXML;
        const chapNumber = dom.querySelector("span.in-chapter-number")?.textContent;
        const chapTitle = dom.querySelector("span.in-chapter-title")?.textContent;
        const token = this.findChapterContentToken(dom);
        const contentUrl = `https://api-global.novelpia.com/v1/novel/episode/content?_t=${token}`;
        const contentJson = (await HttpClient.fetchJson<GlobalNovelpiaContentResponse>(contentUrl))
            .json;
        return this.jsonToHtml(url, contentJson.result.data, chapNumber + " - " + chapTitle);
    }

    findChapterContentToken(dom: Document) {
        const regex = new RegExp('eyJhb[^"]*');
        const getToken = dom.querySelector("script#__NUXT_DATA__")?.outerHTML;
        const chapToken = getToken?.match(regex);
        return chapToken?.[0] ?? null;
    }

    jsonToHtml(pageUrl: string, data: Record<string, string>, title: string) {
        const newDoc = Parser.makeEmptyDocForContent(pageUrl);
        const header = newDoc.dom.createElement("h1");
        header.textContent = title;
        newDoc.content.appendChild(header);
        const fragments = Object.keys(data)
            .filter((k) => k.startsWith("epi_content"))
            .map((k) => data[k]);
        const content = util.sanitize("<div>" + fragments.join("") + "</div>");
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".next-epi-btn");
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".nv-synopsis")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "button");
        return node;
    }
}
