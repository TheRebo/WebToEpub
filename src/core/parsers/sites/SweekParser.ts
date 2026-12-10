import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface SweekChapter {
    id: string | number;
    device: string;
    title: string;
}

interface SweekChaptersResponse {
    data: {
        getChapters: {
            chapters: SweekChapter[];
        };
    };
}

//dead url/ parser
parserFactory.register("sweek.com", () => new SweekParser());

export class SweekParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const firstUrl = this.findReadUrl(dom);
        const split = firstUrl.split("/");
        const device = split.pop();
        const storyId = split.pop();
        const payload = {
            operationName: null,
            variables: { storyId: storyId, storyDevice: device },
            query: "query ($storyId: Int!, $storyDevice: String!) {\n  getChapters(storyId: $storyId, storyDevice: $storyDevice) {\n    ok\n    errorCode\n    chapters {\n      id\n      device\n      title\n      __typename\n    }\n    __typename\n  }\n}\n",
        };
        const options = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            credentials: "include" as const,
            body: JSON.stringify(payload),
        };
        const json = (
            await HttpClient.fetchJson<SweekChaptersResponse>("https://sweek.com/graphql", options)
        ).json;
        const chapters = json.data.getChapters.chapters;
        return chapters.map((c) => this.decodeTocJson(firstUrl, c));
    }

    decodeTocJson(firstUrl: string, json: SweekChapter) {
        return {
            sourceUrl: firstUrl + "/" + json.id + "/" + json.device,
            title: json.title,
        };
    }

    findReadUrl(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>(
            "div.buttonContainer-lMpB3JWLYQC5iY4p4kmh5 a",
        );
        return link?.href ?? "";
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.readingScreenContent-1DcfKpNGB8ryskQn_0vAkM");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".actionBar-sVi43NPxX1SfatEP5xyAO");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("img[alt='Story cover']");
        return img === null ? null : img.src;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const p = dom.querySelector("p");
        return p === null ? [] : [p];
    }
}
