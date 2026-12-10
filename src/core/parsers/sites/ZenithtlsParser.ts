import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface ZenithChapterItem {
    id: number | string;
    title: string;
    price?: number | null;
}

interface ZenithChaptersResponse {
    chapters: ZenithChapterItem[];
}

interface ZenithBookInfo {
    title?: string;
    translator?: { username?: string };
    tags?: string[];
    synopsis?: string;
    cover?: { url?: string };
}

type ZenithBackslashPayload = unknown[] & {
    webtoepubformat: "backslash";
    title?: string;
};

interface ZenithArrayPayload {
    webtoepubformat: "array";
    chapter: {
        title: string;
        content: {
            root: {
                children: Array<{
                    direction?: unknown;
                    children: Array<{ text: string }>;
                }>;
            };
        };
    };
}

type ZenithHydrationPayload = ZenithBackslashPayload | ZenithArrayPayload;

parserFactory.register("zenithtls.com", () => new ZenithtlsParser());

export class ZenithtlsParser extends Parser {
    title?: string;
    author?: string;
    tags: string[] = [];
    description?: string;
    img: string = "";

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const leaves = dom.baseURI.split("/");
        let id = leaves[leaves.length - 1] ?? "";
        id = id.replace(/#google_vignette.*$/, "");
        const chapters = (
            await HttpClient.fetchJson(
                "https://www.zenithtls.com/api/chapter?novelId=" + id + "&limit=0&page=1",
            )
        ).json as ZenithChaptersResponse;
        return chapters.chapters.map((a) => ({
            sourceUrl: "https://www.zenithtls.com/chapter/" + a.id,
            title: a.title,
            isIncludeable: a.price === 0 || a.price == null,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const leaves = dom.baseURI.split("/");
        const id = leaves[leaves.length - 1];
        const bookinfo = (await HttpClient.fetchJson("https://www.zenithtls.com/api/novels/" + id))
            .json as ZenithBookInfo;
        this.title = bookinfo?.title;
        this.author = bookinfo?.translator?.username;
        this.tags = bookinfo?.tags ?? [];
        this.description = bookinfo?.synopsis;
        this.img =
            bookinfo?.cover?.url != null ? "https://www.zenithtls.com/" + bookinfo.cover.url : "";
        return;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl() {
        return this.title != null ? this.title : "";
    }

    override extractAuthor() {
        return this.author != null ? this.author : "";
    }

    override extractSubject() {
        const tags = this.tags;
        return tags.join(", ");
    }

    override extractDescription() {
        return this.description != null ? this.description.trim() : "";
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const startString = "self.__next_f.push(";
        const scriptElement = [...dom.querySelectorAll("script")]
            .map((a) => a.textContent ?? "")
            .filter((s) => s.includes(startString));
        const json: ZenithHydrationPayload[] = [];
        let i = 0;
        let j = 0;
        let longestindex = 0;
        let longestcontent = 0;
        //search longest content to build chapter
        while (j < scriptElement.length) {
            const scriptText = scriptElement[j];
            if (scriptText !== undefined) {
                try {
                    json[i] = this.parseNextjsHydration(scriptText);
                    i++;
                    if (scriptText.length > longestcontent) {
                        longestcontent = scriptText.length;
                        longestindex = i - 1;
                    }
                } catch (_error) {
                    //catch maleformed json
                }
            }
            j++;
        }
        const longest = json[longestindex];
        if (!longest) {
            throw new Error("Could not find chapter content in Next.js hydration data");
        }
        if (longest.webtoepubformat === "backslash") {
            longest.title = "";
            for (const jsonentry of json) {
                try {
                    if ("chapter" in jsonentry && jsonentry.chapter?.title) {
                        longest.title = jsonentry.chapter.title.trim();
                    }
                } catch (_error) {
                    //set title
                }
            }
        }
        return this.buildChapter(longest, url);
    }

    parseNextjsHydration(nextjs: string): ZenithHydrationPayload {
        const malformedjson = nextjs.match(/{.*}/s);
        if (malformedjson == null) {
            const arrayMatch = nextjs.match(/\[.*\]/s);
            const ret = arrayMatch?.[0] ?? "[]";
            const json = JSON.parse(ret) as ZenithBackslashPayload;
            json.webtoepubformat = "backslash";
            return json;
        } else {
            let ret = malformedjson[0];
            ret = ret.replaceAll('\\\\\\"', '[webtoepubescape"]');
            ret = ret.replaceAll("\\", "");
            ret = ret.replaceAll('[webtoepubescape"]', '\\"');
            const json = JSON.parse(ret) as ZenithArrayPayload;
            json.webtoepubformat = "array";
            return json;
        }
    }

    buildChapter(json: ZenithHydrationPayload, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        const br = newDoc.dom.createElement("br");
        if (json.webtoepubformat === "backslash") {
            title.textContent = json.title ?? "";
            newDoc.content.appendChild(title);
            const idx = json[0] as number;
            const rawText = String(json[idx] ?? "");
            const text = rawText.replaceAll("\n\n", "\n").split("\n");
            for (const element of text) {
                const pnode = newDoc.dom.createElement("p");
                //filter title
                if (element !== json.title) {
                    pnode.textContent = element;
                    newDoc.content.appendChild(pnode);
                }
                newDoc.content.appendChild(br);
            }
        } else {
            title.textContent = json.chapter.title;
            newDoc.content.appendChild(title);
            const textleaves = json.chapter.content.root.children.filter(
                (a) => a.direction != null,
            );
            for (const element of textleaves) {
                let newtext = "";
                element.children.forEach((a) => {
                    newtext += a.text;
                });
                const pnode = newDoc.dom.createElement("p");
                pnode.textContent = newtext;
                newDoc.content.appendChild(pnode);
                newDoc.content.appendChild(br);
            }
        }
        return newDoc.dom;
    }
}
