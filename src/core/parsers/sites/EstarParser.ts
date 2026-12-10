import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface EstarGraphqlResponse {
    data: {
        novel: {
            workId: string | number;
            episodeCount: number;
            episodes: {
                nodes: Array<{
                    pageNo: number | string;
                    title: string;
                }>;
            };
        };
    };
}

parserFactory.register("estar.jp", () => new EstarParser());

export class EstarParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const rule = [
            {
                id: 1,
                priority: 1,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [{ header: "origin", operation: "remove" as const }],
                },
                condition: { urlFilter: "estar.jp" },
            },
        ];
        await HttpClient.setDeclarativeNetRequestRules(rule);

        const leaves = dom.baseURI.split("/");
        const id = leaves[leaves.length - 1];
        const fetchUrl = "https://estar.jp/api/graphql";
        let formData = {
            query: "pages/novels/workId/episodes",
            data: { workId: id, first: 30, page: 1 },
        };
        const header = {
            "Content-Type": "application/json;charset=UTF-8",
            "x-from": "https://estar.jp/",
        };
        let options = {
            method: "POST",
            credentials: "include" as const,
            body: JSON.stringify(formData),
            headers: header,
        };
        let bookinfo = (await HttpClient.fetchJson<EstarGraphqlResponse>(fetchUrl, options)).json;
        formData = {
            query: "pages/novels/workId/episodes",
            data: { workId: id, first: bookinfo.data.novel.episodeCount, page: 1 },
        };
        options = {
            method: "POST",
            credentials: "include" as const,
            body: JSON.stringify(formData),
            headers: header,
        };
        bookinfo = (await HttpClient.fetchJson<EstarGraphqlResponse>(fetchUrl, options)).json;
        const chapters = bookinfo.data.novel.episodes.nodes.map((a) => ({
            sourceUrl:
                "https://estar.jp/novels/" +
                bookinfo.data.novel.workId +
                "/viewer?page=" +
                a.pageNo,
            title: a.title,
        }));
        return chapters;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.info .title")?.textContent;
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("div.info .nickname")?.textContent;
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".tags a")];
        return tags.map((a) => a.textContent ?? "").join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".description")?.textContent?.trim();
    }

    override findCoverImageUrl(dom: Document) {
        const pic = dom.querySelector<HTMLMetaElement>(".novelData picture meta");
        return pic?.content ?? null;
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        return this.buildChapter(dom, url);
    }

    buildChapter(dom: Document, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = dom.querySelector("h1.subject")?.textContent ?? "";
        newDoc.content.appendChild(title);
        const text = (dom.querySelector(".mainBody .content")?.textContent ?? "")
            .replace("\n\n", "\n")
            .split("\n");
        const br = newDoc.dom.createElement("br");
        for (const element of text) {
            const pnode = newDoc.dom.createElement("p");
            pnode.textContent = element;
            newDoc.content.appendChild(pnode);
            newDoc.content.appendChild(br);
        }
        return newDoc.dom;
    }
}
