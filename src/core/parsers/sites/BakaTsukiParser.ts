import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { UIText, ErrorLog, CoverImageUI, ProgressBar, main } from "../runtime";
import { ImageCollector, type ParserPreferences } from "../image-collector";
import { EpubItem, EpubItemSupplier, type EpubMetaInfo } from "../epub-items";

/*
  Parses "Full Text" web page on www.baka-tsuki.org
*/

parserFactory.registerManualSelect(
    "Baka-Tsuki Full Text Page",
    () => new BakaTsukiParser(new BakaTsukiImageCollector()),
);

export class BakaTsukiImageCollector extends ImageCollector {
    constructor() {
        super();
        this.selectImageUrlFromImagePage = this.getHighestResImageUrlFromImagePage;
    }

    override onUserPreferencesUpdate(userPreferences: ParserPreferences) {
        super.onUserPreferencesUpdate(userPreferences);
        if (userPreferences.highestResolutionImages.value) {
            this.selectImageUrlFromImagePage = this.getHighestResImageUrlFromImagePage;
        } else {
            this.selectImageUrlFromImagePage = this.getReducedResImageUrlFromImagePage;
        }
    }

    getReducedResImageUrlFromImagePage(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("div.fullImageLink img");
        return img === null ? null : util.resolveRelativeUrl(dom.baseURI, img.src);
    }

    getHighestResImageUrlFromImagePage(dom: Document) {
        const link = dom.querySelector<HTMLAnchorElement>("div.fullMedia a");
        return link === null ? null : link.href;
    }
}

//==============================================================

interface BakaTsukiContentItem {
    nodes: Node[];
}

export class BakaTsukiParser extends Parser {
    constructor(imageCollector?: ImageCollector) {
        super(imageCollector);
        this.state.firstPageDom = null;
    }

    static register() {
        parserFactory.reregister(
            "baka-tsuki.org",
            () => new BakaTsukiParser(new BakaTsukiImageCollector()),
        );
    }

    rebuildImagesToFetch() {
        // needed with Baka-Tsuki, in case user hits "Build EPUB" a second time
        this.imageCollector.reset();
        const rawContent = this.state.firstPageDom
            ? this.findContent(this.state.firstPageDom)
            : null;
        if (!rawContent) {
            return;
        }
        const content = rawContent.cloneNode(true) as Element;
        this.removeUnwantedElementsFromContentElement(content);
        this.imageCollector.findImagesUsedInDocument(content);
        this.imageCollector.setCoverImageUrl(CoverImageUI.getCoverImageUrl());
    }

    populateImageTable() {
        const enable =
            (document.getElementById("coverFromUrlCheckboxInput") as HTMLInputElement | null)
                ?.checked ?? false;
        CoverImageUI.onCoverFromUrlClick(enable, this.imageCollector.imageInfoList);
    }

    static splitContentOnHeadingTags(content: Element): BakaTsukiContentItem[] {
        const items: BakaTsukiContentItem[] = [];
        let nodesInItem: Node[] = [];
        for (let i = 0; i < content.childNodes.length; ++i) {
            const child = content.childNodes[i];
            if (!child) {
                continue;
            }
            const node = util.wrapRawTextNode(child);
            if (BakaTsukiParser.isChapterStart(node)) {
                BakaTsukiParser.appendToItems(items, nodesInItem);
                nodesInItem = [];
            }
            nodesInItem.push(node);
        }
        BakaTsukiParser.appendToItems(items, nodesInItem);
        return items;
    }

    static isChapterStart(node: Node) {
        return util.isHeaderTag(node);
    }

    static appendToItems(items: BakaTsukiContentItem[], nodesInItem: Node[]) {
        BakaTsukiParser.removeTrailingWhiteSpace(nodesInItem);
        if (0 < nodesInItem.length) {
            items.push({ nodes: nodesInItem });
        }
    }

    static removeTrailingWhiteSpace(nodesInItem: Node[]) {
        let i = nodesInItem.length - 1;
        while (0 <= i && util.isElementWhiteSpace(nodesInItem[i]!)) {
            nodesInItem.pop();
            --i;
        }
    }

