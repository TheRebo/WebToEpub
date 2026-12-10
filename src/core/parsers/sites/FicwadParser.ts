import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

/*
  Parses files on ficwad.com
*/

parserFactory.register("ficwad.com", () => new FicwadParser());

export class FicwadParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        if (this.isStoryIndexPage(dom)) {
            return Promise.resolve(this.getChaptersFromStoryIndex(dom));
        }

        const baseUrl = this.getBaseUrl(dom);
        const options = [
            ...dom.querySelectorAll<HTMLOptionElement>("form[name='chapterlist'] option"),
        ];
        if (options.length === 0) {
            // no list of chapters found, assume it's a single chapter story
            return Promise.resolve(this.singleChapterStory(baseUrl, dom));
        } else {
            return Promise.resolve(
                options.map((option) => this.optionToChapterInfo(baseUrl, option)),
            );
        }
    }

    isStoryIndexPage(dom: Document) {
        return this.findContent(dom) === null;
    }

    getChaptersFromStoryIndex(dom: Document) {
        return [...dom.querySelectorAll("div#chapters h4 a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    optionToChapterInfo(baseUrl: string, optionElement: HTMLOptionElement) {
        const relativeUrl = optionElement.getAttribute("value") ?? "";
        const url = util.resolveRelativeUrl(baseUrl, relativeUrl);
        return {
            sourceUrl: url,
            title: optionElement.innerText,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#storytext");
    }

    override extractTitleImpl(dom: Document) {
        if (this.isStoryIndexPage(dom)) {
            return dom.querySelector("div.storylist h4");
        }

        // assume dom is first chapter of story
        const titles = [...dom.querySelectorAll("div#story h2 a")];
        if (0 < titles.length) {
            return titles.pop();
        }
        return null;
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("span.author a")?.textContent.trim() ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        const title = dom.querySelector("div.storylist h4");
        if (title !== null) {
            const s = title.textContent;
            for (const link of title.querySelectorAll("a")) {
                link.remove();
            }
            title.textContent = s;
        }
        return title;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.storylist")];
    }
}
