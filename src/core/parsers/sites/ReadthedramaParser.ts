import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("readthedrama.com", () => new ReadthedramaParser());

/**
 * Parser for http://readthedrama.com/.
 */
export class ReadthedramaParser extends Parser {
    constructor() {
        super();
    }

    /**
     * @param { Document } dom
     */
    override async getChapterUrls(dom: Document) {
        const found = dom.querySelectorAll<HTMLAnchorElement>("div.divide-y a");

        return Array.from(found, (anchor) => {
            return {
                sourceUrl: anchor.href,
                title: anchor.querySelector("span:first-of-type")?.textContent.trim() ?? "",
            };
        });
    }

    /**
     * @param { Document } dom
     */
    override findContent(dom: Document) {
        return dom.querySelector("article.chapter-text");
    }

    override async fetchChapter(url: string) {
        const dom = await super.fetchChapter(url);
        if (!dom) {
            return null;
        }
        const contentNode = this.findContent(dom);

        if (!contentNode) {
            const scripts = dom.querySelectorAll("script");
            for (const script of scripts) {
                const text = script.textContent.trim();
                if (text.startsWith("self.__next_f.push")) {
                    const match = text.match(/self\.__next_f\.push\((.+)\)/);
                    if (match && match[1]) {
                        try {
                            const arr = JSON.parse(match[1]) as unknown;
                            if (
                                Array.isArray(arr) &&
                                arr.length > 1 &&
                                typeof arr[1] === "string"
                            ) {
                                const str = arr[1];
                                // Check if it's the chapter content string
                                if (
                                    !str.match(/^[0-9a-f]+:/) &&
                                    (str.includes("\n\n") || str.length > 500)
                                ) {
                                    const article = dom.createElement("article");
                                    article.className = "chapter-text";
                                    const paragraphs = str.split("\n\n");
                                    for (const p of paragraphs) {
                                        const pNode = dom.createElement("p");
                                        pNode.textContent = p.trim();
                                        article.appendChild(pNode);
                                    }
                                    dom.body.appendChild(article);
                                    break;
                                }
                            }
                        } catch (_e) {
                            // ignore parsing errors and continue
                        }
                    }
                }
            }
        }
        return dom;
    }

    /**
     * @param { Document } dom
     */
    override extractDescription(dom: Document) {
        /** @type { HTMLMetaElement } */
        return dom.querySelector<HTMLMetaElement>("meta[property='og:description']")?.content;
    }

    /**
     * @param { Document } dom
     */
    override extractSubject(dom: Document) {
        /** @type { NodeListOf<HTMLDivElement> } */
        const tagContainers = dom.querySelectorAll("div.text-xs.border-none");

        return Array.from(tagContainers, (container) => container.innerHTML.trim()).join(", ");
    }

    /**
     * @param { Document } dom
     */
    override extractAuthor(dom: Document) {
        const found = dom.querySelector("p.mb-2");

        return found ? /\sby\s(.*)/.exec(found.textContent.trim())?.[1]?.trim() : undefined;
    }

    /**
     * @param { Document } dom
     */
    override findCoverImageUrl(dom: Document): string | null {
        return dom.querySelector<HTMLMetaElement>("meta[property='og:image']")?.content ?? null;
    }
}
