import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelarrowChapterItem {
    chapter_name: string;
    chapter_id: string | number;
}

interface NovelarrowChapterListJson {
    items: NovelarrowChapterItem[];
}

parserFactory.register("novelarrow.com", () => new NovelarrowParser());

export class NovelarrowParser extends Parser {
    // When initially open ToC page, is pre-loaded with up to 30 chapters
    static InitialChapterListMaxLength = 30;

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapters = [
            ...dom.querySelectorAll<HTMLAnchorElement>(".jsx-6d23f35167deb67d.space-y-6 a"),
        ]
            .map((a) => ({
                sourceUrl: a.href,
                title: a.querySelector("span.hidden")?.textContent ?? "",
            }))
            .reverse();

        if (NovelarrowParser.InitialChapterListMaxLength < chapters.length) {
            return chapters;
        }
        return this.fetchChapterListViaRest(dom);
    }

    async fetchChapterListViaRest(dom: Document) {
        const root = dom.baseURI.replace("/novel/", "/chapter/") + "/";
        const restUrl = dom.baseURI.replace("/novel/", "/api-web/novels/") + "/chapters?sort=asc";
        const json = (await HttpClient.fetchJson<NovelarrowChapterListJson>(restUrl)).json;
        return json.items.map((i) => ({
            title: i.chapter_name,
            sourceUrl: root + i.chapter_id,
        }));
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector<HTMLElement>("a[href*='/author/']");
        return author === null ? super.extractAuthor(dom) : author.innerText;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel-cover-frame");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.locateContent(webPageDom).trim();
        const title = this.contentHasTitle(content)
            ? ""
            : `<h1>${this.getChapterTitleFromHead(webPageDom)}</h1>`;
        const doc = util.sanitize(
            `<div class='${Parser.WEB_TO_EPUB_CLASS_NAME}'>${title}${content}</div>`,
        );
        const node = doc.querySelector("." + Parser.WEB_TO_EPUB_CLASS_NAME);
        if (node) {
            webPageDom.body.appendChild(node);
        }
    }

    locateContent(webPageDom: Document) {
        for (const script of webPageDom.querySelectorAll("script")) {
            const text = script.textContent;
            if (text.includes("self.__next_f.push([1,")) {
                const start = text.indexOf("[");
                const end = text.lastIndexOf("]");
                try {
                    const json = JSON.parse(text.substring(start, end + 1));
                    if (Array.isArray(json) && json[0] === 1 && typeof json[1] === "string") {
                        const content = json[1];
                        if (content.startsWith("<")) {
                            return content;
                        }
                    }
                } catch {
                    // ignore malformed JSON
                }
            }
        }
        return "";
    }

    contentHasTitle(content: string) {
        return content.startsWith("<h");
    }

    getChapterTitleFromHead(dom: Document) {
        return (
            dom.head.querySelector("meta[name='og:novel:chapter_name']")?.getAttribute("content") ??
            ""
        );
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".site-reading-copy")];
    }
}
