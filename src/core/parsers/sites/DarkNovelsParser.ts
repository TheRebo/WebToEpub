import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient, type WrappedResponse } from "../http-client";
import { parserFactory } from "../registry";
import type { FileEntry } from "@zip.js/zip.js";

parserFactory.register("dark-novels.ru", () => new DarkNovelsParser());

export class DarkNovelsParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("tr.chapter a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
        return Promise.resolve(chapters);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-info-container h2");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-cover-container");
    }

    override async fetchChapter(url: string) {
        const fetchUrl = "https://api.dark-novels.ru/v1/books/chapter/";
        const formData = DarkNovelsParser.convertUrlToForm(url);
        const options = {
            method: "POST",
            credentials: "include" as const,
            body: formData,
        };
        const xhr = await HttpClient.wrapFetch(fetchUrl, { fetchOptions: options });
        return DarkNovelsParser.buildContentHtml(xhr, fetchUrl);
    }

    static convertUrlToForm(url: string) {
        const pathName = new URL(url).pathname
            .split("/")
            .filter((p) => p !== null)
            .reverse();
        const formData = new FormData();
        formData.append("b", pathName[1] ?? "");
        formData.append("f", "html");
        formData.append("c", pathName[0] ?? "");
        return formData;
    }

    static async buildContentHtml(xhr: WrappedResponse, fetchUrl: string) {
        const newDoc = Parser.makeEmptyDocForContent(fetchUrl);
        const rawContent = await DarkNovelsParser.getStringFromZip(xhr.arrayBuffer);
        const text = '<div id="raw">' + rawContent + "</div>";
        const rawDom = util.sanitize(text);
        const content = rawDom.querySelector("div#raw");
        if (content) {
            newDoc.content.appendChild(content);
        }
        return newDoc.dom;
    }

    static async getStringFromZip(arrayBuffer: ArrayBuffer | undefined) {
        if (!arrayBuffer) {
            return null;
        }
        const zip = await import("@zip.js/zip.js");
        let theFile: string | null = null;
        const zipreader = new zip.Uint8ArrayReader(new Uint8Array(arrayBuffer));
        const Zip = new zip.ZipReader(zipreader, { useWebWorkers: false });
        try {
            const ZipContent = (await Zip.getEntries()).filter(
                (a): a is FileEntry => a.directory === false,
            );
            for (const element of ZipContent) {
                theFile = await element.getData(new zip.TextWriter());
            }
            return theFile;
        } finally {
            await Zip.close();
        }
        /* old implementation
        let zip = await new JSZip().loadAsync(arrayBuffer);
        let theFile = null;
        zip.forEach(function (relativePath, file) {
            if (!file.dir) {
                // can't call file.async() in here, because it's async
                theFile = file;
            }
        });
        return theFile.async("text");
        */
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.description")];
    }
}
