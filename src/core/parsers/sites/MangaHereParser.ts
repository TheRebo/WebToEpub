import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { ErrorLog } from "../runtime";

/*
  Parses Manga
*/

parserFactory.register("www.mangahere.cc", () => new MangaHereParser());

export class MangaHereParser extends Parser {
    static chatperIdPrefix = /var\s*chapterid\s*=\s*/;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div#chapterlist li a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    convertSelectToImgTagsToFollow(dom: Document, content: Element, select: HTMLSelectElement) {
        const options = Array.from(select.querySelectorAll("option"));
        for (const option of options.filter((o) => !o.value.includes("featured"))) {
            const img = dom.createElement("img");
            img.src = option.value;
            content.appendChild(img);
        }

        // first image in list is current page, so replace with image URL
        // to skip fetching this page again
        const firstImg = this.imageCollector.selectImageUrlFromImagePage(dom);
        const firstImgEl = content.querySelector("img");
        if (firstImgEl !== null && firstImg !== null) {
            firstImgEl.src = firstImg;
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.detail-info-cover");
    }

    override async fetchChapter(url: string) {
        // need to open chapter in tab so cookies are loaded
        const tabToClose = await util.createChapterTab(url);
        await util.sleep(5000);
        await MangaHereParser.closeChapterTab(tabToClose);
        const xhr = await HttpClient.wrapFetch(url);
        const newDoc = Parser.makeEmptyDocForContent(url);
        const jsonUrls = MangaHereParser.makeImgJsonUrls(url, xhr.responseXML);
        const imgUrls = MangaHereParser.extractImgUrlsFromDom(xhr.responseXML);
        if (jsonUrls.length <= imgUrls.length) {
            MangaHereParser.addImgsToNewDoc(newDoc, imgUrls, new Set());
            return newDoc.dom;
        }
        return MangaHereParser.buildPageWithImageTags(jsonUrls, new Set(), newDoc, "");
    }

    static extractImgUrlsFromDom(dom: Document) {
        const script = [...dom.querySelectorAll("script")]
            .filter((s) => s.innerHTML.includes("al(function(p,a,c,k,e,d){"))
            .map((s) => s.innerHTML);

        const firstScript = script[0];
        return script.length === 1 && firstScript !== undefined
            ? MangaHereParser.decryptChapterFun(firstScript, "")
            : [];
    }

    static closeChapterTab(tabId: number): Promise<void> {
        if (tabId < 0) {
            return Promise.resolve();
        }
        return new Promise<void>(function (resolve) {
            chrome.tabs.remove(tabId, () => resolve());
        });
    }

    static async buildPageWithImageTags(
        jsonUrls: string[],
        imgUrls: Set<string>,
        newDoc: { dom: Document; content: Element },
        err: string,
    ): Promise<Document> {
        if (!util.isNullOrEmpty(err)) {
            ErrorLog.log(err);
            return newDoc.dom;
        }
        if (jsonUrls.length <= imgUrls.size) {
            return newDoc.dom;
        }
        const tocUrl = jsonUrls[imgUrls.size];
        if (tocUrl === undefined) {
            return newDoc.dom;
        }
        const js = await HttpClient.fetchText(tocUrl);
        err = MangaHereParser.responseToImg(newDoc, js, tocUrl, imgUrls);
        return MangaHereParser.buildPageWithImageTags(jsonUrls, imgUrls, newDoc, err);
    }

    static makeImgJsonUrls(url: string, dom: Document) {
        const script = [...dom.querySelectorAll("script")]
            .filter(MangaHereParser.isWantedScriptElement)
            .map((s) => s.innerHTML);

        const firstScript = script[0] ?? "";
        const chapterId = util.extractSubstring(firstScript, MangaHereParser.chatperIdPrefix, ";");
        const imageCount = parseInt(
            util.extractSubstring(firstScript, /var\s*imagecount\s*=\s*/, ";"),
        );

        const index = url.lastIndexOf("/");
        const root = url.substring(0, index + 1);
        const urls: string[] = [];
        for (let i = 1; i <= imageCount; ++i) {
            urls.push(`${root}chapterfun.ashx?cid=${chapterId}&page=${i}`);
        }
        return urls;
    }

    static isWantedScriptElement(script: Element) {
        const match = script.innerHTML.match(MangaHereParser.chatperIdPrefix);
        return match !== null;
    }

    static responseToImg(
        newDoc: { dom: Document; content: Element },
        js: string,
        tocUrl: string,
        imgUrls: Set<string>,
    ) {
        if (util.isNullOrEmpty(js)) {
            return `No response for URL ${tocUrl}\r\n`;
        } else {
            const urls = MangaHereParser.decryptChapterFun(js);
            MangaHereParser.addImgsToNewDoc(newDoc, urls, imgUrls);
            return "";
        }
    }

    static addImgsToNewDoc(
        newDoc: { dom: Document; content: Element },
        urls: string[],
        imgUrls: Set<string>,
    ) {
        for (const u of urls) {
            if (!imgUrls.has(u)) {
                imgUrls.add(u);
                const img = newDoc.dom.createElement("img");
                img.src = u;
                newDoc.content.appendChild(img);
            }
        }
    }

    static decryptChapterFun(js: string, prefix?: string) {
        const d = MangaHereParser.extractDataFromjs(js);
        const clearText = MangaHereParser.decrypt(d[0], d[1], d[2], d[3].split("|"));
        return MangaHereParser.extractFilenameFromClearText(clearText, prefix);
    }

    static extractDataFromjs(js: string): [string, number, number, string] {
        let text = util.extractSubstring(js, "return p;}('", ".split(");
        text = text.replace(/"/g, '\\"').replace(/'/g, '"');
        return JSON.parse('["' + text + "]") as [string, number, number, string];
    }

    static extractFilenameFromClearText(clearText: string, prefix?: string) {
        if (prefix === undefined) {
            prefix = util.extractSubstring(clearText, '"', '"');
        }
        if (!clearText.includes("[") || !clearText.includes("]")) {
            return [];
        }
        const urls = util.extractSubstring(clearText, "[", "]").split(",");
        return urls.map((u) => "http:" + prefix + u.replace(/"/g, ""));
    }

    // extracted from MangaHere (and deobfuscated)
    static decrypt(p: string, max: number, len: number, fragments: string[]) {
        const makeKey = function (index: number): string {
            return (
                (index < max ? "" : makeKey(parseInt(String(index / max)))) +
                ((index = index % max) > 35 ? String.fromCharCode(index + 29) : index.toString(36))
            );
        };
        const replacements: Record<string, string> = {};
        while (len--) {
            const key = makeKey(len);
            replacements[key] = fragments[len] || key;
        }
        const replacerFunction = (key: string) => replacements[key] ?? key;
        p = p.replace(new RegExp("\\b\\w+\\b", "g"), replacerFunction);
        return p;
    }
}
