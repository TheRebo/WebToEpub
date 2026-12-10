import { Parser, type Chapter } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("b.faloo.com", () => new FalooParser());

export class FalooParser extends Parser {
    constructor() {
        super();

        // <1500 isn't safe for books >30 chapters.
        // >2000 is safe for books of any size.
        this.minimumThrottle = 2000;
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = [...dom.querySelectorAll<HTMLAnchorElement>(".T-L-T-C-Box2 a")].find((a) =>
            (a.textContent ?? "").trim().endsWith("目录"),
        )?.href;
        if (!tocUrl) {
            return [];
        }

        const tocDom = (await HttpClient.wrapFetch(tocUrl)).responseXML;

        const nodes = [...tocDom.querySelectorAll("div.c_con_list")];

        const chapters: Chapter[] = [];

        for (const node of nodes) {
            //`div.c_con_li_detail_p a` = Free | `a.c_con_li_detail` = VIP
            const links = node.querySelectorAll<HTMLAnchorElement>(
                "div.c_con_li_detail_p a, a.c_con_li_detail",
            );

            for (const link of links) {
                //Get non-truncated chapter from span.
                const span = link.querySelector("span");
                const title = (span?.textContent ?? "").trim();

                chapters.push({
                    sourceUrl: link.href,
                    title: title,
                    isIncludeable: !link.classList.contains("c_con_li_detail"),
                });
            }
        }

        return chapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector(".noveContent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#novelName");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a.fs14");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh-CN";
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.T-R-T-B2-Box1 a")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".T-L-T-C-Box1")?.textContent?.trim();
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".c_l_title h1");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>(".imgcss")?.src ?? null;
    }

    override async fetchChapter(url: string) {
        return (await HttpClient.wrapFetch(url, this.makeOptions())).responseXML;
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gb2312"),
        };
    }
}
