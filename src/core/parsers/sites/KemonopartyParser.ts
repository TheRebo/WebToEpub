import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerRule(
    (_url: string, dom: Document) => KemonopartyParser.isKemono(dom),
    () => new KemonopartyParser(),
);

interface KemonoAttachment {
    server: string;
    path: string;
    name: string;
}

interface KemonoPreview {
    type: string;
    server: string;
    path: string;
}

interface KemonoPostResponse {
    post: {
        title: string;
        content: string;
    };
    attachments?: KemonoAttachment[];
    previews?: KemonoPreview[];
}

interface KemonoPostSummary {
    service: string;
    user: string;
    id: string;
    title: string;
}

interface KemonoProfileResponse {
    post_count?: number;
}

export class KemonopartyParser extends Parser {
    constructor() {
        super();
    }

    static isKemono(dom: Document): number {
        const baseurl = new URL(dom.baseURI);
        return baseurl.hostname.split(".")[0] === "kemono" ? 1 : 0;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let chapters: Chapter[] = [];
        const urlsOfTocPages = await this.getUrlsOfTocPages(dom);
        const baseUrl = new URL(dom.baseURI);
        baseUrl.searchParams.delete("tag");
        for (const url of urlsOfTocPages) {
            await this.rateLimitDelay();
            const json = await this.fetchJson<KemonoPostSummary[]>(url);
            const partialList = this.extractPartialChapterList(json, baseUrl);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
            if (partialList.length === 0) {
                break;
            }
        }
        return chapters.reverse();
    }

    override async fetchChapter(url: string) {
        const jsonUrl = new URL(url);
        jsonUrl.pathname = "/api/v1" + jsonUrl.pathname;
        const json = await this.fetchJson<KemonoPostResponse>(jsonUrl.href);
        return this.buildChapter(json, url);
    }

    buildChapter(json: KemonoPostResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const header = newDoc.dom.createElement("h1");
        newDoc.content.appendChild(header);
        header.textContent = json.post.title;
        const attachments = json.attachments;
        if (attachments && attachments.length > 0) {
            const attachHeader = newDoc.dom.createElement("h2");
            newDoc.content.appendChild(attachHeader);
            attachHeader.textContent = "Attachments";
            for (const att of attachments) {
                const link = newDoc.dom.createElement("a");
                link.href = att.server + "/data" + att.path;
                link.textContent = att.name;
                newDoc.content.appendChild(link);
                newDoc.content.appendChild(newDoc.dom.createElement("br"));
            }
        }
        const content = util.sanitize(json.post.content);
        util.moveChildElements(content.body, newDoc.content);
        this.copyImagesIntoContent(newDoc.dom);
        this.addFileImages(json, newDoc);
        return newDoc.dom;
    }

    override findCoverImageUrl(dom: Document) {
        const cover = dom.querySelector<HTMLImageElement>(".user-header__avatar img");
        return cover?.src ?? null;
    }

    async getUrlsOfTocPages(dom: Document) {
        const baseurl = new URL(dom.baseURI);
        const urlbuilder = new URL(dom.baseURI);

        for (const [key] of baseurl.searchParams.entries()) {
            urlbuilder.searchParams.delete(key);
        }
        const regex = new RegExp("/?$");
        urlbuilder.href = urlbuilder.href
            .replace(`https://${baseurl.hostname}`, `https://${baseurl.hostname}/api/v1`)
            .replace(regex, "/posts");

        for (const [key, value] of baseurl.searchParams.entries()) {
            urlbuilder.searchParams.set(key, value);
        }
        urlbuilder.searchParams.set("o", "0");
        const lastPageOffset = await this.getLastPageOffset(dom, urlbuilder);
        const urls = [];
        for (let i = 0; i <= lastPageOffset; i += 50) {
            urlbuilder.searchParams.set("o", String(i));
            urls.push(urlbuilder.href);
        }
        return urls;
    }

    async getLastPageOffset(dom: Document, urlbuilder: URL): Promise<number> {
        const anchors = [...dom.querySelectorAll<HTMLAnchorElement>("#paginator-top a")];
        const offsets = anchors
            .map((item) => (item.href ? new URL(item.href).searchParams.get("o") : null))
            .filter((item): item is string => item !== null)
            .map((item) => parseInt(item, 10))
            .filter((item) => !Number.isNaN(item));
        return 0 < offsets.length
            ? Math.max(...offsets)
            : ((await this.getLastPageOffsetAlternative(urlbuilder)) ?? 0);
    }

    async getLastPageOffsetAlternative(urlbuilder: URL): Promise<number | undefined> {
        const regex1 = new RegExp("/posts?.+");
        const profile = await this.fetchJson<KemonoProfileResponse>(
            urlbuilder.href.replace(regex1, "/profile"),
        );
        return profile?.post_count;
    }

    async fetchJson<T = unknown>(url: string): Promise<T> {
        const options = {
            headers: {
                Accept: "text/css",
            },
        };
        return (await HttpClient.fetchJson<T>(url, options)).json;
    }

    extractPartialChapterList(data: KemonoPostSummary[], baseUrl: URL) {
        const buildUrl = (row: KemonoPostSummary) => {
            baseUrl.pathname = `/${row.service}/user/${row.user}/post/${row.id}`;
            return baseUrl.href;
        };
        try {
            return data.map((row) => ({
                sourceUrl: buildUrl(row),
                title: row.title,
            }));
        } catch (_e) {
            return [];
        }
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    copyImagesIntoContent(dom: Document) {
        const content = this.findContent(dom);
        if (!content) {
            return;
        }
        const images = [
            ...dom.querySelectorAll("div.post__files div.post__thumbnail figure a img"),
        ];
        for (const img of images) {
            content.append(img);
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    addFileImages(json: KemonoPostResponse, newDoc: { dom: Document; content: Element }) {
        const images = json?.previews?.filter((p) => p.type === "thumbnail");
        if (!images || images.length === 0) {
            return;
        }
        const filesheader = newDoc.dom.createElement("h2");
        newDoc.content.appendChild(filesheader);
        filesheader.textContent = "Files";
        for (const i of images) {
            const img = newDoc.dom.createElement("img");
            img.src = i.server + "/data" + i.path;
            newDoc.content.append(img);
        }
    }
}
