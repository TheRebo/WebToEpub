/**
 * The icon set.
 *
 * One set, drawn on a 24×24 grid with a 2 px stroke, round caps and round
 * joins. Icons inherit `currentColor` and never hardcode a colour, so they
 * work in every theme without a second variant.
 *
 * The paths are written as plain data rather than as individual components,
 * because a component per icon would mean a custom element per glyph and a
 * custom element registration for every use.
 */

/** The names of the icons in the set. */
export type IconName =
    | "book"
    | "chevron-down"
    | "close"
    | "download"
    | "filter"
    | "image"
    | "info"
    | "list"
    | "refresh"
    | "search"
    | "settings"
    | "spinner"
    | "warning"
    | "wrench"
    | "empty-circle"
    | "half-circle"
    | "filled-circle"
    | "check-circle"
    | "alert-triangle"
    | "arrow-right"
    | "lock"
    | "shield"
    | "keyboard"
    | "edit"
    | "palette"
    | "bookmark"
    | "file-text"
    | "sliders"
    | "code";

/** The path data for each icon. */
const PATHS: Record<IconName, string[]> = {
    book: [
        "M4 4.5A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 0 4 22.5v-18Z",
        "M4 17.5A2.5 2.5 0 0 1 6.5 15H20",
    ],
    "chevron-down": ["m6 9 6 6 6-6"],
    close: ["M6 6l12 12M18 6L6 18"],
    download: ["M12 3v12", "m7 11 5 5 5-5", "M4 20h16"],
    filter: ["M3 5h18l-7 8v6l-4 2v-8L3 5Z"],
    image: [
        "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
        "m3 16 4.5-4.5 3 3L15 10l6 6",
        "M8.5 9.5h.01",
    ],
    info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 11v5", "M12 8h.01"],
    list: ["M8 6h13M8 12h13M8 18h13", "M3.5 6h.01M3.5 12h.01M3.5 18h.01"],
    refresh: ["M20 12a8 8 0 1 1-2.3-5.7", "M20 4v5h-5"],
    search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z", "m21 21-4.3-4.3"],
    settings: [
        "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
        "M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z",
    ],
    spinner: ["M12 3a9 9 0 1 0 9 9"],
    warning: [
        "M10.3 4.3 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z",
        "M12 9v4",
        "M12 17h.01",
    ],
    wrench: ["M14.7 6.3a4 4 0 0 0 5 5l-9 9a2.8 2.8 0 0 1-4-4l9-9Z", "m14.7 6.3-3-3"],
    "empty-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"],
    "half-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 3a9 9 0 0 1 0 18Z"],
    "filled-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"],
    "check-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m8.5 12 2.5 2.5 4.5-5"],
    "alert-triangle": [
        "M10.3 4.3 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z",
        "M12 9v4",
        "M12 17h.01",
    ],
    "arrow-right": ["M4 12h16", "m14 6 6 6-6 6"],
    lock: [
        "M7 10V7a5 5 0 0 1 10 0v3",
        "M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z",
    ],
    shield: ["M12 2 4 5.5V11c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5.5L12 2Z"],
    keyboard: [
        "M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z",
        "M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8",
    ],
    edit: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"],
    palette: [
        "M12 21a9 9 0 1 1 9-9c0 2.2-1.6 3.5-3.4 3.5H16a1.5 1.5 0 0 0-1.1 2.5c.6.7.2 3-2.9 3Z",
        "M7.5 10.5h.01M10.5 7.5h.01M15.5 8.5h.01",
    ],
    bookmark: ["M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"],
    "file-text": [
        "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z",
        "M14 2v6h6",
        "M8 13h8M8 17h5",
    ],
    sliders: ["M4 6h16M4 12h16M4 18h16", "M8 4v4M16 10v4M11 16v4"],
    code: ["m16 18 6-6-6-6", "m8 6-6 6 6 6"],
};

/**
 * Paths that should be filled with `currentColor` so every chapter state
 * carries a distinct silhouette even without colour (WCAG 1.4.1).
 */
const FILLED_PATHS: Partial<Record<IconName, string[]>> = {
    "half-circle": ["M12 3a9 9 0 0 1 0 18Z"],
    "filled-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"],
};

/**
 * The icon element for a name, as an SVG element.
 *
 * The SVG is built node by node rather than parsed from a markup string.
 * The paths are literal constants, so neither approach is a security
 * question — but building the tree directly means the extension linter's
 * `innerHTML` check stays quiet and the icon set cannot grow a string
 * injection by accident.
 */
export function createIcon(name: IconName, size = 20): SVGElement {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    for (const d of PATHS[name] ?? PATHS.info) {
        const path = document.createElementNS(namespace, "path");
        path.setAttribute("d", d);
        svg.appendChild(path);
    }
    for (const d of FILLED_PATHS[name] ?? []) {
        const path = document.createElementNS(namespace, "path");
        path.setAttribute("d", d);
        path.setAttribute("fill", "currentColor");
        path.setAttribute("stroke", "none");
        svg.appendChild(path);
    }
    return svg;
}
