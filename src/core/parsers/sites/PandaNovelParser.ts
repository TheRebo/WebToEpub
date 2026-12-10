import { Parser, NULL_TOC_PROGRESS, type TocProgress, type WebPage, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("panda-novel.com", () => new PandaNovelParser());
parserFactory.register("pandasnovel.com", () => new PandaNovelParser());
parserFactory.register("www.lightsnovel.com", () => new PandaNovelParser());

interface PandaNovelChapterItem {
    chapterUrl: string;
    name: string;
}

interface PandaNovelTocResponse {
    data: {
        list: PandaNovelChapterItem[];
    };
}

export class PandaNovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let chapters: Chapter[] = [];
        const urlsOfTocPages = PandaNovelParser.getUrlsOfTocPages(dom);
        const baseUrl = new URL(dom.baseURI).origin;
        for (const url of urlsOfTocPages) {
            await this.rateLimitDelay();
            const jsonContent = (await HttpClient.fetchJson<PandaNovelTocResponse>(url)).json;
            const partialList = PandaNovelParser.extractPartialChapterList(
                jsonContent.data.list,
                baseUrl,
            );
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    static getUrlsOfTocPages(dom: Document) {
        const pageIds = [...dom.querySelectorAll<HTMLAnchorElement>("ul.pagination li a")]
            .filter((a) => a.text)
            .map((a) => parseInt(a.text.trim()));
        pageIds.concat(1);
        const maxPage = Math.max(...pageIds);
        const baseUrl = new URL(dom.baseURI).origin;
        const bookId = parseInt(dom.baseURI.split("-").pop() ?? "0");
        const urls = [];
        for (let i = 1; i <= maxPage; ++i) {
            urls.push(baseUrl + "/api/book/chapters/" + bookId + "/" + i);
        }
        return urls;
    }

    static extractPartialChapterList(jsonContent: PandaNovelChapterItem[], baseUrl: string) {
        return jsonContent.map((data) => ({
            sourceUrl: baseUrl + data.chapterUrl,
            title: data.name.trim(),
        }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("#novelArticle2");
    }

    override customRawDomToContentStep(webPage: WebPage, content: Element) {
        let html = this.getRealContent(webPage, content);
        html = html
            .replaceAll(/<br><br>|<\/p><p>/g, "</p>\n<p>")
            .replaceAll(/(?<!\n)<p>/g, "\n<p>");
        util.parseHtmlAndInsertIntoContent(html, content);
        util.removeChildElementsMatchingSelector(content, "ins");
    }

    getRealContent(webPage: WebPage, content: Element) {
        const startString = "_pageParameter['contents'] =";
        const scriptElement = [...(webPage.rawDom?.querySelectorAll("script") ?? [])]
            .map((s) => s.textContent.trim())
            .filter((s) => s.includes(startString));
        if (0 === scriptElement.length) {
            return "\n<p>" + content.innerHTML + "</p>";
        }
        let temp = scriptElement[0] ?? "";
        const start = temp.indexOf('"');
        const end = temp.lastIndexOf('"');
        temp = this.addMissingPTag(temp.substring(start + 1, end));
        temp = '{"a": "' + temp + '"}';
        const temp2 = JSON.parse(temp) as { a: string };
        return temp2.a;
    }

    addMissingPTag(html: string) {
        const addStartTag = (s: string) => (s.trim().startsWith("<p>") ? s : "<p>" + s);
        const paragraphs = html.split("<\\/p>").map(addStartTag);
        return paragraphs.join("<\\/p>");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-desc h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".novel-content h2");
    }

    override extractAuthor(dom: Document) {
        //Note: In "a[href*='/author']" forward slash is required
        const authorLabel = [...dom.querySelectorAll(".novel-desc a[href*='/author']")].map((x) =>
            x.textContent.trim(),
        );
        return authorLabel.length === 0 ? super.extractAuthor(dom) : authorLabel.join(", ");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".novel-ins, sub");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return (
            dom.querySelector<HTMLElement>(".novel-cover [style*=background-image]")?.dataset.src ??
            null
        );
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [dom.querySelector(".details-section dd")];
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".details-tags li")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }
}
