import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelmediumChapterJson {
    slug: string;
    title: string;
}

interface NovelmediumTocResponse {
    _data: NovelmediumChapterJson[];
}

parserFactory.register("novelmedium.com", () => new NovelmediumParser());

export class NovelmediumParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let url = dom.baseURI;
        if (url.includes("#")) {
            url = url.substring(0, url.indexOf("#"));
        }
        const storyId = this.getStoryId(dom, url);
        return this.fetchToc(storyId, url);
    }

    getStoryId(dom: Document, url: string) {
        const script = [...dom.querySelectorAll("script")].filter((s) =>
            s.innerText.includes("__NUXT__"),
        )[0];
        if (!script) {
            return "";
        }
        const blobs = script.innerText.split("{id:");
        const leaf = url.substring(url.lastIndexOf("/") + 1);
        const blob = blobs.filter((b) => b.includes(leaf))[0] ?? "";
        return blob.split(",")[0] ?? "";
    }

    async fetchToc(storyId: string, baseUrl: string) {
        const options = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            credentials: "include" as const,
            body: this.createPayload(storyId),
        };
        const json = (
            await HttpClient.fetchJson<NovelmediumTocResponse>(
                "https://novelmedium.com/api/__api_party/novelmedium-api",
                options,
            )
        ).json;
        return json._data.map((j) => this.jsonToChapter(j, baseUrl));
    }

    createPayload(storyId: string) {
        const payload = {
            path: "frontend/allchapters/" + storyId,
            headers: {},
        };
        return JSON.stringify(payload);
    }

    jsonToChapter(json: NovelmediumChapterJson, baseUrl: string) {
        return {
            sourceUrl: baseUrl + "/" + json.slug,
            title: json.title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter-container .content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.chapter-container .heading h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel-cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".summary")];
    }
}
