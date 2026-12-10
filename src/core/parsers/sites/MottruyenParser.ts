import { Parser } from "../parser";
import { util } from "../util";
import {
    HttpClient,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("mottruyen.com.vn", () => new MottruyenParser());
parserFactory.register("mottruyen.vn", () => new MottruyenParser());

interface MottruyenStoryInfo {
    countChapter: number;
    slug: string;
    name: string;
    author: {
        name: string;
    };
    introduce?: string;
    password: string;
    image: string;
}

interface MottruyenChapterListItem {
    chapter: number;
    chapterTitle?: string;
    price: number;
}

interface MottruyenChapterListResponse {
    data: MottruyenChapterListItem[];
}

interface MottruyenChapterContent {
    chapterTitle?: string;
    chapter: number;
    content: string;
    lock?: boolean;
    statusCode?: number;
    nameIndex?: string;
}

export class MottruyenParser extends Parser {
    img: string = "";
    title: string = "";
    author: string = "";
    description: string = "";
    password: string = "";

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const leaves = dom.baseURI.split("/").filter((a) => a !== "");
        const id = leaves[leaves.length - 1];
        const bookinfo = (
            await HttpClient.fetchJson<MottruyenStoryInfo>(
                "https://api.mottruyen.vn/api/v1/story/" + id,
            )
        ).json;
        const chapter_count = bookinfo.countChapter;
        const slug = bookinfo.slug;
        const chapters = (
            await HttpClient.fetchJson<MottruyenChapterListResponse>(
                "https://api.mottruyen.vn/api/v1/story/" +
                    id +
                    "/chapter?size=" +
                    chapter_count +
                    "&page=0&sort=asc",
            )
        ).json;
        return chapters.data.map((a) => ({
            sourceUrl: "https://mottruyen.com.vn/" + slug + "/" + id + "/chuong/" + a.chapter,
            title: a.chapterTitle
                ? "Chương " + a.chapter + " :" + a.chapterTitle
                : "Chương " + a.chapter,
            isIncludeable: a.price === 0,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const leaves = dom.baseURI.split("/").filter((a) => a !== "");
        const id = leaves[leaves.length - 1];
        const bookinfo = (
            await HttpClient.fetchJson<MottruyenStoryInfo>(
                "https://api.mottruyen.vn/api/v1/story/" + id,
            )
        ).json;
        this.title = bookinfo.name;
        this.author = bookinfo.author.name;
        this.description = bookinfo.introduce?.trim() ?? "";
        this.password = bookinfo.password;
        this.img = "https://api.mottruyen.vn/api/v1/storage" + bookinfo.image;
        return;
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractDescription() {
        return this.description;
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override async fetchChapter(url: string) {
        const restUrl = this.toRestUrl(url);
        const options = {
            parser: this,
        };
        const json = (await HttpClient.fetchJson<MottruyenChapterContent>(restUrl, options)).json;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        const leaves = url.split("/").filter((a) => a !== "");
        const id = leaves[leaves.length - 3];
        const chapternumber = leaves[leaves.length - 1];
        return (
            "https://api.mottruyen.vn/api/v1/story/" +
            id +
            "/chapter/" +
            chapternumber +
            "?password=" +
            this.password
        );
    }

    override isCustomError(response: WrappedResponse) {
        const json = response?.json as MottruyenChapterContent | undefined;
        if (json?.lock) {
            return true;
        }
        if (json?.statusCode !== 200) {
            return true;
        }
        return false;
    }

    override setCustomErrorResponse(
        url: string,
        wrapOptions: WrapOptions,
        checkedresponse: WrappedResponse,
    ) {
        const json = checkedresponse?.json as MottruyenChapterContent | undefined;
        if (json?.lock) {
            //Is only viewable in the app
            const newresp: CustomErrorResult = {};
            newresp.url = url;
            newresp.wrapOptions = wrapOptions;
            newresp.response = {};
            newresp.response.url = this.PostToUrl(checkedresponse.response.url, checkedresponse);
            newresp.response.status = 999;
            newresp.response.retryDelay = [1];
            newresp.errorMessage =
                "This Chapter '" +
                newresp.response.url +
                "' could not be downloaded\nMessage: " +
                json.content;
            return newresp;
        }
        if (json?.statusCode !== 200) {
            //to catch an error response
            //not tested
            const newresp: CustomErrorResult = {};
            newresp.url = url;
            newresp.wrapOptions = wrapOptions;
            newresp.response = {};
            newresp.response.url = checkedresponse.response.url;
            newresp.response.status = json?.statusCode;
            return newresp;
        }
        return undefined;
    }

    PostToUrl(url: string, checkedresponse: WrappedResponse) {
        const json = checkedresponse?.json as MottruyenChapterContent | undefined;
        const leaves = url.split("/").filter((a) => a !== "");
        const id = leaves[leaves.length - 3];
        const chapternumber = leaves[leaves.length - 1];
        return (
            "https://mottruyen.com.vn/" + json?.nameIndex + "/" + id + "/chuong/" + chapternumber
        );
    }

    buildChapter(json: MottruyenChapterContent, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.chapterTitle
            ? "Chương " + json.chapter + " :" + json.chapterTitle
            : "Chương " + json.chapter;
        newDoc.content.appendChild(title);
        const content = util.sanitize(json.content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
