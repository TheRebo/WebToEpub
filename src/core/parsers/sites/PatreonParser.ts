import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface PatreonPostAttributes {
    title: string;
    image?: { url: string } | null;
    content?: string | null;
    content_json_string?: string | null;
}

interface PatreonEnvelope {
    bootstrap?: { post: { data: { attributes: PatreonPostAttributes } } };
    pageBootstrap?: { post: { data: { attributes: PatreonPostAttributes } } };
}

interface PatreonNextData {
    props: { pageProps: { bootstrapEnvelope: PatreonEnvelope } };
}

interface TiptapMark {
    type: string;
    attrs?: {
        href?: string;
        target?: string;
    };
}

interface TiptapNode {
    type: string;
    text?: string;
    marks?: TiptapMark[];
    attrs?: {
        nodeTextAlignment?: string;
        level?: number;
        src?: string;
        alt?: string;
    };
    content?: TiptapNode[];
}

parserFactory.register("patreon.com", () => new PatreonParser());

export class PatreonParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        if (this.isCollectionList(dom)) {
            return this.getCollectionLinks(dom);
        }
        const cards = [...dom.querySelectorAll("div[data-tag='post-card']")];
        return cards
            .filter((c) => this.hasAccessableContent(c))
            .map((s) => this.cardToChapter(s))
            .reverse();
    }

    getCollectionLinks(dom: Document) {
        // Patreon's generated CSS class names change often, so find posts
        // by their /posts/ links and match classes by stable fragments only.
        const getTitle = (link: HTMLAnchorElement) => {
            if (this.isCondensedView(dom)) {
                const title = [...link.querySelectorAll("[class*='lineClamp1']")]
                    .map((s) => (s.textContent ?? "").trim())
                    .join(" ");
                return title;
            }
            const heading = link.querySelector("h1, h2, h3, h4, [data-tag='post-title']");
            const title = ((heading ?? link).textContent ?? "").trim();
            return title;
        };
        // Locked posts have an IconLock SVG inside the link or its row.
        const isLocked = (link: HTMLAnchorElement) => {
            const row = link.parentElement;
            return (
                link.querySelector("svg[data-tag='IconLock']") !== null ||
                (row !== null && row.querySelector("svg[data-tag='IconLock']") !== null)
            );
        };

        const seen = new Set<string>();
        const chapters: Chapter[] = [];
        for (const link of dom.querySelectorAll<HTMLAnchorElement>("a[href*='/posts/']")) {
            const url = link.href;
            if (url.includes("#") || seen.has(url) || isLocked(link)) {
                continue;
            }
            const title = getTitle(link);
            if (title === "") {
                continue;
            }
            seen.add(url);
            chapters.push({ sourceUrl: url, title: title });
        }
        return chapters;
    }

    cardToChapter(card: Element) {
        const title = card.querySelector("span[data-tag='post-title']")?.textContent ?? "";
        const link = this.getUrlOfContent(card);
        return {
            title: title.trim(),
            sourceUrl: link?.href ?? "",
        };
    }

    hasAccessableContent(card: Element) {
        const link = this.getUrlOfContent(card);
        return !util.isNullOrEmpty(link?.getAttribute("href"));
    }

    getUrlOfContent(card: Element) {
        return card.querySelector<HTMLAnchorElement>("a[data-tag='post-published-at']");
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override async fetchChapter(url: string) {
        const xhr = await HttpClient.wrapFetch(url);
        const postContent = xhr.responseXML.querySelector("div.patreon-post-content");
        if (postContent !== null) {
            const title =
                xhr.responseXML.querySelector("h1[data-tag='post-title']") ||
                xhr.responseXML.querySelector("h1");
            return this.jsonToHtml(
                {
                    title: title?.textContent.trim() || xhr.responseXML.title || url,
                    content: postContent.innerHTML,
                },
                url,
            );
        }
        return this.jsonToHtml(PatreonParser.findPostAttributes(xhr.responseXML), url);
    }

    static findPostAttributes(dom: Document): PatreonPostAttributes {
        const script = dom.querySelector("script#__NEXT_DATA__");
        if (script !== null) {
            const envelope = (JSON.parse(script.textContent ?? "{}") as PatreonNextData).props
                .pageProps.bootstrapEnvelope;
            return PatreonParser.envelopeToPostAttributes(envelope);
        }
        return PatreonParser.findPostAttributesInFlightData(dom);
    }

    static envelopeToPostAttributes(envelope: PatreonEnvelope): PatreonPostAttributes {
        const bootstrap = envelope.bootstrap || envelope.pageBootstrap;
        if (!bootstrap) {
            throw new Error("Could not find post bootstrap in Patreon envelope");
        }
        return bootstrap.post.data.attributes;
    }

    // Pages built with Next.js App Router no longer have __NEXT_DATA__.
    // Instead, data is streamed as React Server Components "flight" data
    // via inline <script>self.__next_f.push([1,"..."])</script> calls.
    static findPostAttributesInFlightData(dom: Document): PatreonPostAttributes {
        const flight = PatreonParser.extractFlightData(dom);
        const envelope = util.locateAndExtractJson(
            flight,
            '"bootstrapEnvelope":',
        ) as PatreonEnvelope | null;
        if (envelope === null) {
            throw new Error("Could not find post data in Patreon page");
        }
        const attributes = PatreonParser.envelopeToPostAttributes(envelope);
        attributes.content = PatreonParser.resolveFlightReference(flight, attributes.content);
        attributes.content_json_string = PatreonParser.resolveFlightReference(
            flight,
            attributes.content_json_string,
        );
        return attributes;
    }

    static extractFlightData(dom: Document) {
        const startString = "self.__next_f.push(";
        return [...dom.querySelectorAll("script")]
            .map((el) => (el.textContent ?? "").trim())
            .filter((text) => text.startsWith(startString))
            .map((text) => {
                try {
                    return JSON.parse(
                        text.slice(startString.length, text.lastIndexOf(")")),
                    ) as unknown;
                } catch {
                    return null;
                }
            })
            .filter(
                (chunk): chunk is [number, string] =>
                    Array.isArray(chunk) && chunk[0] === 1 && typeof chunk[1] === "string",
            )
            .map((chunk) => chunk[1])
            .join("");
    }

    // Large strings are sent as separate "text" rows, e.g. "6e:T757d,<text>"
    // and referenced as "$6e". Row length is hex count of UTF-8 bytes.
    static resolveFlightReference(
        flight: string,
        value: string | null | undefined,
    ): string | null | undefined {
        if (typeof value !== "string" || !value.startsWith("$")) {
            return value;
        }
        if (value.startsWith("$$")) {
            return value.substring(1);
        }
        const match = new RegExp("(^|\n)" + value.substring(1) + ":T([0-9a-f]+),").exec(flight);
        if (match === null) {
            return value;
        }
        const start = match.index + match[0].length;
        let byteCount = parseInt(match[2] ?? "0", 16);
        let end = start;
        while (0 < byteCount && end < flight.length) {
            const codePoint = flight.codePointAt(end) ?? 0;
            byteCount -= codePoint < 0x80 ? 1 : codePoint < 0x800 ? 2 : codePoint < 0x10000 ? 3 : 4;
            end += 0xffff < codePoint ? 2 : 1;
        }
        return flight.substring(start, end);
    }

    jsonToHtml(json: PatreonPostAttributes, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const header = newDoc.dom.createElement("h1");
        header.textContent = json.title;
        newDoc.content.appendChild(header);
        if (json.image) {
            const img = new Image();
            img.src = json.image.url;
            newDoc.content.append(img);
        }
        let rawContent: string | Node = "";
        if (json.content) {
            rawContent = "<div>" + json.content + "</div>";
        } else if (json.content_json_string) {
            const tiptapToHtml = (node: TiptapNode | null): HTMLElement | Text | null => {
                if (!node) return null;

                // 1. Handle Text Nodes (Returns a Text Node or Span)
                if (node.type === "text") {
                    if (node.marks) {
                        // If there are marks, we build them nested
                        const root = document.createElement("span");
                        let current: HTMLElement = root;
                        node.marks.forEach((mark) => {
                            let wrapper: HTMLElement;
                            switch (mark.type) {
                                case "bold":
                                    wrapper = document.createElement("strong");
                                    break;
                                case "italic":
                                    wrapper = document.createElement("em");
                                    break;
                                case "underline":
                                    wrapper = document.createElement("u");
                                    break;
                                case "link": {
                                    const link = document.createElement("a");
                                    link.href = mark.attrs?.href ?? "";
                                    link.target = mark.attrs?.target ?? "";
                                    wrapper = link;
                                    break;
                                }
                                default:
                                    wrapper = document.createElement("span");
                                    console.error(`Unsupported mark type: "${mark.type}"`);
                            }
                            current.appendChild(wrapper);
                            current = wrapper;
                        });
                        current.textContent = node.text ?? ""; // Safety here
                        return root;
                    } else {
                        // No marks? Just return a plain text node
                        return document.createTextNode(node.text ?? "");
                    }
                }

                // 2. Handle Block Types
                let element: HTMLElement;
                switch (node.type) {
                    case "doc":
                        element = document.createElement("div");
                        element.className = "content-body";
                        break;

                    case "paragraph":
                        element = document.createElement("p");
                        if (node.attrs?.nodeTextAlignment) {
                            element.style.textAlign = node.attrs.nodeTextAlignment;
                        }
                        break;

                    case "heading":
                        element = document.createElement(`h${node.attrs?.level || 3}`);
                        break;

                    case "bulletList":
                        element = document.createElement("ul");
                        break;

                    case "orderedList":
                        element = document.createElement("ol");
                        break;

                    case "listItem":
                        element = document.createElement("li");
                        break;

                    case "image": {
                        const img = document.createElement("img");
                        img.src = node.attrs?.src ?? "";
                        img.alt = node.attrs?.alt ?? "";
                        return img; // Images don't have children
                    }

                    case "blockquote":
                        element = document.createElement("blockquote");
                        break;

                    case "codeBlock": {
                        const pre = document.createElement("pre");
                        const code = document.createElement("code");
                        pre.appendChild(code);

                        if (node.content) {
                            node.content.forEach((childNode) => {
                                const child = tiptapToHtml(childNode);
                                if (child) code.appendChild(child);
                            });
                        }
                        return pre;
                    }
                    case "hardBreak":
                        return document.createElement("br");

                    default:
                        element = document.createElement("span");
                        break;
                }

                // 3. Recursive Step: Append children as actual DOM Nodes
                if (node.content) {
                    node.content.forEach((childNode) => {
                        const childElement = tiptapToHtml(childNode);
                        if (childElement) {
                            element.appendChild(childElement);
                        }
                    });
                } else if (node.type !== "image" && node.type !== "hardBreak") {
                    // Handle empty blocks with a non-breaking space
                    element.textContent = "\u00A0";
                }

                return element;
            };
            const parsed = tiptapToHtml(JSON.parse(json.content_json_string) as TiptapNode);
            if (parsed) {
                rawContent = parsed;
            }
        }
        const sanitized = util.sanitize(rawContent).querySelector("div");
        if (sanitized) {
            newDoc.content.append(sanitized);
        }
        return newDoc.dom;
    }

    override extractTitleImpl(dom: Document) {
        return (dom.querySelector("h1")?.textContent ?? "") + " Patreon";
    }

    override extractAuthor(dom: Document) {
        if (this.isCollectionList(dom)) {
            return this.extractCollectionAuthor(dom);
        }
        const authorLabel = dom.querySelector("h1");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    extractCollectionAuthor(dom: Document) {
        const title = dom.querySelector("h1");
        let parent: ParentNode | null = title?.parentNode ?? null;
        while (parent && (parent as Element).querySelector?.("a") == null) {
            parent = parent.parentNode;
        }
        return (parent as Element | null)?.querySelector("a")?.textContent ?? "Not Found";
    }

    override findCoverImageUrl(dom: Document) {
        if (this.isCollectionList(dom)) {
            return this.extractCollectionCover(dom);
        }
        return util.getFirstImgSrc(dom, "picture");
    }

    extractCollectionCover(dom: Document) {
        const divsWithPicutres = dom.querySelectorAll("div[src]");
        if (divsWithPicutres.length === 0) {
            return null;
        }
        return divsWithPicutres[divsWithPicutres.length - 1]?.getAttribute("src") ?? null;
    }

    isCollectionList(dom: Document) {
        return new URL(dom.baseURI).pathname.startsWith("/collection/");
    }

    isCondensedView(dom: Document) {
        const url = new URL(dom.baseURI);
        return url.searchParams.get("view") === "condensed";
    }
}
