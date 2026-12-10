import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

interface PseudoElementRule {
    before?: string;
    after?: string;
}

//dead url/ parser
parserFactory.register("a-t.nu", () => new ActiveTranslationsParser());

export class ActiveTranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("li.wp-manga-chapter.free-chap a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        let content = dom.querySelector("div.entry-content");
        if (content === null) {
            content = dom.querySelector("div.entry-content-container");
        }
        if (content === null) {
            content = dom.querySelector("div.nv-content-wrap");
        }
        if (content !== null) {
            util.removeChildElementsMatchingSelector(content, ".code-block, #comments");
        }
        return content;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1#chapter-heading");
    }

    override preprocessRawDom(chapterDom: Document) {
        const content = this.findContent(chapterDom);
        if (content !== null) {
            this.unscrambleText(chapterDom, content);
        }
    }

    unscrambleText(dom: Document, content: Element) {
        const style = content.querySelector("style");
        if (style == null) {
            return;
        }
        const rules = this.parseStyle(content);
        const spans = new Map<string, Element>();
        for (const span of [...content.querySelectorAll("p span")]) {
            spans.set(span.className.trim(), span);
        }
        this.addRuleContent(dom, spans, rules);
    }

    parseStyle(content: Element): Map<string, PseudoElementRule> {
        const rules = new Map<string, PseudoElementRule>();
        const style = [...content.querySelectorAll("style")].pop();
        if (!style) {
            return rules;
        }
        const lines = style.textContent
            .split(/;\s*}/)
            .map((l) => l.trim())
            .filter((l) => !util.isNullOrEmpty(l));
        for (const line of lines) {
            let index = line.indexOf("::before {");
            if (0 < index) {
                this.addPsudoElement(line, index, rules, "before");
                continue;
            }
            index = line.indexOf("::after {");
            if (0 < index) {
                this.addPsudoElement(line, index, rules, "after");
                continue;
            }
            break;
        }
        style.remove();
        return rules;
    }

    addPsudoElement(
        line: string,
        index: number,
        rules: Map<string, PseudoElementRule>,
        name: "before" | "after",
    ) {
        const className = line.substring(1, index);
        const context = this.extractContent(line);
        let rule = rules.get(className);
        if (rule === undefined) {
            rule = {};
            rules.set(className, rule);
        }
        rule[name] = context;
    }

    extractContent(contextLine: string) {
        const start = contextLine.indexOf("'");
        const end = contextLine.lastIndexOf("'");
        return contextLine.substring(start + 1, end).replace("\\a0", "");
    }

    addRuleContent(
        dom: Document,
        spans: Map<string, Element>,
        rules: Map<string, PseudoElementRule>,
    ) {
        for (const span of spans.entries()) {
            const rule = rules.get(span[0]);
            if (rule != null) {
                let text = span[1].textContent;
                if (rule.before) {
                    text = rule.before + text;
                }
                if (rule.after) {
                    text += rule.after;
                }
                const textNode = dom.createTextNode(text);
                span[1].replaceWith(textNode);
            }
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.tab-summary");
    }
}
