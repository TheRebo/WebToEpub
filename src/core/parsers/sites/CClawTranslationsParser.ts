import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("cclawtranslations.home.blog", () => new CClawTranslationsParser());

export class CClawTranslationsParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    // title of the story  (not to be confused with title of each chapter)
    override extractTitleImpl(dom: Document) {
        const re = /( \(LN\))|( ToC)/g;
        // regex for removing ToC and (LN) from series title
        return dom.querySelector<HTMLElement>("h1.entry-title")?.innerText.replace(re, "") ?? null;
    }

    // chapter title
    override findChapterTitle(dom: Document) {
        const re = /(\w.*)(?<=Volume \d )/g;
        // regex for removing series name from chapter title
        return dom.querySelector<HTMLElement>("h1.entry-title")?.innerText.replace(re, "") ?? null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        super.removeUnwantedElementsFromContentElement(element);
        util.removeElements([...element.querySelectorAll("p")].filter(this.hasDiscordOrPatreon));
    }

    hasDiscordOrPatreon(p: HTMLParagraphElement) {
        const links = [...p.querySelectorAll("a")]
            .map((l) => l.href.toLowerCase())
            .filter((h) => h.includes("discord") || h.includes("patreon"));
        return 0 < links.length || p.textContent.toLowerCase().includes("patreon");
    }
}
