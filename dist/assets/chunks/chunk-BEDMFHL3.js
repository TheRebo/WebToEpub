var f=new Map,d;function T(o){d=o,f.clear()}function L(){let o=d?.getUILanguage?.();return o&&o.length>0?o:"en"}function p(o,e){let t=e===void 0?o:`${o}|${JSON.stringify(e)}`,n=f.get(t);if(n!==void 0)return n;let r="";if(d)try{r=d.getMessage(o,e)}catch{r=""}return r||(d&&console.warn(`[kintsugi] Missing translation for "${o}".`),r=o),f.set(t,r),r}function A(o,e){return p(o,e)}var I={popupChapterCount:"popupChapterCountOne",workbenchRangeCount:"workbenchRangeCountOne",optionsLibraryMeta:"optionsLibraryMetaOne",optionsLibraryImported:"optionsLibraryImportedOne"};function U(o,e,t=[]){let n=L(),r;try{r=new Intl.PluralRules(n).select(e)}catch{r=e===1?"one":"other"}let a=r==="one"?I[o]:o,s;try{s=e.toLocaleString(n)}catch{s=String(e)}return p(a,[s,...t])}var l=class extends HTMLElement{root;static styles;static observedAttributes=[];constructor(){super(),this.root=this.attachShadow({mode:"open"}),this.applyStyles()}connectedCallback(){this.render(),this.#e(),this.#t?.(),this.#t=H(()=>this.#e())}disconnectedCallback(){this.#t?.(),this.#t=void 0}attributeChangedCallback(e,t,n){this.render()}applyStyles(){let e=this.styleText;if(!e)return;if(D(this.root)){let n=new CSSStyleSheet;n.replaceSync(e),this.root.adoptedStyleSheets=[...this.root.adoptedStyleSheets,n];return}if(this.root.querySelector("style[data-kintsugi]"))return;let t=document.createElement("style");t.dataset.kintsugi="",t.textContent=e,this.root.prepend(t)}focus(e){this.root.querySelector("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")?.focus(e)}get styleText(){return this.constructor.styles??""}#e(){M()?this.setAttribute("data-reduced-motion",""):this.removeAttribute("data-reduced-motion")}#t;setText(e,t){e.textContent=t??""}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}get label(){return this.getAttribute("aria-label")}set label(e){e===null?this.removeAttribute("aria-label"):this.setAttribute("aria-label",e)}get disabled(){return this.hasAttribute("disabled")}set disabled(e){e?this.setAttribute("disabled",""):this.removeAttribute("disabled")}};function g(o,e){customElements.get(o)||customElements.define(o,e)}function D(o){return"adoptedStyleSheets"in o&&"replaceSync"in CSSStyleSheet.prototype}function M(){return document.documentElement?.getAttribute("data-reduce-motion")==="true"?!0:typeof window.matchMedia=="function"?window.matchMedia("(prefers-reduced-motion: reduce)").matches:!1}function H(o){let e=document.documentElement;return!e||typeof MutationObserver>"u"?()=>{}:(h||(h=new MutationObserver(()=>{let t=M();for(let n of b)n(t)}),h.observe(e,{attributes:!0,attributeFilter:["data-reduce-motion"]})),b.add(o),()=>{b.delete(o),b.size===0&&(h?.disconnect(),h=void 0)})}var h,b=new Set;function E(o,e){let t=A(o);return t&&t!==o?t:e}var y={book:["M4 4.5A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 0 4 22.5v-18Z","M4 17.5A2.5 2.5 0 0 1 6.5 15H20"],"chevron-down":["m6 9 6 6 6-6"],"chevron-right":["m9 6 6 6-6 6"],"chevron-left":["m15 6-6 6 6 6"],check:["m5 13 4 4L19 7"],close:["M6 6l12 12M18 6L6 18"],download:["M12 3v12","m7 11 5 5 5-5","M4 20h16"],filter:["M3 5h18l-7 8v6l-4 2v-8L3 5Z"],image:["M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z","m3 16 4.5-4.5 3 3L15 10l6 6","M8.5 9.5h.01"],info:["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z","M12 11v5","M12 8h.01"],invert:["M7 4v16","M17 4v16","M7 12h10"],link:["M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7","M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"],list:["M8 6h13M8 12h13M8 18h13","M3.5 6h.01M3.5 12h.01M3.5 18h.01"],menu:["M4 6h16M4 12h16M4 18h16"],minus:["M6 12h12"],pause:["M9 5v14M15 5v14"],play:["m7 4 12 8-12 8V4Z"],plus:["M12 5v14M5 12h14"],refresh:["M20 12a8 8 0 1 1-2.3-5.7","M20 4v5h-5"],search:["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z","m21 21-4.3-4.3"],settings:["M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z","M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"],sparkle:["m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z","m18.5 15.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"],spinner:["M12 3a9 9 0 1 0 9 9"],warning:["M10.3 4.3 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z","M12 9v4","M12 17h.01"],wrench:["M14.7 6.3a4 4 0 0 0 5 5l-9 9a2.8 2.8 0 0 1-4-4l9-9Z","m14.7 6.3-3-3"],"empty-circle":["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"],"half-circle":["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z","M12 3a9 9 0 0 1 0 18Z"],"filled-circle":["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"],"check-circle":["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z","m8.5 12 2.5 2.5 4.5-5"],"alert-triangle":["M10.3 4.3 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z","M12 9v4","M12 17h.01"],"arrow-right":["M4 12h16","m14 6 6 6-6 6"],"external-link":["M14 4h6v6","m20 4-9 9","M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"],lock:["M7 10V7a5 5 0 0 1 10 0v3","M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"],shield:["M12 2 4 5.5V11c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5.5L12 2Z"]};var G=Object.keys(y);function u(o,e=20){let t="http://www.w3.org/2000/svg",n=document.createElementNS(t,"svg");n.setAttribute("viewBox","0 0 24 24"),n.setAttribute("width",String(e)),n.setAttribute("height",String(e)),n.setAttribute("fill","none"),n.setAttribute("stroke","currentColor"),n.setAttribute("stroke-width","2"),n.setAttribute("stroke-linecap","round"),n.setAttribute("stroke-linejoin","round"),n.setAttribute("aria-hidden","true"),n.setAttribute("focusable","false");for(let r of y[o]??y.info){let a=document.createElementNS(t,"path");a.setAttribute("d",r),n.appendChild(a)}return n}var F=`
:host {
    display: inline-flex;
    --_bg: transparent;
    --_fg: var(--text);
    --_border: transparent;
    --_pad-x: var(--space-4);
    --_height: var(--control-height-md);
    --_font: var(--text-sm);
    --_radius: var(--radius-md);
    --_transition: background-color var(--dur-instant) var(--ease-out),
                   border-color var(--dur-instant) var(--ease-out),
                   color var(--dur-instant) var(--ease-out);
}

:host([hidden]) { display: none; }

button {
    position: relative;
    /* Fills the host, so a page that sizes the element sizes the button. */
    flex: 1 1 auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-width: 0;
    height: var(--_height);
    padding: 0 var(--_pad-x);
    border: 1px solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_bg);
    color: var(--_fg);
    font-family: var(--font-sans);
    font-size: var(--_font);
    font-weight: var(--weight-medium);
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition: var(--_transition);
    -webkit-appearance: none;
    appearance: none;
}

button:active:not(:disabled) { transform: scale(0.98); }
button:disabled { cursor: not-allowed; }

/* Variants */
:host([variant="primary"]) button {
    --_bg: var(--accent);
    --_fg: var(--text-on-accent);
    --_border: transparent;
}
:host([variant="primary"]) button:hover:not(:disabled) { --_bg: var(--accent-hover); }
:host([variant="primary"]) button:active:not(:disabled) { --_bg: var(--accent-active); }

:host([variant="secondary"]) button {
    --_bg: var(--surface);
    --_fg: var(--text);
    --_border: var(--border-strong);
}
:host([variant="secondary"]) button:hover:not(:disabled) {
    --_bg: var(--control-hover);
    --_border: var(--text-muted);
}

:host([variant="ghost"]) button {
    --_bg: transparent;
    --_fg: var(--text-secondary);
    --_border: transparent;
}
:host([variant="ghost"]) button:hover:not(:disabled) {
    --_bg: var(--control-hover);
    --_fg: var(--text);
}

:host([variant="danger"]) button {
    --_bg: var(--danger);
    --_fg: var(--text-on-danger);
    --_border: transparent;
}
:host([variant="danger"]) button:hover:not(:disabled) { --_bg: var(--danger); filter: brightness(1.1); }

:host([variant="subtle"]) button {
    --_bg: var(--accent-subtle);
    --_fg: var(--accent-text);
    --_border: transparent;
}
:host([variant="subtle"]) button:hover:not(:disabled) { --_bg: var(--accent-subtle); filter: brightness(0.97); }

/* Sizes */
:host([size="sm"]) button {
    --_height: 28px;
    --_pad-x: var(--space-3);
    --_font: var(--text-xs);
    --_radius: var(--radius-sm);
}
:host([size="lg"]) button {
    --_height: 42px;
    --_pad-x: var(--space-5);
    --_font: var(--text-base);
}

/* Icon-only */
:host([icon-only]) button { padding: 0; width: var(--_height); }

/* The focus ring lives on the inner button so it follows the shape. */
button:focus-visible {
    outline: 2px solid transparent;
    box-shadow: var(--ring);
}

/* Disabled uses tokens, never opacity, so it stays legible in dark mode. */
:host([disabled]) button {
    --_bg: var(--surface-sunken);
    --_fg: var(--text-muted);
    --_border: var(--border);
}

/* The spinner keeps the button's width stable. */
.spinner {
    width: 1em;
    height: 1em;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: k-spin 0.7s linear infinite;
    flex-shrink: 0;
}

@keyframes k-spin { to { transform: rotate(360deg); } }

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own "[data-reduce-motion="true"] *" rule cannot pierce the
 * shadow boundary, so the component mirrors the preference onto its host.
 */
:host([data-reduced-motion]) .spinner {
    animation: none;
    border-right-color: currentColor;
    opacity: 0.6;
}
:host([data-reduced-motion]) button:active:not(:disabled) { transform: none; }

@media (prefers-reduced-motion: reduce) {
    .spinner { animation: none; border-right-color: currentColor; opacity: 0.6; }
    button:active:not(:disabled) { transform: none; }
}

/*
 * The content wrapper.
 *
 * The label and the slotted content live in one wrapper so that the loading
 * state can fade out the whole of the button's text in one go.
 */
.content {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
}

/*
 * The label.
 *
 * The text is kept in the button even while it is loading, so that the
 * accessible name survives; the spinner is drawn over it.
 */
.label {
    overflow: hidden;
    text-overflow: ellipsis;
}

/*
 * The label is only shown when there is no slotted content.
 *
 * The hiding is done with a component rule rather than the "hidden"
 * attribute, because the document's "[hidden] { display: none !important }"
 * rule does not pierce the shadow boundary and the user-agent rule it
 * replaces is not guaranteed to win against an author rule.
 *
 * The text is clipped rather than removed with "display: none", so that it
 * stays in the accessibility tree. A button whose only name came from the
 * label attribute would otherwise be announced as an unlabelled button
 * whenever something was slotted into it.
 */
.label[data-suppressed="true"] {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
}

/*
 * While loading, the text is made transparent rather than hidden.
 *
 * "display: none" and "visibility: hidden" would both take the text out of
 * the accessibility tree, and the accessible name is exactly what a screen
 * reader needs when the button is busy. Opacity leaves the text in the tree
 * and in the layout, so the button also keeps its width.
 */
:host([loading]) .content {
    opacity: 0;
}

/*
 * The spinner sits over the label rather than replacing it, so that the
 * button does not change width when it enters the loading state.
 */
:host([loading]) .spinner {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
}
`,S=class extends l{static styles=F;static observedAttributes=["variant","size","disabled","loading","icon-only","icon","label","aria-label"];button;connectedCallback(){super.connectedCallback(),this.addEventListener("click",this.#o)}disconnectedCallback(){this.removeEventListener("click",this.#o),super.disconnectedCallback()}render(){this.button||(this.button=document.createElement("button"),this.button.type="button",this.root.appendChild(this.button));let e=this.button,t=this.hasAttribute("loading"),n=this.disabled||t;e.disabled=n,e.setAttribute("aria-busy",t?"true":"false");let r=this.getAttribute("aria-label");if(r?e.setAttribute("aria-label",r):e.removeAttribute("aria-label"),e.replaceChildren(),t){let i=document.createElement("span");i.className="spinner",i.setAttribute("aria-hidden","true"),e.appendChild(i)}else{let i=this.getAttribute("icon");i&&e.appendChild(u(i,this.getAttribute("size")==="sm"?16:20))}let a=document.createElement("span");a.className="content";let s=this.getAttribute("label");if(s){let i=document.createElement("span");i.className="label",i.textContent=s,a.appendChild(i)}let c=document.createElement("slot");c.addEventListener("slotchange",this.#n),a.appendChild(c),e.appendChild(a),this.#e()}#e(){let t=this.button?.querySelector(".label");t&&(t.dataset.suppressed=String(this.#t()))}#t(){for(let e of Array.from(this.childNodes)){if(e.nodeType===Node.TEXT_NODE){if((e.textContent??"").trim()!=="")return!0;continue}if(e.nodeType===Node.ELEMENT_NODE)return!0}return!1}get text(){return this.getAttribute("label")}set text(e){e===null?this.removeAttribute("label"):this.setAttribute("label",e)}focus(e){this.button?.focus(e)}#o=e=>{if(this.disabled||this.hasAttribute("loading")){e.preventDefault(),e.stopPropagation();return}this.emit("k-click",{original:e})};#n=()=>{this.#e()}};g("k-button",S);var _=`
:host {
    display: block;
    pointer-events: none;
}

.toast {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 260px;
    max-width: 380px;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--surface-raised);
    color: var(--text);
    box-shadow: var(--shadow-2);
    pointer-events: auto;
    overflow: hidden;
    animation: k-toast-in var(--dur-base) var(--ease-out);
}

