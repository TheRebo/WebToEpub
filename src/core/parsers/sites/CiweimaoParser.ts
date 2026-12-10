import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("www.ciweimao.com", () => new CiweimaoParser());

interface CiweimaoAjaxKeyResponse {
    code: number;
    chapter_access_key: string;
}

interface CiweimaoChapterDetailResponse {
    code: number;
    chapter_content: string;
    encryt_keys: string;
}

interface CiweimaoImageSessionResponse {
    image_code: string;
}

interface CiweimaoChapterData {
    image_code?: string;
    chapter_content?: string;
    encryt_keys?: string;
    chapterAccessKey?: string;
}

export class CiweimaoParser extends Parser {
    imgChapterIds: Set<string>;

    constructor() {
        super();
        this.minimumThrottle = 3000;
        this.imgChapterIds = new Set();
    }

    override async getChapterUrls(dom: Document) {
        const payload = new URLSearchParams();
        payload.append("book_id", this.getBookId(dom));
        payload.append("chapter_id", "0");
        payload.append("orderby", "0");

        const options = {
            method: "POST",
            credentials: "include" as const,
            body: payload,
        };

        const newDom = (
            await HttpClient.wrapFetch(
                "https://www.ciweimao.com/chapter/get_chapter_list_in_chapter_detail",
                { fetchOptions: options },
            )
        ).responseXML;

        const menuWrapper = document.createElement("div");
        const menu = [...newDom.querySelectorAll(".book-chapter-list")];
        menu.forEach((element) => menuWrapper.appendChild(element.cloneNode(true)));

        this.imgChapterIds.clear();
        const chapterLinks = [
            ...menuWrapper.querySelectorAll<HTMLAnchorElement>("a[href*='/chapter']"),
        ];

        const chapters = chapterLinks.map((link) => {
            return {
                sourceUrl: link.href,
                title: link.textContent.trim(),
                isIncludeable: !this.isLocked(link),
            };
        });

        return chapters;
    }

    isLocked(link: Element) {
        if (link.querySelector(".icon-lock")) {
            return true; //locked
        } else if (link.querySelector(".icon-unlock")) {
            //this.lockedChapterIds.add(this.getChapterId(link.href));
            return true; //unlocked chapter img, not implemented
        } else {
            return false; //free
        }
    }

    getBookId(dom: Document): string {
        return dom.baseURI.split("/").pop() ?? "";
    }

    getChapterId(url: string): string {
        return url.split("/").pop() ?? "";
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("h1.title");
        if (!title) {
            return null;
        }
        const clone = title.cloneNode(true) as Element;
        clone.querySelector("span")?.remove();
        return clone;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div");
    }