    static itemsToEpubItems(
        items: BakaTsukiContentItem[],
        startAt: number,
        sourceUrl: string,
    ): EpubItem[] {
        // ToDo: when have image files, this will probably need to be redone.
        let index = startAt;
        return items.map(function (item) {
            const epubItem = new EpubItem(sourceUrl);
            epubItem.setIndex(index);
            epubItem.nodes = item.nodes;
            ++index;
            return epubItem;
        });
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.querySelector("h1.firstHeading");
    }

    override extractSeriesInfo(dom: Document, metaInfo: EpubMetaInfo) {
        // assumes <title> element text is "<series name>:Volume <series index> - Baka Tsuki"
        const title = dom.title.trim();
        const splitIndex = title.indexOf(":");
        if (0 < splitIndex) {
            metaInfo.seriesName = title.substring(0, splitIndex);
            metaInfo.seriesIndex = this.extractVolumeIndex(title.substring(splitIndex));
        }
    }

    extractVolumeIndex(volumeString: string) {
        let volumeIndex = "";
        for (const ch of volumeString) {
            if ("0" <= ch && ch <= "9") {
                volumeIndex += ch;
            }
        }
        return volumeIndex;
    }

    override findContent(dom: Document): Element | null {
        return dom.querySelector("div.mw-content-ltr");
    }

    override onLoadFirstPage(url: string, firstPageDom: Document) {
        this.state.firstPageDom = firstPageDom;
        this.state.chapterListUrl = url;

        const rawContent = this.findContent(firstPageDom);
        if (!rawContent) {
            return;
        }
        const content = rawContent.cloneNode(true) as Element;
        this.removeUnwantedElementsFromContentElement(content);
        this.imageCollector.findImagesUsedInDocument(content);
        this.populateImageTable();
    }

    override populateUIImpl() {
        {
            const el = document.getElementById("highestResolutionImagesRow");
            if (el) el.hidden = false;
        }
        const el = document.getElementById("unSuperScriptAlternateTranslations");
        if (el) el.hidden = false;
        {
            const el = document.getElementById("imageSection");
            if (el) el.hidden = false;
        }
        {
            const el = document.getElementById("outputSection");
            if (el) el.hidden = true;
        }
        {
            const el = document.getElementById("translatorRow");
            if (el) el.hidden = false;
        }
        {
            const el = document.getElementById("fileAuthorAsRow");
            if (el) el.hidden = false;
        }
        {
            const el = document.getElementById("coverFromUrlCheckboxInput");
            if (el) el.onclick = this.populateImageTable.bind(this);
        }
    }

    override epubItemSupplier() {
        const firstPageDom = this.state.firstPageDom;
        const rawContent = firstPageDom ? this.findContent(firstPageDom) : null;
        if (!firstPageDom || !rawContent) {
            return new EpubItemSupplier(this, [], this.imageCollector);
        }
        const content = rawContent.cloneNode(true) as Element;
        this.removeUnwantedElementsFromContentElement(content);
        util.fixBlockTagsNestedInInlineTags(content);
        this.replaceImageTags(content);
        util.removeUnusedHeadingLevels(content);
        if (this.userPreferences.unSuperScriptAlternateTranslations.value) {
            BakaTsukiParser.unSuperScriptAlternateTranslations(content);
        }
        util.prepForConvertToXhtml(content);
        util.removeEmptyDivElements(content);
        const epubItems = this.splitContentIntoEpubItems(content, firstPageDom.baseURI);
        BakaTsukiParser.fixupInternalHyperLinks(epubItems);
        return new EpubItemSupplier(this, epubItems, this.imageCollector);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeScriptableElements(element);

        // discard table of contents (will generate one from tags later)
        util.removeElements(element.querySelectorAll("div#toc"));

        // remove "Jump Up" text that appears beside the up arrow from translator notes
        util.removeElements(element.querySelectorAll("span.cite-accessibility-label"));

        util.removeComments(element);
        BakaTsukiParser.removeUnwantedTable(element);

        // hyperlinks that allow editing text
        util.removeElements(element.querySelectorAll("span.mw-editsection"));
    }

