import { Parser } from "../parser";
import {
    HttpClient,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";

interface WtrlabTerm {
    from: string;
    to: string;
}

interface WtrlabNextData {
    buildId?: string;
    props?: {
        pageProps?: {
            serie?: {
                serie_data?: {
                    data?: {
                        image?: string;
                    };
                };
            };
        };
    };
}

interface WtrlabChapterItem {
    serie_id?: number | string;
    order: number | string;
    title: string;
}

interface WtrlabChaptersResponse {
    chapters: WtrlabChapterItem[];
}

type WtrlabUserTermRow = [unknown, string, string, unknown, Array<number | string> | null];

interface WtrlabUserConfigResponse {
    config?: {
        terms?: WtrlabUserTermRow[];
    };
}

type WtrlabStoryTermRow = [string[], string];

interface WtrlabStoryTermsResponse {
    glossaries?: Array<{
        data?: {
            terms?: WtrlabStoryTermRow[];
        };
    }>;
}

interface WtrlabReaderGetResponse {
    code?: string | number;
    content_url?: string;
    requireTurnstile?: boolean;
}

interface WtrlabPostBody {
    translate: string;
    language: string;
    raw_id: string;
    chapter_no: string;
}

interface WtrlabChapterContentResponse {
    data?: {
        data?: {
            title?: string;
            body?: string[];
            images?: string[];
            glossary_data?: {
                terms?: Array<[string | undefined, string | undefined]>;
            };
            patch?: Array<{ zh: string; en: string }>;
        };
    };
}

parserFactory.register("wtr-lab.com", () => new WtrlabParser());

export class WtrlabParser extends Parser {
    slug: string | null = null;
    magickey: string | undefined = undefined;
    termsuser: WtrlabTerm[] = [];
    termsstory: WtrlabTerm[] = [];
    img: string | null = null;

    constructor() {
        super();
        this.minimumThrottle = 12000;
    }

    override populateUIImpl() {
        const removeChapterNumberRow = document.getElementById("removeChapterNumberRow");
        if (removeChapterNumberRow) {
            removeChapterNumberRow.hidden = false;
        }
        // raw download no longer supported as the raw text is encoded and i don't know how.
        // leaving old code in case it gets solved.
        // document.getElementById("selectTranslationAiRow").hidden = false;
        const selectRetryLongerRow = document.getElementById("selectRetryLongerRow");
        if (selectRetryLongerRow) {
            selectRetryLongerRow.hidden = false;
        }
    }

    override async getChapterUrls(dom: Document) {
        const tocHtml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const nextDataText = tocHtml.querySelector("script#__NEXT_DATA__")?.textContent ?? "{}";
        const json = JSON.parse(nextDataText) as WtrlabNextData;
        this.magickey = json?.buildId;
        const leaves = tocHtml.baseURI.split("/");
        const novelIndex = leaves.indexOf("novel");
        const language = leaves[novelIndex - 1] ?? "";
        const id = leaves[novelIndex + 1] ?? "";
        const slug = (leaves[leaves.length - 1] ?? "").split("?")[0] ?? null;
        this.slug = slug;
        const chapters = (await HttpClient.fetchJson("https://wtr-lab.com/api/chapters/" + id))
            .json as WtrlabChaptersResponse;
        const serie_id = chapters.chapters[0]?.serie_id;
        try {
            const configJson = (
                await HttpClient.fetchJson("https://wtr-lab.com/api/v2/user/config")
            ).json as WtrlabUserConfigResponse;
            const filteredTerms = (configJson?.config?.terms ?? []).filter(
                (a) => a[4] == null || (serie_id !== undefined && a[4].includes(serie_id)),
            );
            const terms = filteredTerms.map((a) => ({
                from: a[2].split("|").filter((item) => item !== ""),
                to: a[1],
            }));
            let index = 0;
            this.termsuser = [];
            for (const term of terms) {
                for (const fromText of term.from) {
                    this.termsuser[index] = { from: fromText, to: term.to };
                    index++;
                }
            }
        } catch (_error) {
            this.termsuser = [];
        }
        //entire stories have their own terms that superseed the chapter ones
        try {
            const terms = (
                await HttpClient.fetchJson(
                    "https://wtr-lab.com/api/v2/reader/terms/" + id + ".json",
                )
            ).json as WtrlabStoryTermsResponse;
            const termstmp: Record<string, string> = {};
            for (const glossary of terms?.glossaries ?? []) {
                for (const termRow of glossary?.data?.terms ?? []) {
                    if (
                        termRow.length > 1 &&
                        (termRow[0]?.length ?? 0) > 0 &&
                        termRow[0]?.[0] !== undefined
                    ) {
                        termstmp[termRow[1]] = termRow[0][0];
                    }
                }
            }
            this.termsstory = [];
            let index = 0;
            for (const key in termstmp) {
                const value = termstmp[key];
                if (value !== undefined) {
                    this.termsstory[index++] = { from: key, to: value };
                }
            }
        } catch (_error) {
            this.termsstory = [];
        }
        return chapters.chapters.map((a) => ({
            sourceUrl:
                "https://wtr-lab.com/" +
                language +
                "/novel/" +
                id +
                "/" +
                slug +
                "/chapter-" +
                a.order,
            title: this.userPreferences.removeChapterNumbers.value
                ? a.title
                : a.order + ": " + a.title,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const tocHtml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const nextDataText = tocHtml.querySelector("script#__NEXT_DATA__")?.textContent ?? "{}";
        const json = JSON.parse(nextDataText) as WtrlabNextData;
        this.img = json?.props?.pageProps?.serie?.serie_data?.data?.image ?? null;
        return;
    }

    formatTitle(link: Element) {
        const span = link.querySelector("span")?.textContent?.trim() ?? "";
        const num = (link.querySelector("b")?.textContent?.trim() ?? "").replace("#", "");
        return num + ": " + span;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override extractSubject(dom: Document) {
        const tagsgenre = [...dom.querySelectorAll("span.genre")].map((a) => a.textContent);
        const tagstags = [...dom.querySelectorAll(".tags a.tag")].map((a) =>
            a.textContent.replace(",", ""),
        );
        let tags = tagsgenre;
        tags = tags.concat(tagstags);
        return tags.map((e) => e.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        const desc = dom.querySelector("span.description");
        return desc?.textContent?.trim() ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#contents-tabpane-about")];
    }

    override extractAuthor(dom: Document) {
        const spans = [...dom.querySelectorAll("span")];
        const authorSpan = spans.find((span) => (span.textContent ?? "").trim() === "Author");
        if (authorSpan && authorSpan.nextElementSibling) {
            const links = [...authorSpan.nextElementSibling.querySelectorAll("a")];
            if (links.length > 0) {
                return links.map((link) => (link.textContent ?? "").trim()).join(" - ");
            }
        }
        return super.extractAuthor(dom);
    }

    override async fetchChapter(url: string) {
        const leaves = url.split("/");
        const novelIndex = leaves.indexOf("novel");
        const language = leaves[novelIndex - 1] ?? "";
        const id = leaves[novelIndex + 1] ?? "";
        const chapterPart = leaves[leaves.length - 1] ?? "";
        const chapter = chapterPart.startsWith("chapter-") ? chapterPart.slice(8) : chapterPart;
        const fetchUrl = "https://wtr-lab.com/api/reader/get";
        const formData = {
            translate: "ai",
            language: language,
            raw_id: id,
            chapter_no: chapter,
            retry: false,
            force_retry: false,
        };
        const header = { "Content-Type": "application/json;charset=UTF-8" };
        const options = {
            method: "POST",
            body: JSON.stringify(formData),
            headers: header,
            parser: this,
        };
        const json = (await HttpClient.fetchJson(fetchUrl, options))
            .json as WtrlabReaderGetResponse;
        const contentjson = (
            await HttpClient.fetchJson("https://wtr-lab.com" + (json.content_url ?? ""))
        ).json as WtrlabChapterContentResponse;
        return this.buildChapter(contentjson, url);
    }

    override isCustomError(response: WrappedResponse) {
        const json = response.json as WtrlabReaderGetResponse | undefined;
        if (json?.code === "CHAPTER_LOCKED") {
            return true;
        }
        if (json?.content_url ? false : true) {
            return true;
        }
        if (json?.requireTurnstile) {
            return true;
        }
        return false;
    }

    override setCustomErrorResponse(
        url: string,
        wrapOptions: WrapOptions,
        checkedresponse: WrappedResponse,
    ) {
        const json = checkedresponse.json as WtrlabReaderGetResponse | undefined;
        const bodyStr =
            typeof wrapOptions.fetchOptions?.body === "string"
                ? wrapOptions.fetchOptions.body
                : "{}";
        const parsedBody = JSON.parse(bodyStr) as WtrlabPostBody;
        if (json?.code === "CHAPTER_LOCKED") {
            const newresp: CustomErrorResult = {};
            newresp.wrapOptions = wrapOptions;
            newresp.response = {};
            newresp.response.url = this.PostToUrl(checkedresponse.response.url, parsedBody);
            newresp.response.status = 999;
            newresp.response.retryDelay = [];
            newresp.errorMessage =
                "Fetch of URL '" +
                newresp.response.url +
                "' failed.\nThe Chapter isn't Ai translated.";
            return newresp;
        }
        if (json?.requireTurnstile || json?.code === 1401) {
            const newresp: CustomErrorResult = {};
            newresp.url = url;
            newresp.wrapOptions = wrapOptions;
            newresp.response = {};
            newresp.response.url = this.PostToUrl(checkedresponse.response.url, parsedBody);
            newresp.response.status = 403;
            return newresp;
        } else {
            const newresp: CustomErrorResult = {};
            newresp.url = url;
            newresp.wrapOptions = wrapOptions;
            newresp.response = {};
            newresp.response.url = this.PostToUrl(checkedresponse.response.url, parsedBody);
            newresp.response.status = 999;
            if (this.userPreferences.selectRetryLonger.value) {
                newresp.response.retryDelay = [
                    80, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120,
                    120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120,
                ];
            } else {
                newresp.response.retryDelay = [80, 40, 25, 25, 25];
            }
            newresp.errorMessage =
                "Fetch of URL '" +
                newresp.response.url +
                "' failed.\nThe server sends an empty Chapter try to open the URL and try again if you can see the Chapter on the normal website.\nIt could also be that you try to get an Ai translated novel that isn't Ai tranlated.";
            return newresp;
        }
    }

    PostToUrl(url: string, body: WtrlabPostBody) {
        const hostname = new URL(url).hostname;
        const translate = body.translate;
        const language = body.language;
        const raw_id = body.raw_id;
        const chapter_no = body.chapter_no;
        return (
            "https://" +
            hostname +
            "/" +
            language +
            "/novel/" +
            raw_id +
            "/" +
            this.slug +
            "/chapter-" +
            chapter_no +
            "?service=" +
            translate
        );
    }

    buildChapter(json: WtrlabChapterContentResponse, url: string) {
        const leaves = url.split("/");
        const chapter = (leaves[leaves.length - 1] ?? "").replace("chapter-", "");
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = this.replaceTextWithCustomTerms(
            json,
            (this.userPreferences.removeChapterNumbers.value ? "" : chapter + ": ") +
                (json.data?.data?.title ?? ""),
        );
        newDoc.content.appendChild(title);
        const br = newDoc.dom.createElement("br");
        let imagecounter = 0;
        for (const element of json.data?.data?.body ?? []) {
            if (element === "[image]") {
                const imgnode = newDoc.dom.createElement("img");
                const imghref = json.data?.data?.images?.[imagecounter++] ?? "";
                if (imghref === "") {
                    continue;
                }
                imgnode.src = imghref;
                newDoc.content.appendChild(imgnode);
            } else {
                const pnode = newDoc.dom.createElement("p");
                const newtext = this.replaceTextWithCustomTerms(json, element);
                pnode.textContent = newtext;
                newDoc.content.appendChild(pnode);
            }
            newDoc.content.appendChild(br);
        }
        return newDoc.dom;
    }

    replaceTextWithCustomTerms(json: WtrlabChapterContentResponse, element: string): string {
        let newtext = element;
        const glossaryTerms = json?.data?.data?.glossary_data?.terms ?? [];
        // replace chapter provided translation with story one
        for (const glossaryTerm of glossaryTerms) {
            for (const term of this.termsstory) {
                if ((glossaryTerm[1] ?? "") === term?.from) {
                    glossaryTerm[0] = term?.to;
                }
            }
        }
        // replace chapter provided translation with user one
        for (const glossaryTerm of glossaryTerms) {
            for (const term of this.termsuser) {
                if ((glossaryTerm[1] ?? "") === term?.from) {
                    glossaryTerm[0] = term?.to;
                }
            }
        }
        // replace with provided translation
        for (let i = 0; i < glossaryTerms.length; i++) {
            const term = glossaryTerms[i]?.[0] ?? "※" + i + "⛬";
            newtext = newtext.replaceAll("※" + i + "⛬", term);
            newtext = newtext.replaceAll("※" + i + "〓", term);
        }
        // replace custom terms
        for (const term of this.termsuser) {
            newtext = newtext.replaceAll(term?.from, term?.to);
        }
        // patch
        // replace with provided chapter patch wtf?!? why are there so many different terms patches etc.?
        for (const patch of json?.data?.data?.patch ?? []) {
            newtext = newtext.replaceAll(patch.zh, " " + patch.en);
        }
        return newtext;
    }
}
