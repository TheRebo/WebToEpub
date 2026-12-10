import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("qinxiaoshuo.com", () => new QinxiaoshuoParser());

export class QinxiaoshuoParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("div.chapters a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
        return Promise.resolve(chapters);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter_content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book_name")?.textContent ?? null;
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.info a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override extractLanguage() {
        return "cn";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book_info");
    }

    override fetchChapter(url: string) {
        return HttpClient.wrapFetch(url).then(function (xhr) {
            const finalDom = xhr.responseXML;
            const fetchedUrls = new Set<string>();
            fetchedUrls.add(url);
            fetchedUrls.add(url + "?xiaoshuo=1");
            const nextUrl = QinxiaoshuoParser.urlOfNextPageOfChapter(finalDom, fetchedUrls);
            return QinxiaoshuoParser.fetchPagesOfChapter(finalDom, fetchedUrls, nextUrl);
        });
    }

    static fetchPagesOfChapter(
        finalDom: Document,
        fetchedUrls: Set<string>,
        url: string | null,
    ): Promise<Document> {
        if (url === null) {
            return Promise.resolve(finalDom);
        } else {
            return HttpClient.wrapFetch(url).then(function (xhr) {
                fetchedUrls.add(url);
                QinxiaoshuoParser.copyContentNodes(finalDom, xhr.responseXML);
                const nextUrl = QinxiaoshuoParser.urlOfNextPageOfChapter(
                    xhr.responseXML,
                    fetchedUrls,
                );
                return QinxiaoshuoParser.fetchPagesOfChapter(finalDom, fetchedUrls, nextUrl);
            });
        }
    }

    static urlOfNextPageOfChapter(dom: Document, fetchedUrls: Set<string>): string | null {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("div.buttons a")].filter((link) =>
            QinxiaoshuoParser.isPossibleNextPage(link, fetchedUrls),
        );
        return links[0]?.href ?? null;
    }

    static isPossibleNextPage(link: HTMLAnchorElement, fetchedUrls: Set<string>) {
        const url = new URL(link.href);
        const xiaoshuo = url.searchParams.get("xiaoshuo");
        return xiaoshuo !== null && !fetchedUrls.has(link.href);
    }

    static copyContentNodes(copyTo: Document, copyFrom: Document) {
        const parser = new QinxiaoshuoParser();
        const toElement = parser.findContent(copyTo);
        const fromElement = parser.findContent(copyFrom);
        if (!toElement || !fromElement) {
            return;
        }
        const newDiv = copyTo.createElement("div");
        toElement.appendChild(newDiv);
        for (const n of fromElement.childNodes) {
            const c = copyTo.importNode(n);
            newDiv.appendChild(c);
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [
            ...dom.querySelectorAll(
                ".book_info .info, .book_info .book_name, .book_info .book_intro",
            ),
        ];
    }
}
