import { Parser } from "../parser";
import { parserFactory } from "../registry";

/*
  Parses files on fanfiction.mugglenet.com
*/

//dead url/ parser
parserFactory.register("fanfiction.mugglenet.com", () => new MuggleNetParser());

export class MuggleNetParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const baseUrl = this.getBaseUrl(dom);
        const options = [
            ...dom.querySelectorAll<HTMLOptionElement>("select[name='chapter'] option"),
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

    optionToChapterInfo(baseUrl: string, optionElement: HTMLOptionElement) {
        // constructing the URL is a bit complicated as the value is not final part of URL.
        const chapterId = optionElement.getAttribute("value") ?? "";
        const searchString = "chapter=";
        const index = baseUrl.indexOf(searchString) + searchString.length;
        const url = baseUrl.slice(0, index) + chapterId;
        return {
            sourceUrl: url,
            title: optionElement.innerText,
        };
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return dom.querySelector("div#story");
    }

    extractTextFromPageTitle(dom: Document, index: number) {
        let text = "<unknown>";
        const links = [...dom.querySelectorAll("div#pagetitle a")];
        if (index < links.length) {
            text = (links[index]?.textContent ?? "").trim();
        }
        return text;
    }

    override extractTitleImpl(dom: Document) {
        return this.extractTextFromPageTitle(dom, 0);
    }

    override extractAuthor(dom: Document) {
        return this.extractTextFromPageTitle(dom, 1);
    }
}
