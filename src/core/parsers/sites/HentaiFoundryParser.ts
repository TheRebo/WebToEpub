import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("hentai-foundry.com", () => new HentaiFoundryParser());

export class HentaiFoundryParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const content = dom.querySelector("#yw0");
        if (content === null) {
            return [];
        }
        if (content.className === "storiesView") {
            return [];
        } else if (content.className === "galleryView") {
            return this.selectChapterUrls(content, "div.thumbTitle a");
        } else {
            return this.selectChapterUrls(content, "div.boxbody a");
        }
    }

    async selectChapterUrls(content: Element, linkSelector: string) {
        return [...content.querySelectorAll(linkSelector)].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        let content = dom.querySelector("section#viewChapter div.boxbody");
        if (content === null) {
            content = dom.querySelector("section#picBox div.boxbody");
        }
        return content;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.titleSemantic");
    }

    override extractAuthor(dom: Document) {
        let author = null;
        const label = [...dom.querySelectorAll("td.storyInfo span.label")].filter(
            (l) => (l.textContent ?? "").trim() === "Author",
        );
        const firstLabel = label[0];
        if (firstLabel?.parentElement) {
            author = firstLabel.parentElement.querySelector("a");
        }
        return author === null ? super.extractAuthor(dom) : author.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.titleSemantic");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const desc = dom.querySelector("td.storyDescript");
        if (desc === null) {
            return [];
        }
        util.removeChildElementsMatchingSelector(desc, "div");
        const info = dom.createElement("table");
        info.appendChild(desc.cloneNode(true));
        return [info];
    }
}
