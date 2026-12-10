import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("foxteller.com", () => new FoxtellerParser());

interface FoxtellerResponse {
    aux: string;
}

export class FoxtellerParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll(".card li a")].map((link) => util.hyperLinkToChapter(link));
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.novel-title h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "figure.novel-featureimg");
    }

    override async fetchChapter(url: string) {
        const chapterDom = (await HttpClient.wrapFetch(url)).responseXML;
        const content = await this.fetchContentForChapter(chapterDom);
        const newDoc = Parser.makeEmptyDocForContent(url);
        const header = newDoc.dom.createElement("h1");
        header.textContent = chapterDom.querySelector("div.page-header h3")?.textContent ?? "";
        newDoc.content.appendChild(header);
        const article = content.querySelector("article");
        if (article) {
            newDoc.content.appendChild(article);
        }
        return newDoc.dom;
    }

    async fetchContentForChapter(dom: Document) {
        const novelRegex = /.*?novel_id'\s?:\s?'([\w\s]+)'/i;
        const chapRegex = /.*?chapter_id'\s?:\s?'([\w\s]+)'/i;

        const html = dom.head.innerText;
        const storyID = html.match(novelRegex)?.[1] ?? "";
        const chapterID = html.match(chapRegex)?.[1] ?? "";
        const options = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            credentials: "include" as const,
            body: JSON.stringify({ x1: storyID, x2: chapterID }),
        };
        const json = (
            await HttpClient.fetchJson<FoxtellerResponse>(
                "https://www.foxteller.com/aux_dem",
                options,
            )
        ).json;
        const decoded = this.decodeFoxteller(json);
        const rawHtml = "<article>" + decoded + "</article>";
        return util.sanitize(rawHtml);
    }

    decodeFoxteller(json: FoxtellerResponse) {
        const n = json.aux
            .replace(/%Ra&/g, "A")
            .replace(/%Rc&/g, "B")
            .replace(/%Rb&/g, "C")
            .replace(/%Rd&/g, "D")
            .replace(/%Rf&/g, "E")
            .replace(/%Re&/g, "F");
        return decodeURIComponent(
            [...atob(n)]
                .map((e) => {
                    return "%" + ("00" + e.charCodeAt(0).toString(16)).slice(-2);
                })
                .join(""),
        );
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-description")];
    }
}
