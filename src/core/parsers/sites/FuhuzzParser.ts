import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface FuhuzzChapterJson {
    images: string[];
}

parserFactory.register("fuhuzz.pro", () => new FuhuzzParser());

export class FuhuzzParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const leaves = [...dom.querySelectorAll<HTMLAnchorElement>("tbody a")];
        return leaves
            .map((a) => ({
                sourceUrl: a.href,
                title: a.textContent,
            }))
            .reverse();
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector("img")?.src ?? null;
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const startString = "fid";
        const scriptElement = [...dom.querySelectorAll("script")]
            .map((a) => a.textContent)
            .filter((s) => s.includes(startString));
        const json = this.parseNextjsHydration(scriptElement[0] ?? "");
        const id = this.flatObjFn2(json, "json");
        const restURL = "https://static.ripfuhu.xyz/api/fttps:webp/" + String(id.fid ?? "");
        const chapjson = (await HttpClient.fetchJson<FuhuzzChapterJson>(restURL)).json;
        return this.buildChapter(chapjson.images[0] ?? "", url, String(id.currentTitle ?? ""));
    }

    flatObjFn2(obj: unknown, _key?: string): Record<string, unknown> {
        const finalObj: Record<string, unknown> = {};
        if (obj !== null && typeof obj === "object") {
            for (const [key, value] of Object.entries(obj)) {
                if (value !== null && typeof value === "object") {
                    Object.assign(finalObj, this.flatObjFn2(value, key));
                } else {
                    finalObj[key] = value;
                }
            }
        }
        return finalObj;
    }

    parseNextjsHydration(nextjs: string): Record<string, unknown> {
        const malformedjson = nextjs.match(/{.*}/s);
        let json: Record<string, unknown>;
        if (malformedjson == null) {
            const arrayMatch = nextjs.match(/\[.*\]/s);
            const ret = arrayMatch?.[0] ?? "[]";
            json = JSON.parse(ret) as Record<string, unknown>;
            json.webtoepubformat = "backslash";
        } else {
            let ret = malformedjson[0];
            ret = ret.replaceAll('\\\\\\"', '[webtoepubescape"]');
            ret = ret.replaceAll("\\", "");
            ret = ret.replaceAll('[webtoepubescape"]', '\\"');
            json = JSON.parse(ret) as Record<string, unknown>;
            json.webtoepubformat = "array";
        }
        return json;
    }

    buildChapter(chapcontent: string, url: string, chaptitle: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = chaptitle;
        newDoc.content.appendChild(title);
        const lines = chapcontent.replaceAll("\n\n", "\n").split("\n");
        for (const element of lines) {
            const pnode = newDoc.dom.createElement("p");
            pnode.textContent = element;
            newDoc.content.appendChild(pnode);
        }
        return newDoc.dom;
    }
}