    // There's a table at end of content, with links to other stories on Baka Tsuki.
    // It's not wanted in the EPUB
    static removeUnwantedTable(element: Element) {
        // sometimes the target table has other tables nested in it.
        const tables = [...element.querySelectorAll("table")];
        let endTable = tables[tables.length - 1];
        if (endTable) {
            let node: ParentNode | null = endTable;
            while (node.parentNode !== null) {
                node = node.parentNode;
                if (node instanceof Element && node.tagName === "TABLE") {
                    endTable = node as HTMLTableElement;
                }
            }
            if (BakaTsukiParser.isTableContainsHyperLinks(endTable)) {
                endTable.remove();
            }
        }
    }

    static isTableContainsHyperLinks(tableElement: Element) {
        return tableElement.querySelector("a") !== null;
    }

    replaceImageTags(element: Element) {
        BakaTsukiParser.stripGalleryBox(element);
        this.imageCollector.replaceImageTags(element);
    }

    // remove gallery text and move images out of the gallery box so images can take full screen.
    static stripGalleryBox(element: Element) {
        const galleryBoxes = [...element.querySelectorAll("li.gallerybox")];
        const firstParent = galleryBoxes[0]?.parentNode;
        if (firstParent instanceof Element) {
            BakaTsukiParser.removeTextBeforeGallery(firstParent);
        }

        // move images out of the <ul> gallery
        const garbage = new Set<Element>();
        for (const listItem of galleryBoxes) {
            util.removeElements(listItem.querySelectorAll("div.gallerytext"));

            const gallery = listItem.parentNode;
            if (gallery instanceof Element && gallery.parentNode && listItem.firstElementChild) {
                garbage.add(gallery);
                gallery.parentNode.insertBefore(listItem.firstElementChild, gallery);
            }
        }

        // throw away rest of gallery  (note sometimes there are multiple galleries)
        for (const node of garbage) {
            node.remove();
        }
    }

    static removeTextBeforeGallery(gallery: Element) {
        let previous = gallery.previousElementSibling;
        while (previous != null && !util.isHeaderTag(previous)) {
            const temp = previous.previousElementSibling;
            if (previous.tagName.toLowerCase() === "p") {
                previous.remove();
            }
            previous = temp;
        }
    }

    splitContentIntoEpubItems(content: Element, sourceUrl: string) {
        this.flattenContent(content);
        let items = BakaTsukiParser.splitContentOnHeadingTags(content);
        items = this.consolidateItems(items);
        items = this.discardItemsWithNoVisibleContent(items);
        return BakaTsukiParser.itemsToEpubItems(items, 0, sourceUrl);
    }

    flattenContent(content: Element) {
        // most pages have all header tags as immediate children of the content element
        // where this is not the case, flatten them so that they are.
        for (let i = 0; i < content.childNodes.length; ++i) {
            const node = content.childNodes[i];
            if (node && this.nodeNeedsToBeFlattened(node)) {
                util.flattenNode(node);
                --i;
            }
        }
    }

    nodeNeedsToBeFlattened(node: Node) {
        const numHeaders = this.numberOfHeaderTags(node);
        return 1 < numHeaders || (numHeaders === 1 && !BakaTsukiParser.isChapterStart(node));
    }

