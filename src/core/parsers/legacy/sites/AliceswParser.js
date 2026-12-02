// Migrated from `plugin/js/parsers/AliceswParser.js` on the `legacy` branch.
// The parser's logic is unchanged; only the module wiring is new.
"use strict";

import { LegacyParser as Parser } from "../../compat/legacy-parser.js";
import { util } from "../../compat/legacy-util.js";
import { HttpClient } from "../../compat/legacy-http-client.js";
import { parserFactory } from "../../compat/legacy-factory.js";

parserFactory.register("alicesw.com", () => new AliceswParser());

export class AliceswParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 5000;
    }

    async getChapterUrls(dom) {
        let scripts = dom.querySelectorAll("script");

        let bookId = null;

        for (let script of scripts) {
            let match = script.textContent.match(/"bookId\\":(\d+)/);

            if (match) {
                bookId = Number(match[1]);
                break;
            }
        }

        let options = {
            method: "GET",
            credentials: "include",
            headers: {
                "Accept": "application/json, text/javascript, */*; q=0.01",
                "Content-Type": "application/json; charset=utf-8"
            }
        };

        let chapterJson = (await HttpClient.fetchJson(`https://www.alicesw.com/api/v1/books/${bookId}/chapters?zh=hans`, options)).json;

        let chapterUrls = chapterJson.data.map((chapter) => {
            return {
                sourceUrl: `https://www.alicesw.com/read/${chapter.chapter_no}`,
                title: chapter.title,
                // `is_unlocked` says the chapter can be read, so it is already
                // the answer: a locked chapter starts unticked.
                isIncludeable: chapter.is_unlocked
            };
        });

        return chapterUrls;
    }

    async fetchChapter(url) {
        let options = { parser: this };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    extractSubject(dom) {
        let genres = [...dom.querySelectorAll("div.page_credit__avvAu:nth-child(2) > a.page_metaLink__NZfbh > span")];
        let tags = [...dom.querySelectorAll(".page_tags__y3hQM > div:nth-child(1) > a")];
        return [...genres, ...tags].map(e => e.textContent).join(", ");
    }

    findContent(dom) {
        return dom.querySelector(".ChapterContent_content__tKggX");
    }

    findChapterTitle(dom) {
        return dom.querySelector(".page_chapterHead__POtGM > h2");
    }

    findCoverImageUrl(dom) {
        return util.getFirstImgSrc(dom, ".book-cover");
    }

    extractLanguage() {
        return "zh-CN";
    }

    extractTitleImpl(dom) {
        return dom.querySelector(".page_title__4Sgj6");
    }

    extractAuthor(dom) {
        let authorLabel = dom.querySelector("div.page_credit__avvAu:nth-child(1) > a.page_metaLink__NZfbh > span");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    extractDescription(dom) {
        return dom.querySelector(".page_summary__rvrcK").textContent.trim();
    }

    isCustomError(response) {
        // First check is for captcha, second one for temporary rate limit.
        return (response.responseXML.querySelector(".box h2")?.textContent.trim() == "访问验证") || (response.responseXML.body.innerHTML.includes("cuteAlert("));
    }

    setCustomErrorResponse(url, wrapOptions, checkedresponse) {
        let newresp = {};
        newresp.url = url;
        newresp.wrapOptions = wrapOptions;
        newresp.response = {};
        newresp.response.url = checkedresponse.response.url;
        newresp.response.status = 403;
        return newresp;
    }
}

