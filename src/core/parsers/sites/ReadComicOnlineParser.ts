import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { ErrorLog, FetchErrorHandler } from "../runtime";

parserFactory.register("readcomiconline.li", () => new ReadComicOnlineParser());

/**
 * This one kind of works,
 * There are issues with site's anti-copy stuff.
 * Usually need to open a first page of chapter before rest will work.
 * Also, sometimes pages return a CAPTCHA
 */
interface RetryableError extends Error {
    retryAction?: () => void;
    cancelAction?: () => void;
    cancelLabel?: string;
}

export class ReadComicOnlineParser extends Parser {
    static rawDom: Document | null = null;

    constructor() {
        super();
    }

    static extractImageUrls(dom: Document) {
        const prefix = 'lstImages.push("';
        const script = [...dom.querySelectorAll("script")]
            .map((s) => s.textContent)
            .filter((s) => s.includes(prefix))[0];
        const urls: string[] = [];
        if (script == null) {
            return urls;
        }
        let index = script.indexOf(prefix);
        while (0 < index) {
            index += prefix.length;
            const suffix = script.indexOf('"', index);
            urls.push(script.substring(index, suffix));
            index = script.indexOf(prefix, suffix);
        }
        return urls;
    }

    override async getChapterUrls(dom: Document) {
        if (this.isIssuePage(dom)) {
            ReadComicOnlineParser.rawDom = dom;
            return [
                {
                    sourceUrl: dom.baseURI,
                    title: "Issue",
                    newArc: null,
                },
            ];
        }
        if (this.isComicTocPage(dom)) {
            return this.getChapterListFromComicTocPage(dom);
        }
        return this.fetchMultipleTocPages(dom);
    }

    isIssuePage(dom: Document) {
        return dom.querySelector("select#selectPage") !== null;
    }

    isComicTocPage(dom: Document) {
        const path = new URL(dom.baseURI).pathname.split("/");
        return (path[1] ?? "").toLowerCase() === "comic";
    }

    getChapterListFromComicTocPage(dom: Document) {
        const toc = dom.querySelector("table.listing");
        return util.hyperlinksToChapterList(toc).reverse();
    }

    async fetchMultipleTocPages(dom: Document) {
        let chapters: Chapter[] = [];
        const toclinks = [...dom.querySelectorAll<HTMLAnchorElement>("table.listing a")].filter(
            (l) => new URL(l.href).search === "",
        );
        for (const link of toclinks) {
            const html = await this.fetchChapter(link.href);
            if (html == null) {
                continue;
            }
            const subList = this.getChapterListFromComicTocPage(html);
            if (subList[0] != null) {
                subList[0].newArc = link.textContent.trim();
            }
            chapters = chapters.concat(subList);
        }
        return chapters;
    }

    override findContent(dom: Document) {
        let content = Parser.findConstructedContent(dom);
        if (content === null) {
            content = dom.createElement("div");
            content.className = Parser.WEB_TO_EPUB_CLASS_NAME;
            dom.body.appendChild(content);
            const imgUrls = ReadComicOnlineParser.extractImageUrls(dom);
            for (const u of imgUrls) {
                const img = dom.createElement("img");
                img.src = u;
                content.appendChild(img);
            }
        }
        return content;
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("a.bigChar");
        return title === null ? null : title.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#rightside div.barContent");
    }

    override async fetchChapter(url: string) {
        if (ReadComicOnlineParser.rawDom != null) {
            return ReadComicOnlineParser.rawDom;
        }
        let html = null;
        while (html === null) {
            html = await ReadComicOnlineParser.tryFetchChapter(url);
        }
        return html;
    }

    static async tryFetchChapter(url: string) {
        const response = await fetch(url, HttpClient.makeOptions());
        if (response.ok) {
            if (url !== response.url) {
                await ReadComicOnlineParser.doCaptchaRequest(response.url);
                return null;
            }
            const text = await response.text();
            const html = util.sanitize(text);
            util.setBaseTag(response.url, html);
            return html;
        }
        if (response.status === 503) {
            await ReadComicOnlineParser.do503Text(url);
            return null;
        }
        return null;
    }

    static async doCaptchaRequest(url: string) {
        await util.createChapterTab(url);
        const errorText =
            "Site is probably trying to get you to complete a CAPTCHA.\n" +
            " WebToEpub has tried to open a tab to url " +
            url +
            "\n" +
            " If tab has not opened, you'll need to open it.\n" +
            ' Once open, complete the CAPTCHA, close tab and click the "Retry" button above.';
        return ReadComicOnlineParser.promptUserForRetry(errorText);
    }

    static async do503Text(url: string) {
        await util.createChapterTab(url);
        const errorText =
            "Site is probably trying to run javascript to avoid DDOS.\n" +
            " WebToEpub has tried to open a tab to url " +
            url +
            "\n" +
            " If tab has not opened, you'll need to open it.\n" +
            ' Once open, wait for comic book chapter to load. then close tab and click the "Retry" button above';
        return ReadComicOnlineParser.promptUserForRetry(errorText);
    }

    static async promptUserForRetry(errorText: string) {
        const msg: RetryableError = new Error(errorText);
        const cancelLabel = FetchErrorHandler.cancelButtonText();
        return new Promise(function (resolve, reject) {
            msg.retryAction = () => resolve(true);
            msg.cancelAction = () => reject(false);
            msg.cancelLabel = cancelLabel;
            ErrorLog.showErrorMessage(msg);
        });
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector("div.barContent")];
    }
}
