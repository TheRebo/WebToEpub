import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("kakuyomu.jp", () => new KakuyomuParser());

interface KakuyomuRef {
    __ref: string;
}

interface KakuyomuChapter {
    title: string;
}

interface KakuyomuTocSection {
    chapter?: KakuyomuRef;
    episodeUnions: KakuyomuRef[];
}

interface KakuyomuWork {
    tableOfContentsV2: KakuyomuRef[];
}

interface KakuyomuEpisode {
    id: string;
    title: string;
}

type KakuyomuApolloState = Record<string, unknown>;

interface KakuyomuNextData {
    props: {
        pageProps: {
            __APOLLO_STATE__: KakuyomuApolloState;
        };
    };
}

export class KakuyomuParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return this.buildToc(dom);
    }

    buildToc(dom: Document) {
        const scriptEl = dom.querySelector("script#__NEXT_DATA__");
        if (!scriptEl) {
            return [];
        }
        const parsed = JSON.parse(scriptEl.innerHTML) as KakuyomuNextData;
        const json = parsed.props.pageProps.__APOLLO_STATE__;
        const work = json["Work:" + this.extractWorkId(dom)] as KakuyomuWork;
        const chapters: Chapter[] = [];
        for (const tocc of work.tableOfContentsV2) {
            this.buildSubToc(chapters, json[tocc.__ref] as KakuyomuTocSection, json, dom.baseURI);
        }
        return chapters;
    }

    extractWorkId(dom: Document) {
        const url = dom.baseURI;
        const index = url.lastIndexOf("/");
        return url.substring(index + 1);
    }

    buildSubToc(
        chapters: Chapter[],
        tocc: KakuyomuTocSection,
        json: KakuyomuApolloState,
        baseURI: string,
    ) {
        const arcStartIndex = chapters.length;
        for (const episoderef of tocc.episodeUnions) {
            const episode = this.buildEpisode(json[episoderef.__ref] as KakuyomuEpisode, baseURI);
            chapters.push(episode);
        }
        const firstEpisode = chapters[arcStartIndex];
        if (firstEpisode) {
            this.addArcTitleToEpisode(firstEpisode, tocc, json);
        }
    }

    buildEpisode(episode: KakuyomuEpisode, baseURI: string): Chapter {
        return {
            sourceUrl: baseURI + "/episodes/" + episode.id,
            title: episode.title,
        };
    }

    addArcTitleToEpisode(episode: Chapter, tocc: KakuyomuTocSection, json: KakuyomuApolloState) {
        const id = tocc?.chapter?.__ref;
        if (id && episode) {
            episode.newArc = (json[id] as KakuyomuChapter).title;
        }
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.widget-episode");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("a[title]");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".partialGiftWidgetActivityName a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        let title = "";
        const chapterTitle = dom.querySelector("p.chapterTitle");
        if (chapterTitle !== null) {
            title = chapterTitle.textContent.trim();
        }
        const episode = dom.querySelector("p.widget-episodeTitle");
        if (episode !== null) {
            title += " " + episode.textContent.trim();
        }
        return util.isNullOrEmpty(title) ? null : title;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const info = [...dom.querySelectorAll("div")].filter((i) =>
            i.className.startsWith("CollapseTextWith"),
        );
        return 0 < info.length ? [info[0]] : [];
    }
}
