import { Parser } from "../parser";
import { util } from "../util";
import {
    HttpClient,
    type DnrRule,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("sangtacviet.com", () => new SangtacvietParser());
parserFactory.register("sangtacviet.vip", () => new SangtacvietParser());

interface SangtacvietChapterListResponse {
    data: string;
}

interface SangtacvietChapterResponse {
    code?: string | number;
    chaptername: string;
    data: string;
    bookhost?: string;
}

export class SangtacvietParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 9000;
    }

    override async getChapterUrls(dom: Document) {
        const hostname = new URL(dom.baseURI).hostname;
        const rule: DnrRule[] = [
            {
                id: 1,
                priority: 1,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        { header: "referer", operation: "set", value: "https://" + hostname },
                    ],
                },
                condition: { urlFilter: hostname },
            },
        ];
        await HttpClient.setDeclarativeNetRequestRules(rule);
        const leaves = dom.baseURI.split("/").filter((a) => a !== "");
        const id = leaves[leaves.length - 1];
        const provider = leaves[leaves.length - 3];

        const fetchUrl =
            "https://" +
            hostname +
            "/index.php?ngmar=chapterlist&h=" +
            provider +
            "&bookid=" +
            id +
            "&sajax=getchapterlist";

        const chaptersjson = (await HttpClient.fetchJson<SangtacvietChapterListResponse>(fetchUrl))
            .json;

        const temp = chaptersjson.data.split("-//-");
        const onechaptdata = temp.map((a) => a.split("-/-"));
        const chapters = onechaptdata.map((a) => ({
            sourceUrl: "https://" + hostname + "/truyen/" + provider + "/1/" + id + "/" + a[1],
            title: (a[2] ?? "").trim(),
            isIncludeable: a[3] == null,
        }));
        return chapters;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1#book_name2")?.textContent;
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector(".cap h2")?.textContent;
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("#book-sumary")?.textContent?.trim();
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("center img")?.src ?? null;
    }

    override async fetchChapter(url: string) {
        const header = { "Content-Type": "application/x-www-form-urlencoded" };
        const options = {
            headers: header,
            parser: this,
        };
        const restUrl = this.toRestUrl(url);
        const json = (await HttpClient.fetchJson<SangtacvietChapterResponse>(restUrl, options))
            .json;
        return this.buildChapter(json, url);
    }

    override isCustomError(response: WrappedResponse) {
        const payload = response.json as SangtacvietChapterResponse | undefined;
        if (String(payload?.code) !== "0") {
            return true;
        }
        return false;
    }

    override setCustomErrorResponse(
        url: string,
        wrapOptions: WrapOptions,
        checkedresponse: WrappedResponse,
    ) {
        const newresp: CustomErrorResult = {};
        newresp.url = url;
        newresp.wrapOptions = wrapOptions;
        newresp.response = {};
        newresp.response.url = this.RestToUrl(checkedresponse.response.url);
        newresp.response.status = 403;
        return newresp;
    }

    RestToUrl(url: string) {
        const params = new URL(url).searchParams;
        const chapter = params.get("c");
        const id = params.get("bookid");
        const provider = params.get("h");
        const hostname = new URL(url).hostname;
        return "https://" + hostname + "/truyen/" + provider + "/1/" + id + "/" + chapter + "/";
    }

    toRestUrl(url: string) {
        const leaves = url.split("/").filter((a) => a !== "");
        const chapter = leaves[leaves.length - 1];
        const id = leaves[leaves.length - 2];
        const provider = leaves[leaves.length - 4];
        const hostname = new URL(url).hostname;
        const ret =
            "https://" +
            hostname +
            "/index.php?bookid=" +
            id +
            "&h=" +
            provider +
            "&c=" +
            chapter +
            "&ngmar=readc&sajax=readchapter&sty=1&exts=";
        return ret;
    }

    buildChapter(json: SangtacvietChapterResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.chaptername;
        newDoc.content.appendChild(title);
        let rawData = json.data;

        if (json.bookhost === "faloo") {
            rawData = rawData
                .split("\n")
                .map((line) => {
                    const trimmedLine = line.trim();
                    if (trimmedLine.length > 0 && !trimmedLine.startsWith("<p>")) {
                        return `<p>${trimmedLine}</p>`;
                    }
                    return trimmedLine;
                })
                .join("\n");
        }

        const content = util.sanitize(rawData);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
