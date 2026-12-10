import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient, type DnrRule } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("ranobelib.me", () => new RanobelibParser());
parserFactory.register("api.cdnlibs.org", () => new RanobelibParser());

interface RanobelibChapterItem {
    name?: string;
    number: string | number;
    volume: string | number;
}

interface RanobelibChaptersResponse {
    data: RanobelibChapterItem[];
}

interface RanobelibMark {
    type: string;
}

interface RanobelibContentNode {
    type: string;
    text?: string;
    content?: RanobelibContentNode[];
    marks?: RanobelibMark[];
    attrs?: {
        images?: Array<{ image: string }>;
        description?: string;
    };
}

interface RanobelibAttachment {
    name: string;
    url: string;
}

interface RanobelibChapterData {
    name: string;
    content?:
        | string
        | {
              content: RanobelibContentNode[];
          };
    attachments?: RanobelibAttachment[];
}

interface RanobelibChapterResponse {
    data: RanobelibChapterData;
}

interface RanobelibMetadataResponse {
    data: {
        cover: {
            default: string;
        };
    };
}

interface ConstructedDoc {
    dom: Document;
    content: Element;
}

export class RanobelibParser extends Parser {
    homedom: Document | null = null;
    baseApiUrl: string = "";
    tip: string = "";
    metadataJson: RanobelibMetadataResponse | null = null;

    constructor() {
        super();
        this.minimumThrottle = 1500;
    }

    override async getChapterUrls() {
        const baseChapterUrl = `${this.baseApiUrl}/chapter`;
        const json = await this.getJsonWithChapters();
        return json.data.map((d) => this.jsonChaptersDataToChapters(d, baseChapterUrl));
    }

    override async loadEpubMetaInfo(dom: Document) {
        const base = new URL(dom.baseURI);
        this.tip = base.pathname.split("/").pop() ?? "";
        this.baseApiUrl = `https://api.cdnlibs.org/api/manga/${this.tip}`;

        await this.applyRules();
        this.metadataJson = await this.loadMetadata();

        this.homedom = dom;
        return;
    }

    async getJsonWithChapters() {
        const url = `${this.baseApiUrl}/chapters`;
        const response = await HttpClient.fetchJson<RanobelibChaptersResponse>(url);
        return response.json;
    }

    jsonChaptersDataToChapters(data: RanobelibChapterItem, base: string) {
        let name = data.name ?? "";
        if (!util.isNullOrEmpty(name)) {
            name = " - " + name;
        }
        return {
            sourceUrl: `${base}?number=${data.number}&volume=${data.volume}`,
            title: `Том ${data.volume} Глава ${data.number}${name}`,
        };
    }

    override async fetchChapter(url: string) {
        const json = (await HttpClient.fetchJson<RanobelibChapterResponse>(url)).json;
        return this.jsonDataToHtml(json.data);
    }

    jsonDataToHtml(data: RanobelibChapterData) {
        const newDoc = Parser.makeEmptyDocForContent();
        this.appendElement(newDoc, "h1", data.name);

        if (!data.content) return newDoc.dom;

        if (typeof data.content === "string") {
            this.appendHtml(newDoc, data.content);
            return newDoc.dom;
        }

        for (const node of data.content.content) {
            switch (node.type) {
                case "heading":
                    this.appendElement(newDoc, "h3", this.getText(node));
                    break;

                case "paragraph": {
                    const isBold = node.content?.some((item) =>
                        item.marks?.some((mark) => mark.type === "bold"),
                    );
                    const isItalic = node.content?.some((item) =>
                        item.marks?.some((mark) => mark.type === "italic"),
                    );

                    const text = this.getText(node);

                    if (isBold) {
                        this.appendHtml(newDoc, `<p><b>${text}</b></p>`);
                    } else if (isItalic) {
                        this.appendHtml(newDoc, `<p><i>${text}</i></p>`);
                    } else {
                        this.appendElement(newDoc, "p", text);
                    }
                    break;
                }

                case "horizontalRule":
                    this.appendElement(newDoc, "hr", "");
                    break;

                case "blockquote": {
                    const bq = newDoc.dom.createElement("blockquote");
                    if (node.content) {
                        for (const item of node.content) {
                            const p = newDoc.dom.createElement("p");
                            p.textContent = this.getText(item);
                            bq.appendChild(p);
                        }
                    }
                    newDoc.content.appendChild(bq);
                    break;
                }

                case "orderedList":
                case "bulletList": {
                    const tag = node.type === "orderedList" ? "ol" : "ul";
                    const listElement = newDoc.dom.createElement(tag);
                    if (node.content) {
                        for (const item of node.content) {
                            if (item.type === "listItem") {
                                const li = newDoc.dom.createElement("li");
                                let text = "";
                                if (item.content) {
                                    text = item.content
                                        .map((child) => this.getText(child))
                                        .join(" ");
                                }
                                li.textContent = text;
                                listElement.appendChild(li);
                            }
                        }
                    }
                    newDoc.content.appendChild(listElement);
                    break;
                }

                case "image": {
                    const imageId = node.attrs?.images?.[0]?.image;
                    const attachment = data.attachments?.find((a) => a.name === imageId);

                    if (attachment) {
                        const imgUrl = `https://ranobelib.me${attachment.url}`;
                        const description = node.attrs?.description || "";

                        const imgHtml = `<img src="${imgUrl}" alt="${description}"/>`;
                        this.appendHtml(newDoc, imgHtml);
                    }
                    break;
                }

                default:
                    console.warn(`unknown node type: ${node.type}`, data);
            }
        }
        return newDoc.dom;
    }

    getText(node: RanobelibContentNode): string {
        if (!node.content) return node.text || "";
        return node.content.map((item) => item.text || "").join("");
    }

    appendElement(newDoc: ConstructedDoc, tag: string, text: string) {
        const element = newDoc.dom.createElement(tag);
        element.textContent = text;
        newDoc.content.appendChild(element);
    }

    appendHtml(newDoc: ConstructedDoc, html: string) {
        const rawDom = util.sanitize('<div id="raw">' + html + "</div>");
        const div = rawDom.querySelector("div#raw");
        if (div !== null) {
            util.moveChildElements(div, newDoc.content);
        }
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    async loadMetadata() {
        return (await HttpClient.fetchJson<RanobelibMetadataResponse>(this.baseApiUrl)).json;
    }

    async applyRules() {
        const rules = this.generateRules([
            "https://cover.imglib.info",
            "https://api.cdnlibs.org",
            "https://ranobelib.me",
        ]);
        await HttpClient.setDeclarativeNetRequestRules(rules);
    }

    generateRules(filters: string[]): DnrRule[] {
        const rules: DnrRule[] = [];
        for (const [i, filter] of filters.entries()) {
            rules.push({
                id: i + 1,
                priority: i + 1,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        {
                            header: "referer",
                            operation: "set",
                            value: "https://ranobelib.me/",
                        },
                        {
                            header: "site-id",
                            operation: "set",
                            value: "3",
                        },
                    ],
                },
                condition: {
                    urlFilter: filter,
                },
            });
        }
        return rules;
    }

    override findCoverImageUrl() {
        return this.metadataJson?.data.cover.default ?? null;
    }
}
