import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerUrlRule(
    (url: string) => KakaoParser.isValidUrl(url),
    () => new KakaoParser(),
);

interface KakaoChapterBodyResponse {
    novelTitle: string;
    body: string;
    title: string;
}

interface KakaoNovelResponse {
    publishedEpisodeCount: number;
}

interface KakaoEpisodeItem {
    id: number | string;
    title: string;
}

interface KakaoEpisodesResponse {
    content: KakaoEpisodeItem[];
}

export class KakaoParser extends Parser {
    token: string | null = null;

    constructor() {
        super();
    }

    async setAuthorizationToken() {
        if (typeof this.token === "undefined") {
            const jsonUrl = "https://page.kakao.com/api/login";

            const fetchOptions = {
                method: "POST",
                credentials: "include" as const,
            };

            return HttpClient.fetchJson(jsonUrl, fetchOptions);
        }
        return undefined;
    }

    async wrapFetch<T = unknown>(jsonUrl: string) {
        // disable doing authentication, seems to have changed.
        return HttpClient.fetchJson<T>(jsonUrl);

        // return this.setAuthorizationToken().then(jsonResponse => {
        //     this.token = this.token || jsonResponse.json.accessToken;
        // }).then(() => {
        //     const fetchOptions = (this.token) ?
        //         {
        //             credentials: "include",
        //             headers: {
        //                 "Authorization": this.token
        //             }
        //         } : {credentials: "include"};

        //     return HttpClient.fetchJson(jsonUrl, fetchOptions);
        // });
    }

    static isValidUrl(url: string) {
        // Return true when is on the table of contents page.
        // Perhaps narrow this down so it can't execute on the chapters, but needs
        // to execute on the chapter api
        if (util.extractHostName(url).includes("api-pagestage.kakao.com")) {
            return true;
        }

        return (
            util.extractHostName(url).includes("pagestage.kakao.com") &&
            !url.includes("episode") &&
            url.includes("novel")
        );
    }

    override async fetchChapter(url: string) {
        let jsonUrl;
        if (!url.includes("api-pagestage")) {
            jsonUrl = url.replace("pagestage", "api-pagestage") + "/body";
        } else {
            jsonUrl = url + "/body";
        }

        return this.wrapFetch<KakaoChapterBodyResponse>(jsonUrl).then((jsonResponse) => {
            const json = jsonResponse.json;

            const doc = Parser.makeEmptyDocForContent(url);

            const metaChapId = doc.dom.createElement("meta");
            metaChapId.id = "chapterId";
            metaChapId.content = url.split("/")[6] ?? "";
            doc.content.appendChild(metaChapId);

            const metaNovelId = doc.dom.createElement("meta");
            metaNovelId.id = "novelId";
            metaNovelId.content = url.split("/")[4] ?? "";
            doc.content.appendChild(metaNovelId);

            const novelTitle = doc.dom.createElement("meta");
            novelTitle.id = "novelTitle";
            novelTitle.content = json.novelTitle;
            doc.content.appendChild(novelTitle);

            const body = json.body.split("\n").filter((s: string) => !util.isNullOrEmpty(s));

            const title = doc.dom.createElement("h1");
            title.id = "title";
            title.textContent = json.title + " - " + (body[0] ?? "");
            doc.content.appendChild(title);

            const div = doc.dom.createElement("div");
            div.id = "content";
            for (let i = 1; i < body.length; ++i) {
                const p = doc.dom.createElement("p");
                p.textContent = body[i] ?? "";
                div.appendChild(p);
            }
            doc.content.appendChild(div);

            return doc.dom;
        });
    }

    override findContent(dom: Document) {
        return dom.getElementById("content");
    }

    override async getChapterUrls(dom: Document) {
        let jsonUrl = dom.baseURI.replace("pagestage", "api-pagestage");
        return this.wrapFetch<KakaoNovelResponse>(jsonUrl)
            .then((jsonResponse) => {
                const json = jsonResponse.json;

                jsonUrl =
                    dom.baseURI.replace("pagestage", "api-pagestage") +
                    "/episodes?size=" +
                    json.publishedEpisodeCount +
                    "&sort=publishedAt,id,asc";
                return this.wrapFetch<KakaoEpisodesResponse>(jsonUrl);
            })
            .then((jsonResponse) => {
                const json = jsonResponse.json;

                const chapterList = [];
                for (const chapter of json.content) {
                    const url =
                        dom.baseURI.replace("pagestage", "api-pagestage") +
                        "/episodes/" +
                        chapter.id;
                    const chapterInfo = {
                        sourceUrl: url,
                        title: chapter.title,
                        newArc: null,
                    };
                    chapterList.push(chapterInfo);
                }

                return chapterList;
            });
    }

    // extractAuthor
    override extractAuthor(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("[property='article:author']")?.content ?? null;
    }
    // extractSubject
    override extractSubject(dom: Document) {
        return (
            dom.querySelector<HTMLMetaElement>("[name='tiara-pageMeta-category']")?.content ?? null
        );
    }
    // extractDescription
    override extractDescription(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("[property='og:description']")?.content ?? null;
    }
    // findChapterTitle
    override findChapterTitle(dom: Document) {
        return dom.getElementById("title");
    }

    // findCoverImageUrl
    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLMetaElement>("[property='og:image']")?.content ?? null;
    }
}
