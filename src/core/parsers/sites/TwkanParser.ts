import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("twkan.com", () => new TwkanParser());

export class TwkanParser extends Parser {
    constructor() {
        super();
        // Add delay between requests to avoid rate limiting
        this.minimumThrottle = 1000;
    }

    override async getChapterUrls(dom: Document) {
        // Extract book ID from the current URL
        let bookId = this.extractBookId(dom.baseURI);
        if (!bookId) {
            // Fallback: try to get from meta tag
            const metaBookId = dom.querySelector("meta[property='og:book_id']");
            if (metaBookId) {
                bookId = metaBookId.getAttribute("content");
            }
        }

        if (!bookId) {
            throw new Error("Could not extract book ID from URL");
        }

        // Fetch the FULL chapter list directly from the AJAX endpoint
        // This bypasses the "Load More" button entirely
        const ajaxUrl = `https://twkan.com/ajax_novels/chapterlist/${bookId}.html`;
        const response = await HttpClient.wrapFetch(ajaxUrl);
        const chapterListDom = response.responseXML;

        // The AJAX response contains <ul><li><a href="...">Chapter Title</a></li>...</ul>
        // Get all chapter links from the response
        const links = [...chapterListDom.querySelectorAll<HTMLAnchorElement>("ul li a")].filter(
            (a) => a.href.includes("/txt/"),
        );

        return links.map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        // User provided: #txtcontent0
        return dom.querySelector("#txtcontent0");
    }

    override customRawDomToContentStep(_webPage: WebPage, content: Element) {
        // TWKAN separates paragraphs with BR elements, leaving the chapter text
        // directly inside the content DIV.  Wrap each line in a paragraph so the
        // generated XHTML has block-level markup around all readable text.
        let paragraph: HTMLParagraphElement | null = null;
        const blockElements =
            "address, article, aside, blockquote, details, dialog, " +
            "div, dl, fieldset, figcaption, figure, footer, form, h1, h2, h3, h4, " +
            "h5, h6, header, hgroup, hr, main, menu, nav, ol, p, pre, section, " +
            "table, ul";

        for (const node of [...content.childNodes]) {
            if (node.nodeName === "BR") {
                paragraph = null;
                node.remove();
            } else if (
                node.nodeType === Node.TEXT_NODE &&
                (node.textContent ?? "").trim().length === 0 &&
                paragraph === null
            ) {
                node.remove();
            } else if (
                node.nodeType === Node.ELEMENT_NODE &&
                (node as Element).matches(blockElements)
            ) {
                paragraph = null;
            } else {
                if (paragraph === null) {
                    paragraph = content.ownerDocument.createElement("p");
                    content.insertBefore(paragraph, node);
                }
                paragraph.appendChild(node);
            }
        }
    }

    override extractTitleImpl(dom: Document) {
        // From main book page: .booknav2 h1 a or h1 a
        const titleEl = dom.querySelector(".booknav2 h1 a, .booknav2 h1, h1 a");
        if (titleEl) {
            return titleEl.textContent.trim();
        }
        // Fallback: try meta tag
        const metaTitle = dom.querySelector("meta[property='og:title']");
        if (metaTitle) {
            return metaTitle.getAttribute("content");
        }
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        // From main book page: .booknav2 p contains "作者：" followed by author link
        const authorEl = dom.querySelector(".booknav2 p a[href*='/author/']");
        if (authorEl) {
            return authorEl.textContent.trim();
        }
        // Fallback: try meta tag
        const metaAuthor = dom.querySelector("meta[property='og:novel:author']");
        if (metaAuthor) {
            return metaAuthor.getAttribute("content");
        }
        return super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override extractSubject(dom: Document) {
        // Get category/genre from meta tag or page
        const metaCategory = dom.querySelector("meta[property='og:novel:category']");
        if (metaCategory) {
            return metaCategory.getAttribute("content");
        }
        const categoryEl = dom.querySelector(".booknav2 p a[href*='/class/']");
        return categoryEl?.textContent?.trim() ?? "";
    }

    override extractDescription(dom: Document) {
        // Get description from meta tag or page
        const metaDesc = dom.querySelector("meta[property='og:description']");
        if (metaDesc) {
            return metaDesc.getAttribute("content");
        }
        const descEl = dom.querySelector(".navtxt p");
        return descEl?.textContent?.trim() ?? "";
    }

    override findChapterTitle(dom: Document) {
        // User provided: #container > div.mybox > div.txtnav > h1
        // Also try simpler selectors
        return dom.querySelector(".txtnav h1, #container .txtnav h1, h1");
    }

    override findCoverImageUrl(dom: Document) {
        // First try the og:image meta tag (most reliable)
        const metaImage = dom.querySelector("meta[property='og:image']");
        if (metaImage) {
            return metaImage.getAttribute("content");
        }

        // Try to find cover image in page
        const coverImg = dom.querySelector<HTMLImageElement>(".bookimg2 img, .bookimg img");
        if (coverImg) {
            return coverImg.src;
        }

        // Fallback: construct URL from book ID
        // Pattern: https://twkan.com/files/article/image/76/76222/76222s.jpg
        const bookId = this.extractBookId(dom.baseURI);
        if (bookId) {
            const prefix = bookId.substring(0, 2);
            return `https://twkan.com/files/article/image/${prefix}/${bookId}/${bookId}s.jpg`;
        }

        return null;
    }

    extractBookId(url: string) {
        // Extract book ID from URL like:
        // https://twkan.com/book/76222.html
        // https://twkan.com/book/76222/index.html
        // https://twkan.com/txt/76222/46362641
        const match = url.match(/\/(?:book|txt)\/(\d+)/);
        return match ? match[1] : null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        // Remove common unwanted elements
        util.removeChildElementsMatchingSelector(
            element,
            "script, .ads, .ad, .advertisement, #ad, .social-share, .share-buttons, " +
                ".txtcenter, .adsbygoogle, ins.adsbygoogle",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    // Note: getInformationEpubItemChildNodes intentionally not defined
    // to skip info page (DOMPurify not available in this extension build)
}
