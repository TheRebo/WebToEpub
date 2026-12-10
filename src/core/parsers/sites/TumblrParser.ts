import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).endsWith(".tumblr.com"),
    () => new TumblrParser(),
);

export class TumblrParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = this.findContent(dom);
        if (menu !== null) {
            this.removeUnwantedContent(menu);
        }
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        const content =
            dom.querySelector("main div.post") ||
            dom.querySelector("main div.post-main") ||
            dom.querySelector("article div.post-content");
        //fix embeded image links
        if (content !== null) {
            for (const e of content.querySelectorAll<HTMLAnchorElement>("a[data-big-photo]")) {
                if (e.dataset?.bigPhoto) {
                    e.href = e.dataset.bigPhoto;
                }
            }
        }
        return content;
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const content = this.findContent(dom);
        if (content !== null) {
            this.removeUnwantedContent(content);
        }
        const photoset = dom.querySelector<HTMLIFrameElement>("iframe.photoset");
        if (photoset !== null) {
            const iframe = (await HttpClient.wrapFetch(photoset.src)).responseXML;
            const images = iframe.querySelector("div.photoset");
            if (images === null) {
                this.fixupPhotoset(dom);
            } else {
                photoset.replaceWith(images);
            }
        }
        return dom;
    }

    removeUnwantedContent(content: Element) {
        util.removeChildElementsMatchingSelector(content, "footer, #disqus_thread, #notes");
    }

    fixupPhotoset(dom: Document) {
        const photoset = dom.querySelector("div.html_photoset");
        if (photoset !== null) {
            for (const url of this.getPhotosetUrls(dom)) {
                const img = document.createElement("img");
                img.src = url;
                photoset.appendChild(img);
            }
        }
    }

    getPhotosetUrls(dom: Document) {
        const meta = [...dom.querySelectorAll("meta[property='og:image']")];
        return meta
            .map((m) => m.getAttribute("content"))
            .filter((u): u is string => !util.isNullOrEmpty(u));
    }
}
