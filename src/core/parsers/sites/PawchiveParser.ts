import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerRule(
    (_url: string, dom: Document) => (PawchiveParser.isPawchive(dom) ? 1 : 0),
    () => new PawchiveParser(),
);

interface PawchiveFile {
    name: string;
    path: string;
    server?: string;
}

interface PawchivePost {
    title: string;
    content: string;
    file?: PawchiveFile;
    attachments: PawchiveFile[];
}

export class PawchiveParser extends Parser {
    static isPawchive(dom: Document) {
        const baseUrl = new URL(dom.baseURI);
        return baseUrl.hostname.split(".")[0] === "pawchive";
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const firstUrl = new URL(dom.baseURI);
        firstUrl.searchParams.set("o", "0");
        const firstHtml = (await HttpClient.wrapFetch(firstUrl.href)).responseXML;

        const baseUrl = new URL(firstHtml.baseURI);
        baseUrl.searchParams.delete("o");
        let nextTocIndex = 50;
        const numChapters = this.getLastPageOffset(firstHtml);
        const nextTocPageUrl = function (
            _dom: Document,
            chapters?: Chapter[],
            lastFetch?: Chapter[],
        ): string | null {
            baseUrl.searchParams.set("o", String(nextTocIndex));
            nextTocIndex = nextTocIndex + 50;
            return (chapters?.length ?? 0) <= numChapters &&
                nextTocIndex <= numChapters + 50 &&
                0 < (lastFetch?.length ?? 0)
                ? `${baseUrl.href}`
                : null;
        };
        const chapters = (
            await this.walkTocPages(
                firstHtml,
                PawchiveParser.getChapterUrlsFromTocPage,
                nextTocPageUrl,
                chapterUrlsUI,
            )
        ).reverse();
        return chapters;
    }

    static getChapterUrlsFromTocPage(dom: Document) {
        if (dom == null) {
            return [];
        }
        const baseurl = new URL(dom.baseURI);
        const urlbuilder = new URL(dom.baseURI);

        for (const [key] of baseurl.searchParams.entries()) {
            urlbuilder.searchParams.delete(key);
        }
        const regex = new RegExp("/$");
        urlbuilder.pathname = urlbuilder.pathname.replace(regex, "");
        let links = [...dom.querySelectorAll<HTMLAnchorElement>("article a")];
        links = links.filter((a) => a.href.includes(urlbuilder.href + "/post"));
        return links.map((a) => ({
            sourceUrl: a.href,
            title: a.querySelector("header")?.textContent.trim() ?? "",
        }));
    }

    override async fetchChapter(url: string) {
        const jsonUrl = new URL(url);
        jsonUrl.pathname = "/api/v1" + jsonUrl.pathname;

        const post = await this.fetchJson<PawchivePost>(jsonUrl.href);
        return this.buildChapter(post, url);
    }

    buildChapter(post: PawchivePost, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);

        const header = newDoc.dom.createElement("h1");
        header.textContent = post.title;
        newDoc.content.appendChild(header);

        const content = util.sanitize(this.escapeUnknownTags(post.content));
        util.moveChildElements(content.body, newDoc.content);

        // A post can carry a single file of its own, separate from its
        // attachments. It holds the actual artwork of many of these posts.
        const file = post.file;
        if (file?.name != null) {
            const fileHeader = newDoc.dom.createElement("h2");
            fileHeader.textContent = "File";
            newDoc.content.appendChild(fileHeader);
            this.appendFile(newDoc, file);
        }

        const attachments = post.attachments;
        if (attachments.length > 0) {
            const attachHeader = newDoc.dom.createElement("h2");
            attachHeader.textContent = "Attachments";
            newDoc.content.appendChild(attachHeader);

            for (const att of attachments) {
                this.appendFile(newDoc, att);
            }
        }

        return newDoc.dom;
    }

    /**
     * Add a file to the chapter.
     *
     * An image is linked to the full-size copy, so that a reader who wants
     * the original can follow the link; the image itself is the thumbnail,
     * because that is what the site serves at a known size.
     */
    appendFile(newDoc: { dom: Document; content: Element }, att: PawchiveFile) {
        if (this.isImageFileName(att.name)) {
            const img = newDoc.dom.createElement("img");
            img.src = this.buildImageUrl(att.path);
            img.alt = att.name;
            const fullImageUrl = att.server ? att.server + "/data" + att.path : null;
            if (fullImageUrl !== null) {
                const link = newDoc.dom.createElement("a");
                link.href = fullImageUrl;
                link.appendChild(img);
                newDoc.content.appendChild(link);
            } else {
                newDoc.content.appendChild(img);
            }
        } else {
            const link = newDoc.dom.createElement("a");
            link.href = this.buildFileUrl(att.path);
            link.textContent = att.name;
            newDoc.content.appendChild(link);
            newDoc.content.appendChild(newDoc.dom.createElement("br"));
        }
    }

    escapeUnknownTags(html: string): string {
        return html.replace(/<([^<>]+)>/g, (match: string, inner: string) => {
            const candidate = inner.trim();
            if (
                candidate.startsWith("!--") ||
                /^!doctype\b/i.test(candidate) ||
                candidate.startsWith("?")
            ) {
                return match;
            }
            const tag = candidate.match(/^\/?\s*([A-Za-z][\w:-]*)/);
            if (tag !== null && tag[1] && this.isKnownHtmlTag(tag[1])) {
                return match;
            }
            return `&lt;${inner}&gt;`;
        });
    }

    isKnownHtmlTag(tagName: string) {
        const element = document.createElement(tagName);
        return element.constructor.name !== "HTMLUnknownElement";
    }

    buildImageUrl(path: string) {
        return new URL("/thumbnail/data" + this.normalizePath(path), "https://img.pawchive.pw")
            .href;
    }

    buildFileUrl(path: string) {
        return new URL("/data" + this.normalizePath(path), "https://pawchive.pw").href;
    }

    normalizePath(path: string) {
        return path.startsWith("/") ? path : "/" + path;
    }

    isImageFileName(name: string) {
        name = name.toLowerCase();

        return (
            name.endsWith(".jpg") ||
            name.endsWith(".jpeg") ||
            name.endsWith(".png") ||
            name.endsWith(".gif") ||
            name.endsWith(".webp") ||
            name.endsWith(".bmp") ||
            name.endsWith(".svg")
        );
    }

    override findCoverImageUrl(dom: Document) {
        const cover = dom.querySelector<HTMLImageElement>(".user-header__avatar img");
        return cover?.src ?? null;
    }

    getLastPageOffset(dom: Document) {
        const offsets = [...dom.querySelectorAll<HTMLAnchorElement>("#paginator-top a")]
            .map((item) => new URL(item.href).searchParams.get("o"))
            .filter((item) => item !== null)
            .map((item) => parseInt(item, 10))
            .filter((item) => !Number.isNaN(item));

        return offsets.length > 0 ? Math.max(...offsets) : 0;
    }

    async fetchJson<T = unknown>(url: string): Promise<T> {
        const options = {
            headers: {
                Accept: "*/*",
            },
        };

        return (await HttpClient.fetchJson<T>(url, options)).json;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }
}
