import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface GravityChapterGroup {
    ChapterGroupId: number;
    Title: string;
}

interface GravityChapter {
    Slug: string;
    Name: string;
}

interface GravityChapterList {
    groupTitle: string | null;
    chapters: GravityChapter[];
}

type FetchJsonFn = <T = unknown>(url: string) => Promise<{ json: T }>;

parserFactory.register("gravitytales.com", () => new GravityTalesParser());

export class GravityTalesParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let chaptersElement = dom.querySelector("ul.list");
        if (chaptersElement) {
            return util.hyperlinksToChapterList(chaptersElement);
        }

        // logic as @ 2018-06-10
        chaptersElement = dom.querySelector("div#chapters div.tab-content");
        const chapters = util.hyperlinksToChapterList(chaptersElement);
        if (0 < chapters.length) {
            return Promise.resolve(chapters);
        }

        // older logic
        const novelId = GravityTalesParser.getNovelId(dom);
        if (novelId !== null) {
            return GravityTalesParser.fetchUrlsOfChapters(
                novelId,
                dom.baseURI,
                HttpClient.fetchJson,
            );
        }
        const content = this.findContent(dom) || dom.querySelector("chapters") || dom.body;
        return util.hyperlinksToChapterList(content, this.isChapterHref);
    }

    isChapterHref(link: Element) {
        const anchor = link as HTMLAnchorElement;
        return anchor.hostname === "gravitytales.com" && anchor.search === "";
    }

    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("meta[property='og:title']");
        if (title !== null) {
            return title.getAttribute("content");
        }
        return dom.querySelector("h3");
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return (
            dom.querySelector("div.entry-content") ||
            dom.querySelector("div.content") ||
            dom.querySelector("section#chapter-content")
        );
    }

    override findChapterTitle(dom: Document) {
        return (
            dom.querySelector("h1.entry-title") ||
            dom.querySelector("#single h1") ||
            dom.querySelector("h1.chapter__title")
        );
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        // "previous" chapter may be immediate child of <p> tag to remove
        // "next" chapter has a <strong> tag wrapping it, then the maybe a <p> tag
        const toRemove = util.moveIfParent(link, "strong");
        return util.moveIfParent(toRemove, "p");
    }

    static getNovelId(dom: Document) {
        const contentElement = dom.querySelector("div#contentElement");
        const init = contentElement === null ? null : contentElement.getAttribute("ng-init");
        let valArray: number[] = [];
        if (init !== null && !util.isNullOrEmpty(init)) {
            valArray = init
                .split(";")
                .map((s) => GravityTalesParser.splitAtEquals(s))
                .filter((a) => a.length === 2 && a[0] === "novelId")
                .map((a) => parseInt(a[1] ?? ""));
        }
        if (valArray.length === 1 && valArray[0] !== undefined) {
            return valArray[0];
        }
        return GravityTalesParser.searchForNovelIdinScriptTags(dom);
    }

    /**
     * Convert string like "novel = 7" into ["novel", "7"]
     */
    static splitAtEquals(param: string) {
        return param.split("=").map((s) => s.trim());
    }

    static fetchUrlsOfChapters(novelId: number, baseUri: string, fetchJson: FetchJsonFn) {
        const chapterGroupsUrl = `https://gravitytales.com/api/novels/chaptergroups/${novelId}`;
        return fetchJson<GravityChapterGroup[]>(chapterGroupsUrl)
            .then(function (handler) {
                return Promise.all(
                    handler.json.map((group) =>
                        GravityTalesParser.fetchChapterListForGroup(novelId, group, fetchJson),
                    ),
                );
            })
            .then(function (chapterLists) {
                return GravityTalesParser.mergeChapterLists(chapterLists, baseUri);
            });
    }

    static fetchChapterListForGroup(
        _novelId: number,
        chapterGroup: GravityChapterGroup,
        fetchJson: FetchJsonFn,
    ): Promise<GravityChapterList> {
        const groupId = chapterGroup.ChapterGroupId;
        const chaptersUrl = `https://gravitytales.com/api/novels/chaptergroup/${groupId}`;
        return fetchJson<GravityChapter[]>(chaptersUrl).then(function (handler) {
            return {
                groupTitle: chapterGroup.Title,
                chapters: handler.json,
            };
        });
    }

    static mergeChapterLists(chapterLists: GravityChapterList[], baseUri: string): Chapter[] {
        const uniqueChapters = new Set<string>();
        return chapterLists.reduce<Chapter[]>(function (chapters, chapterList) {
            let groupTitle = chapterList.groupTitle;
            for (const c of chapterList.chapters) {
                const url = util.removeTrailingSlash(baseUri + "/" + c.Slug);
                if (!uniqueChapters.has(url)) {
                    uniqueChapters.add(url);
                    chapters.push(GravityTalesParser.makeChapter(url, c.Name, groupTitle));
                    // only first chapter in each group gets the arc name
                    if (groupTitle != null) {
                        groupTitle = null;
                    }
                }
            }
            return chapters;
        }, []);
    }

    static makeChapter(sourceUrl: string, title: string, newArc: string | null): Chapter {
        return {
            sourceUrl: sourceUrl,
            title: title,
            newArc: newArc,
        };
    }

    static searchForNovelIdinScriptTags(dom: Document) {
        for (const e of dom.querySelectorAll("script")) {
            const novelId = GravityTalesParser.searchForNovelIdinString(e.innerText);
            if (novelId !== null) {
                return novelId;
            }
        }
        return null;
    }

    static searchForNovelIdinString(s: string) {
        const searchFor = "novelId:";
        const startIndex = s.indexOf(searchFor);
        if (0 <= startIndex) {
            let novelId = s.substring(startIndex + searchFor.length);
            novelId = GravityTalesParser.removeStringAfterChar(novelId, ",");
            novelId = GravityTalesParser.removeStringAfterChar(novelId, "}").trim();
            return parseInt(novelId);
        }
        return null;
    }

    static removeStringAfterChar(s: string, c: string) {
        const endIndex = s.indexOf(c);
        return 0 <= endIndex ? s.substring(0, endIndex) : s;
    }

    override findCoverImageUrl(dom: Document) {
        if (dom.querySelector("div.cover")) {
            return util.getFirstImgSrc(dom, "div.cover");
        }

        const img = dom.querySelector("div#coverImg");
        if (img !== null) {
            const style = img.getAttribute("style");
            if (style !== null && !util.isNullOrEmpty(style)) {
                const startIndex = style.indexOf("url(") + 4;
                const endIndex = style.indexOf(");", startIndex);
                if (startIndex < endIndex) {
                    return style.substring(startIndex, endIndex);
                }
            }
        }

        return util.getFirstImgSrc(dom, "figure.story__thumbnail");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const node = dom.querySelector("div.desc, p.description, .story__summary");
        return node === null ? [] : [node];
    }
}