    override async fetchChapter(url: string) {
        const chapterId = this.getChapterId(url);

        const rules = [
            {
                id: 1,
                priority: 1,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        {
                            header: "referer",
                            operation: "set" as const,
                            value: url,
                        },
                        {
                            header: "origin",
                            operation: "set" as const,
                            value: "https://www.ciweimao.com",
                        },
                    ],
                },
                condition: {
                    urlFilter: "*://www.ciweimao.com/*",
                },
            },
        ];

        await HttpClient.setDeclarativeNetRequestRules(rules);

        let payload = new URLSearchParams();
        payload.append("chapter_id", chapterId);

        const options = {
            method: "POST",
            credentials: "include" as const,
            headers: {
                Accept: "application/json, text/javascript, */*; q=0.01",
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest",
            },
            body: payload.toString(),
        };

        let chapterJson: CiweimaoChapterData;
        if (this.imgChapterIds.has(chapterId)) {
            //unlock chapter img, not implemented
            chapterJson = (
                await HttpClient.fetchJson<CiweimaoImageSessionResponse>(
                    "https://www.ciweimao.com/chapter/ajax_get_image_session_code",
                    options,
                )
            ).json;
        } else {
            //free chapter
            const chapterAjaxKeyJson = (
                await HttpClient.fetchJson<CiweimaoAjaxKeyResponse>(
                    "https://www.ciweimao.com/chapter/ajax_get_session_code",
                    options,
                )
            ).json;
            if (chapterAjaxKeyJson.code !== 100000) {
                throw new Error("Failed with error code: " + chapterAjaxKeyJson.code);
            }

            const chapterAccessKey = chapterAjaxKeyJson.chapter_access_key;
            payload = new URLSearchParams();
            payload.append("chapter_id", chapterId);
            payload.append("chapter_access_key", chapterAjaxKeyJson.chapter_access_key);

            options.body = payload.toString();

            const chapterDetailJson = (
                await HttpClient.fetchJson<CiweimaoChapterDetailResponse>(
                    "https://www.ciweimao.com/chapter/get_book_chapter_detail_info",
                    options,
                )
            ).json;
            if (chapterDetailJson.code !== 100000) {
                throw new Error("Failed with error code: " + chapterDetailJson.code);
            }

            chapterJson = { ...chapterDetailJson, chapterAccessKey };
        }

        return this.buildEncryptedChapter(chapterJson, url);
    }

    async buildEncryptedChapter(chapterJson: CiweimaoChapterData, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const chapterId = this.getChapterId(url);

        //unlocked chapter img, not implemented
        if (this.imgChapterIds.has(chapterId)) {
            const heightUrl = new URL(
                "https://www.ciweimao.com/chapter/get_book_chapter_image_height",
            );
            const options = {
                chapter_id: chapterId,
                area_width: "871",
                font: "undefined",
                font_size: "16",
                bg_color_name: "white",
                text_color_name: "white",
            };
            heightUrl.search = new URLSearchParams(options).toString();
            await HttpClient.wrapFetch(heightUrl.href);

            const imageUrl = new URL("https://www.ciweimao.com/chapter/book_chapter_image");
            imageUrl.search = new URLSearchParams({
                ...options,
                image_code: chapterJson.image_code ?? "",
            }).toString();

            const img = newDoc.dom.createElement("img");
            img.src = imageUrl.href;
            newDoc.content.appendChild(img);
        }
        //free chapter
        else {
            const chapterText = chapterJson.chapter_content ?? "";
            const encryptKeys = chapterJson.encryt_keys ?? "";
            const chapterAccessKey = chapterJson.chapterAccessKey ?? "";

            const disclaimerDiv = newDoc.dom.createElement("div");
            disclaimerDiv.id = "disclaimer";
            disclaimerDiv.textContent =
                "Warning: Chapters need postprocessing using https://dteviot.github.io/EpubEditor/ browser tool. Navigate to the address, Drag and drop your epub file in the Drop Zone, and use the Ciweimao-EpubEditor-Companion-Script provided at https://github.com/Yomafil/EpubEditor-Companion-Scripts, by inputing it's content in the text area beside the Drop Zone, and clicking on the 'Run async script' button.";
            newDoc.content.appendChild(disclaimerDiv);

            const chapterContentDiv = newDoc.dom.createElement("div");
            chapterContentDiv.id = "chapter-content";
            chapterContentDiv.textContent = chapterText;
            newDoc.content.appendChild(chapterContentDiv);

            const chapterEncryptKeysDiv = newDoc.dom.createElement("div");
            chapterEncryptKeysDiv.id = "chapter-encryption-keys";
            chapterEncryptKeysDiv.textContent = encryptKeys;
            newDoc.content.appendChild(chapterEncryptKeysDiv);

            const chapterAccessKeyDiv = newDoc.dom.createElement("div");
            chapterAccessKeyDiv.id = "chapter-access-key";
            chapterAccessKeyDiv.textContent = chapterAccessKey;
            newDoc.content.appendChild(chapterAccessKeyDiv);
        }

        return newDoc.dom;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover");
    }

    override extractLanguage() {
        return "zh-CN";
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("h1.title > span");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".label-box span")];

        if (tags.length === 0 || tags[0]?.textContent.trim() === "暂无标签") {
            //No tags available
            return "";
        }

        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".book-desc")?.textContent.trim() ?? "";
    }

    override extractPublisher() {
        return "Ciweimao";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".book-bd")];
    }

    override cleanInformationNode(node: Element) {
        const elementsToRemove = node.querySelectorAll('.book-tip, [style*="display:none"]');
        elementsToRemove.forEach((el) => el.remove());
        return node;
    }

    override addTitleToContent(webPage: Chapter, content: Element) {
        if (!webPage.rawDom) {
            return;
        }
        const h2 = webPage.rawDom.createElement("h2");
        h2.innerText = (webPage.title ?? "").trim();
        content.prepend(h2);
    }
}