    numberOfHeaderTags(node: Node) {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT);
        let count = 0;
        do {
            if (BakaTsukiParser.isChapterStart(walker.currentNode)) {
                ++count;
            }
        } while (walker.nextNode());
        return count;
    }

    // If an item only holds a heading element, combine with following epubItem.
    // e.g. We're dealing with <h1> followed by <h2>
    consolidateItems(items: BakaTsukiContentItem[]): BakaTsukiContentItem[] {
        const lastItem = items[items.length - 1];
        if (!lastItem) {
            return [];
        }
        const newItems: BakaTsukiContentItem[] = [lastItem];
        let i = items.length - 2;
        while (0 <= i) {
            const item = items[i];
            if (item && item.nodes.length === 1 && item.nodes[0] && newItems[0]) {
                newItems[0].nodes.unshift(item.nodes[0]);
            } else if (item) {
                newItems.unshift(item);
            }
            --i;
        }
        return newItems;
    }

    discardItemsWithNoVisibleContent(items: BakaTsukiContentItem[]) {
        return items.filter((item) => this.hasVisibleContent(item.nodes));
    }

    hasVisibleContent(nodes: Node[]) {
        for (const node of nodes) {
            if (!util.isElementWhiteSpace(node)) {
                return true;
            }
        }

        // if get here, no visible content
        return false;
    }

    static fixupInternalHyperLinks(epubItems: EpubItem[]) {
        const targets = BakaTsukiParser.findLinkTargets(epubItems);
        BakaTsukiParser.findAndFixHyperLinks(epubItems, targets);
    }

    static findLinkTargets(epubItems: EpubItem[]) {
        const targets = new Map<string, string>();
        BakaTsukiParser.walkEpubItemsWithElements(epubItems, targets, BakaTsukiParser.recordTarget);
        return targets;
    }

    static findAndFixHyperLinks(epubItems: EpubItem[], targets: Map<string, string>) {
        BakaTsukiParser.walkEpubItemsWithElements(epubItems, targets, BakaTsukiParser.fixHyperlink);
    }

    static walkEpubItemsWithElements(
        epubItems: EpubItem[],
        targets: Map<string, string>,
        processFoundNode: (node: Element, targets: Map<string, string>, zipHref: string) => void,
    ) {
        for (const epubItem of epubItems) {
            for (const element of (epubItem.nodes ?? []).filter(
                (e): e is Element => e.nodeType === Node.ELEMENT_NODE,
            )) {
                const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT);

                // assume first header tag we find is title of the chapter.
                if (util.isHeaderTag(element) && epubItem.chapterTitle === null) {
                    epubItem.chapterTitle = element.textContent;
                }
                do {
                    processFoundNode(
                        walker.currentNode as Element,
                        targets,
                        util.makeRelative(epubItem.getZipHref()),
                    );
                } while (walker.nextNode());
            }
        }
    }

    static unSuperScriptAlternateTranslations(element: Element) {
        for (const s of util.getElements(element, "span", (s) =>
            BakaTsukiParser.isPsudoSuperScriptSpan(s),
        )) {
            const sibling = s.nextSibling;
            if (sibling instanceof Element && sibling.tagName.toLowerCase() === "span") {
                sibling.textContent =
                    (sibling.textContent ?? "") + " (" + (s.textContent ?? "") + ")";
                s.remove();
            }
        }
    }

    static isPsudoSuperScriptSpan(element: HTMLElement) {
        const top = element.style.top;
        return top != null && 0 < top.length && top[0] === "-";
    }

    static recordTarget(node: Element, targets: Map<string, string>, zipHref: string) {
        if (node.id !== "") {
            targets.set(node.id, zipHref);
        }
    }

    static fixHyperlink(node: Element, targets: Map<string, string>, _unused: string) {
        if (node.tagName === "A") {
            const anchor = node as HTMLAnchorElement;
            const targetId = util.extractHashFromUri(anchor.href);
            const targetZipHref = targetId ? targets.get(targetId) : undefined;
            if (targetZipHref != null) {
                anchor.href = targetZipHref + "#" + targetId;
            }
        }
    }

    onFetchImagesClicked() {
        if (0 === this.imageCollector.imageInfoList.length) {
            ErrorLog.showErrorMessage(UIText.Error.noImagesFound);
        } else {
            this.fetchContent();
        }
    }

    override fetchContent() {
        this.rebuildImagesToFetch();
        this.setUiToShowLoadingProgress(this.imageCollector.numberOfImagesToFetch());
        return this.imageCollector
            .fetchImages(
                () => this.updateProgressBarOneStep(),
                this.state.firstPageDom?.baseURI ?? "",
            )
            .then(function () {
                main.getPackEpubButton().disabled = false;
            })
            .catch(function (err) {
                ErrorLog.log(err);
            });
    }

    override updateProgressBarOneStep() {
        ProgressBar.updateValue(1);
    }
}

//==============================================================

BakaTsukiParser.register();
