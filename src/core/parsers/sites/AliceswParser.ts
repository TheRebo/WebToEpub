import { Parser } from "../parser";
import { util } from "../util";
import {
    HttpClient,
    type WrappedResponse,
    type WrapOptions,
    type CustomErrorResult,
} from "../http-client";
import { parserFactory } from "../registry";

interface AliceswChapter {
    chapter_no: string | number;
    title: string;
    is_unlocked: boolean;
}

interface AliceswChaptersResponse {
    data: AliceswChapter[];
}

parserFactory.register("alicesw.com", () => new AliceswParser());

export class AliceswParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 5000;
    }

    override async getChapterUrls(dom: Document) {
        const scripts = dom.querySelectorAll("script");

        let bookId: number | null = null;

        for (const script of scripts) {
            const match = script.textContent.match(/"bookId\\":(\d+)/);

            if (match) {
                bookId = Number(match[1]);
                break;
            }
        }

        const options = {
            method: "GET",
            credentials: "include" as const,
            headers: {
                Accept: "application/json, text/javascript, */*; q=0.01",
                "Content-Type": "application/json; charset=utf-8",
            },
        };

        const chapterJson = (
            await HttpClient.fetchJson<AliceswChaptersResponse>(
                `https://www.alicesw.com/api/v1/books/${bookId}/chapters?zh=hans`,
                options,
            )
        ).json;

        const chapterUrls = chapterJson.data.map((chapter) => {
            return {
                sourceUrl: `https://www.alicesw.com/read/${chapter.chapter_no}`,
                title: chapter.title,
                // `is_unlocked` says the chapter can be read, so it is already
                // the answer: a locked chapter starts unticked.
                isIncludeable: chapter.is_unlocked,
            };
        });

        return chapterUrls;
    }

    override async fetchChapter(url: string) {
        const options = { parser: this };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    override extractSubject(dom: Document) {
        const genres = [
            ...dom.querySelectorAll(
                "div.page_credit__avvAu:nth-child(2) > a.page_metaLink__NZfbh > span",
            ),
        ];
        const tags = [...dom.querySelectorAll(".page_tags__y3hQM > div:nth-child(1) > a")];
        return [...genres, ...tags].map((e) => e.textContent).join(", ");
    }

    override findContent(dom: Document) {
        return dom.querySelector(".ChapterContent_content__tKggX");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".page_chapterHead__POtGM > h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".book-cover");
    }

    override extractLanguage() {
        return "zh-CN";
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".page_title__4Sgj6");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(
            "div.page_credit__avvAu:nth-child(1) > a.page_metaLink__NZfbh > span",
        );
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".page_summary__rvrcK")?.textContent?.trim() ?? "";
    }

    override isCustomError(response: WrappedResponse) {
        // First check is for captcha, second one for temporary rate limit.
        return (
            response.responseXML.querySelector(".box h2")?.textContent.trim() === "访问验证" ||
            response.responseXML.body.innerHTML.includes("cuteAlert(")
        );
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
        newresp.response.url = checkedresponse.response.url;
        newresp.response.status = 403;
        return newresp;
    }
}
