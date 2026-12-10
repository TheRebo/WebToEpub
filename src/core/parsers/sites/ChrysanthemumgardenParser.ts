import type { Parser } from "../parser";
import { type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText, ErrorLog, ChapterUrlsUI } from "../runtime";
import { FontInfo } from "../epub-items";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("chrysanthemumgarden.com", () => new ChrysanthemumgardenParser());
HttpClient.blockedSites.add("chrysanthemumgarden.com");

export class ChrysanthemumgardenParser extends WordpressBaseParser {
    usedfonts: Set<string>;

    constructor() {
        super();
        this.usedfonts = new Set<string>();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override onStartCollecting() {
        this.usedfonts = new Set<string>();
    }

    override populateUIImpl() {
        {
            const el = document.getElementById("passwordRow");
            if (el) el.hidden = false;
        }
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override extractAuthor(dom: Document) {
        const prefix = "Author: ";
        const parentElement = dom.querySelector(".novel-info");
        let author = null;
        parentElement?.childNodes?.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").startsWith(prefix)) {
                author = (node.textContent ?? "").substring(prefix.length);
            }
        });
        return author ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("a.series-tag")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override async fetchChapter(url: string) {
        let newDom = (await HttpClient.wrapFetch(url)).responseXML;
        const passwordForm = ChrysanthemumgardenParser.getPasswordForm(newDom);
        if (passwordForm) {
            const formData = ChrysanthemumgardenParser.makePasswordFormData(passwordForm);
            const options = {
                method: "POST",
                credentials: "include" as const,
                body: formData,
            };
            newDom = (await HttpClient.wrapFetch(url, { fetchOptions: options })).responseXML;
        }
        return newDom;
    }

    override async fetchWebPageContent(webPage: Chapter): Promise<void> {
        ChapterUrlsUI.showDownloadState(webPage.row, ChapterUrlsUI.DOWNLOAD_STATE_SLEEPING);
        await this.rateLimitDelay();
        ChapterUrlsUI.showDownloadState(webPage.row, ChapterUrlsUI.DOWNLOAD_STATE_DOWNLOADING);
        const pageParser: Parser = webPage.parser ?? this;
        try {
            const webPageDom = await pageParser.fetchChapter(webPage.sourceUrl);
            delete webPage.error;
            webPage.rawDom = webPageDom;
            if (webPageDom == null) {
                const errorMsg = UIText.Error.errorContentNotFound(webPage.sourceUrl);
                throw new Error(errorMsg);
            }
            pageParser.preprocessRawDom(webPageDom);
            pageParser.removeUnusedElementsToReduceMemoryConsumption(webPageDom);
            const content = pageParser.findContent(webPageDom);
            if (content == null) {
                const errorMsg = UIText.Error.errorContentNotFound(webPage.sourceUrl);
                throw new Error(errorMsg);
            }
            //get fonts from content
            const regex = new RegExp('.+style="font-family: ([a-zA-Z]+);".+');
            const allnodes = [...content.querySelectorAll("span")]
                .map((a) => a.outerHTML)
                .filter((a) => a.search(regex) !== -1)
                .map((a) => a.replace(regex, "$1"));
            for (const fontName of allnodes) {
                if (!this.usedfonts.has(fontName)) {
                    this.usedfonts.add(fontName);
                    try {
                        const xhr = await HttpClient.wrapFetch(
                            "https://chrysanthemumgarden.com/wp-content/plugins/chrys-garden-plugin/resources/fonts/used/" +
                                fontName +
                                ".woff2",
                        );
                        const newfont = new FontInfo(fontName + ".woff2");
                        newfont.arraybuffer = xhr.arrayBuffer ?? null;
                        this.imageCollector.imagesToPack.push(newfont);
                    } catch (_error) {
                        //
                    }
                }
            }

            return pageParser.fetchImagesUsedInDocument(content, webPage);
        } catch (error) {
            if (this.userPreferences.skipChaptersThatFailFetch.value) {
                ErrorLog.log(error);
                webPage.error = error instanceof Error ? error : new Error(String(error));
            } else {
                webPage.isIncludeable = false;
                throw error;
            }
        }
    }

    static getPasswordForm(dom: Document) {
        return dom.querySelector<HTMLFormElement>("form#password-lock");
    }

    static makePasswordFormData(form: HTMLFormElement) {
        const formData = new FormData();
        const password =
            (document.getElementById("passwordInput") as HTMLInputElement | null)?.value ?? "";
        formData.append("site-pass", password);
        formData.append(
            "nonce-site-pass",
            ChrysanthemumgardenParser.getInputValue(form, "#nonce-site-pass"),
        );
        formData.append(
            "_wp_http_referer",
            ChrysanthemumgardenParser.getInputValue(form, "[name='_wp_http_referer']"),
        );
        return formData;
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (!this.userPreferences.removeAuthorNotes.value) {
            const notes = [...webPageDom.querySelectorAll("div.tooltip-container")];
            if (content) {
                for (const n of notes) {
                    content.appendChild(n);
                }
            }
            this.addLinksToFootnotes(webPageDom);
        }
        util.resolveLazyLoadedImages(webPageDom.documentElement, "img.br-lazy", "data-breeze");
    }

    static getInputValue(form: Element, selector: string) {
        return form.querySelector("input" + selector)?.getAttribute("value") ?? "";
    }

    addLinksToFootnotes(dom: Document) {
        const makeLink = (id: string) => {
            const link = dom.createElement("a");
            link.href = "#" + id;
            return link;
        };

        const addParent = (newParent: Element, element: Element) => {
            element.replaceWith(newParent);
            newParent.appendChild(element);
        };

        const addIndexToSpan = (span: Element, index: number) => {
            const sup = dom.createElement("sup");
            sup.textContent = String(index);
            span.appendChild(sup);
        };

        const addHyperlinkToSpan = (span: Element, id: string) => addParent(makeLink(id), span);

        const updateSpan = (span: Element, index: number, id: string, backRef: string) => {
            addIndexToSpan(span, index);
            span.id = backRef;
            addHyperlinkToSpan(span, id);
        };

        const addIndexToFootnote = (title: Element, index: number) =>
            title.prepend(dom.createTextNode(index + " "));

        const addHyperlinkToFootnote = (title: Element, backRef: string) => {
            const link = makeLink(backRef);
            util.moveChildElements(title, link);
            title.appendChild(link);
        };

        const updateFootnote = (footnote: Element, index: number, backRef: string) => {
            const title = footnote.querySelector(".tooltip-title");
            if (title) {
                addIndexToFootnote(title, index);
                addHyperlinkToFootnote(title, backRef);
            }
        };

        const spans = [...dom.querySelectorAll("span.tooltip-toggle")];
        let index = 0;
        for (const span of spans) {
            const id = span.getAttribute("tooltip-target");
            const backRef = "back-" + id;
            if (id) {
                const footnote = dom.querySelector("#" + id);
                ++index;
                updateSpan(span, index, id, backRef);
                if (footnote) {
                    updateFootnote(footnote, index, backRef);
                }
            }
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".entry-content p")];
    }
}
