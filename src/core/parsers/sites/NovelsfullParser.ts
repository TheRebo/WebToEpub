import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelsfullChapterListResponse {
    data: string;
}

interface NovelsfullChapterItem {
    name: string;
    slug: string;
}

parserFactory.register("novelsfull.com", () => new NovelsfullParser());

export class NovelsfullParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const baseUrl = new URL(dom.baseURI);
        const restUrl = this.chaptersRestUrl(baseUrl);
        const json = (await HttpClient.fetchJson<NovelsfullChapterListResponse>(restUrl)).json;
        return this.jsonToChapters(json, baseUrl);
    }

    jsonToChapters(json: NovelsfullChapterListResponse, baseUrl: URL) {
        const cleartext = this.decrypt(json.data);
        const elements = JSON.parse(this._utf8_decode(cleartext)) as NovelsfullChapterItem[];
        return elements.map((item) => this.itemToChapter(item, baseUrl));
    }

    decrypt(cyphertext: string) {
        const _keyStr = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
        let d = "",
            c = 0;
        for (cyphertext = cyphertext.replace(/[^A-Za-z0-9=+/]/g, ""); c < cyphertext.length; ) {
            const n0 = _keyStr.indexOf(cyphertext.charAt(c++));
            const n1 = _keyStr.indexOf(cyphertext.charAt(c++));
            const n2 = _keyStr.indexOf(cyphertext.charAt(c++));
            const n3 = _keyStr.indexOf(cyphertext.charAt(c++));
            d += String.fromCharCode((n0 << 2) | (n1 >> 4));
            if (n2 !== 64) {
                d += String.fromCharCode(((15 & n1) << 4) | (n2 >> 2));
            }
            if (n3 !== 64) {
                d += String.fromCharCode(((3 & n2) << 6) | n3);
            }
        }
        return d;
    }

    _utf8_decode(text: string) {
        let t = "";
        let a = 0;
        let r = 0;
        while (a < text.length) {
            r = text.charCodeAt(a);
            if (r < 128) {
                t += String.fromCharCode(r);
                ++a;
            } else if (r > 191 && r < 224) {
                t += String.fromCharCode(((31 & r) << 6) | (63 & text.charCodeAt(a + 1)));
                a += 2;
            } else {
                t += String.fromCharCode(
                    ((15 & r) << 12) |
                        ((63 & text.charCodeAt(a + 1)) << 6) |
                        (63 & text.charCodeAt(a + 2)),
                );
                a += 3;
            }
        }
        return t;
    }

    chaptersRestUrl(url: URL) {
        const tail = url.pathname.split("/").pop();
        return "https://api.novelsfull.com/api/book/chapter-list/" + tail;
    }

    itemToChapter(item: NovelsfullChapterItem, baseUrl: URL) {
        return {
            title: item.name,
            sourceUrl: baseUrl.href + "/" + item.slug,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("article");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a[itemprop='author']");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "header:nth-of-type(2)");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div[itemprop='description']")];
    }
}
