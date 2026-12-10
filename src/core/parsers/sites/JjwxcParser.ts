import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("jjwxc.net", () => new JjwxcParser());

export class JjwxcParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("table.cytable a")]
            .filter((a) => this.fixupVip(a))
            .map((a) => util.hyperLinkToChapter(a));
    }

    fixupVip(link: HTMLAnchorElement) {
        const rel = link.getAttribute("rel");
        if (rel) {
            link.href = rel;
        }
        return link.href.includes("onebook") ? link : null;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.novelbody");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("span[itemprop='author']");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "cn";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        element.querySelector("#report_box")?.parentElement?.remove();
        util.removeChildElementsMatchingSelector(element, ".readsmall, div[align='right']");
        this.fixupAuthorNote(element);
        for (const div of element.querySelectorAll("div")) {
            div.removeAttribute("style");
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    fixupAuthorNote(element: Element) {
        const wrapper = element.querySelector("#note_danmu_wrapper");
        if (wrapper) {
            const note = wrapper.querySelector("#note_str");
            if (note !== null) {
                note.removeAttribute("style");
                const title = document.createElement("div");
                title.innerText = "作者有话说";
                title.appendChild(note);
                wrapper.replaceWith(title);
            }
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.smallreadbody");
    }

    override async fetchChapter(url: string) {
        const options = { makeTextDecoder: () => new TextDecoder("gb18030") };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#novelintro")];
    }
}