.toast[data-leaving="true"] {
    animation: k-toast-out var(--dur-base) var(--ease-out) forwards;
}

.icon { flex-shrink: 0; color: var(--text-muted); }
.toast[data-variant="success"] .icon { color: var(--success); }
.toast[data-variant="error"] .icon { color: var(--danger); }
.toast[data-variant="warning"] .icon { color: var(--warning); }

.text {
    flex: 1;
    min-width: 0;
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
}

.action {
    flex-shrink: 0;
    border: none;
    background: transparent;
    color: var(--accent-text);
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    cursor: pointer;
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-sm);
}

.action:hover { background: var(--accent-subtle); }
.action:focus-visible { outline: 2px solid transparent; box-shadow: var(--ring); }

.close {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: var(--radius-xs);
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
}

.close:hover { background: var(--bg-subtle); color: var(--text); }
.close:focus-visible { outline: 2px solid transparent; box-shadow: var(--ring); }

.timer {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2px;
    width: 100%;
    background: var(--accent);
    transform-origin: left center;
    animation: k-timer linear forwards;
}

@keyframes k-toast-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
}

@keyframes k-toast-out {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(8px); }
}

@keyframes k-timer {
    from { transform: scaleX(1); }
    to { transform: scaleX(0); }
}

@media (prefers-reduced-motion: reduce) {
    .toast, .toast[data-leaving="true"] { animation: none; }
    .timer { animation: none; }
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) .toast,
:host([data-reduced-motion]) .toast[data-leaving="true"] { animation: none; }
:host([data-reduced-motion]) .timer { animation: none; }
`,P={info:"info",success:"check-circle",warning:"warning",error:"alert-triangle"},k=class extends l{static styles=_;static observedAttributes=["message","variant","duration","action-label"];#e;#t=0;#o=0;#n=0;#r=!1;#a;render(){let e=this.getAttribute("variant")??"info",t=Number(this.getAttribute("duration")??6e3);this.root.replaceChildren(),this.#r=!1,this.#i();let n=document.createElement("div");n.className="toast",n.dataset.variant=e,n.setAttribute("role",e==="error"?"alert":"status"),n.setAttribute("aria-live",e==="error"?"assertive":"polite");let r=document.createElement("span");r.className="icon",r.setAttribute("aria-hidden","true"),r.appendChild(u(P[e],18));let a=document.createElement("span");a.className="text",n.appendChild(r),n.appendChild(a);let s=this.getAttribute("action-label");if(s){let i=document.createElement("button");i.type="button",i.className="action",i.textContent=s,i.addEventListener("click",()=>{this.emit("k-action",{}),this.dismiss()}),n.appendChild(i)}let c=document.createElement("button");if(c.type="button",c.className="close",c.setAttribute("aria-label",E("commonDismiss","Dismiss")),c.appendChild(u("close",14)),c.addEventListener("click",()=>this.dismiss()),n.appendChild(c),t>0){let i=document.createElement("span");i.className="timer",i.setAttribute("aria-hidden","true"),i.style.animationDuration=`${t}ms`,n.appendChild(i);let m=new Set,x=v=>{m.size===0&&(this.#l(t),i.style.animationPlayState="paused"),m.add(v)},C=v=>{!m.delete(v)||m.size>0||(i.style.animationPlayState="running",this.#d(t))};n.addEventListener("mouseenter",()=>x("pointer")),n.addEventListener("mouseleave",()=>C("pointer")),n.addEventListener("focusin",()=>x("focus")),n.addEventListener("focusout",()=>C("focus"))}this.root.appendChild(n),this.#s(),this.#c(t)}#s(){let e=this.getAttribute("message")??"",t=this.root.querySelector(".text");if(!t)return;let n=++this.#n,r=()=>{n===this.#n&&(t.textContent=e)};this.isConnected?queueMicrotask(r):r()}#c(e){e<=0||(this.#i(),this.#t=e,this.#o=N(),this.#e=setTimeout(()=>this.dismiss(),e))}#l(e){if(this.#e===void 0)return;let t=N()-this.#o;clearTimeout(this.#e),this.#e=void 0,this.#t=Math.max(0,Math.min(e,e-t))}#d(e){if(e<=0)return;let t=this.#t;if(this.#i(),t<=0){this.dismiss();return}this.#e=setTimeout(()=>this.dismiss(),t)}#i(){this.#e!==void 0&&(clearTimeout(this.#e),this.#e=void 0)}dismiss(){if(this.#r)return;this.#r=!0,this.#i();let e=this.root.querySelector(".toast");e?(e.dataset.leaving="true",this.#a=setTimeout(()=>this.remove(),O(this))):this.remove(),this.emit("k-dismiss",{})}connectedCallback(){if(this.parentElement===this.ownerDocument.body){V(this.ownerDocument).appendChild(this);return}super.connectedCallback()}disconnectedCallback(){this.#i(),this.#a!==void 0&&(clearTimeout(this.#a),this.#a=void 0),super.disconnectedCallback()}};function N(){return typeof performance<"u"&&typeof performance.now=="function"?performance.now():Date.now()}function O(o){try{let e=getComputedStyle(o).getPropertyValue("--dur-base").trim(),t=Number.parseFloat(e);if(Number.isFinite(t)&&t>0)return t}catch{}return 200}g("k-toast",k);var R="k-toast-stack";function V(o){let e=o.getElementById(R);return e||(e=o.createElement("div"),e.id=R,Object.assign(e.style,{position:"fixed",right:"var(--space-5)",bottom:"var(--space-5)",zIndex:"var(--z-toast)",display:"flex",flexDirection:"column",alignItems:"flex-end",gap:"var(--space-3)",pointerEvents:"none",maxWidth:"calc(100vw - 2 * var(--space-5))"}),o.body.appendChild(e)),e}var w=class{#e;#t;#o="system";#n="light";start(){this.#e||(this.#e=window.matchMedia("(prefers-color-scheme: dark)"),this.#t=()=>this.#r(),this.#e.addEventListener("change",this.#t))}stop(){this.#e&&this.#t&&this.#e.removeEventListener("change",this.#t),this.#e=void 0,this.#t=void 0}get theme(){return this.#o}get resolvedTheme(){return this.#n}applySettings(e){this.#o=e.theme,document.documentElement.dataset.accent=e.accent,document.documentElement.dataset.density=e.density,document.documentElement.dataset.reduceMotion=String(e.reduceMotion),this.#r()}#r(){let e=this.#e?.matches??!1;this.#n=this.#o==="system"?e?"dark":"light":this.#o,document.documentElement.dataset.theme=this.#n}},J=new w;function W(){let o=globalThis,e=o.browser?.i18n??o.chrome?.i18n;if(!(!e||typeof e.getMessage!="function"))return e}function oe(o){let e=W();T(e);let t=e?.getUILanguage?.();if(t&&(document.documentElement.lang=t),o){let n=p(o),r=p("appName");document.title=n===r?r:`${n} \xB7 ${r}`}}export{p as a,A as b,U as c,l as d,g as e,E as f,u as g,J as h,oe as i};
