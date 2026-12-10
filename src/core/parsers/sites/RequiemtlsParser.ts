import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { FontInfo } from "../epub-items";

parserFactory.register("requiemtls.com", () => new RequiemtlsParser());

export class RequiemtlsParser extends Parser {
    usedfonts: Set<string>;

    constructor() {
        super();
        this.usedfonts = new Set();
    }

    override onStartCollecting() {
        this.usedfonts = new Set();
    }

    override async getChapterUrls(dom: Document) {
        const table = [...dom.querySelectorAll<HTMLAnchorElement>("div.eplisterfull a")];
        const chapters = table.map((a) => ({
            sourceUrl: a.href,
            title:
                (a.querySelector(".epl-num")?.textContent ?? "") +
                " " +
                (a.querySelector(".epl-title")?.textContent ?? ""),
        }));
        return chapters.reverse();
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.info-content .genxed a")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.entry-content")?.textContent.trim() ?? "";
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>("div.thumbook img.ts-post-image")?.src ?? null;
    }

    override async fetchChapter(url: string) {
        const site = (await HttpClient.wrapFetch(url)).responseXML;
        return this.buildChapter(site, url);
    }

    async buildChapter(dom: Document, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = dom.querySelector(".entry-title")?.textContent ?? "";
        newDoc.content.appendChild(title);
        const divret = newDoc.dom.createElement("div");
        const content = dom.querySelector(".entry-content");

        if (content) {
            for (const n of [...content.childNodes]) {
                const imported = newDoc.dom.importNode(n, true);
                divret.appendChild(imported);
            }

            // match the font token safely; construct RegExp from string to allow flags
            const regex = new RegExp('requiem_.*?_.*?(,|")', "s");
            const outer = content.outerHTML;
            const fontMatch = outer.match(regex);
            if (fontMatch && fontMatch[0]) {
                const font = fontMatch[0]
                    .replaceAll("\n", "")
                    .replaceAll("'", "")
                    .replaceAll(" ", "")
                    .slice(0, -1);
                divret.style.fontFamily = font;
                if (!this.usedfonts.has(font)) {
                    this.usedfonts.add(font);
                    try {
                        const xhr = await HttpClient.wrapFetch(
                            "https://requiemtls.com/wp-content/themes/lightnovel/fonts/updated/" +
                                font +
                                ".ttf",
                        );
                        const newfont = new FontInfo(font + ".ttf");
                        newfont.arraybuffer = xhr.arrayBuffer ?? null;
                        this.imageCollector.imagesToPack.push(newfont);
                    } catch (_error) {
                        //
                    }
                }
            }
        }
        newDoc.content.appendChild(divret);
        return newDoc.dom;
    }
}
