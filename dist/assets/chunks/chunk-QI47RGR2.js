import{d as s,e as o}from"./chunk-BEDMFHL3.js";var c=`
:host {
    display: block;
}

:host([hidden]) { display: none; }

.skeleton {
    height: var(--_height, 16px);
    width: var(--_width, 100%);
    border-radius: var(--radius-xs);
    background: linear-gradient(
        90deg,
        var(--surface-sunken) 25%,
        var(--bg-subtle) 50%,
        var(--surface-sunken) 75%
    );
    background-size: 200% 100%;
    animation: k-shimmer 1.2s linear infinite;
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) .skeleton { animation: none; }

@keyframes k-shimmer {
    from { background-position: 200% 0; }
    to { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
    .skeleton { animation: none; }
}
`,a=class extends s{static styles=c;static observedAttributes=["height","width","radius"];render(){let e=this.root.querySelector(".skeleton");e||(this.root.replaceChildren(),e=document.createElement("div"),e.className="skeleton",e.setAttribute("aria-hidden","true"),this.root.appendChild(e));let t=this.getAttribute("height"),i=this.getAttribute("width"),r=this.getAttribute("radius");t?e.style.setProperty("--_height",t):e.style.removeProperty("--_height"),i?e.style.setProperty("--_width",i):e.style.removeProperty("--_width"),r?e.style.setProperty("--radius-xs",r):e.style.removeProperty("--radius-xs")}};o("k-skeleton",a);var l=`
:host { display: inline-flex; }
:host([hidden]) { display: none; }

label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    cursor: pointer;
    font-size: var(--text-base);
    color: var(--text);
}

input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
}

.track {
    position: relative;
    width: 34px;
    height: 20px;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    background: var(--border-strong);
    transition: background-color var(--dur-base) var(--ease-out);
}

.thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--surface);
    box-shadow: var(--shadow-1);
    transition: transform var(--dur-base) var(--ease-out);
}

input:checked + .track { background: var(--accent); }
input:checked + .track .thumb { transform: translateX(14px); }

input:focus-visible + .track { box-shadow: var(--ring); }

:host([disabled]) label { cursor: not-allowed; color: var(--text-muted); }
:host([disabled]) .track { background: var(--surface-sunken); }
:host([disabled]) .thumb { background: var(--border-strong); }

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) .track,
:host([data-reduced-motion]) .thumb { transition: none; }

@media (prefers-reduced-motion: reduce) {
    .track, .thumb { transition: none; }
}
`,d=class extends s{static styles=l;static observedAttributes=["checked","disabled","label","aria-label"];input;render(){this.input||(this.root.replaceChildren(),this.input=document.createElement("input"),this.input.type="checkbox",this.input.setAttribute("role","switch"),this.#e()),this.input.checked=this.hasAttribute("checked"),this.input.disabled=this.hasAttribute("disabled");let e=this.getAttribute("aria-label");e?this.input.setAttribute("aria-label",e):this.input.removeAttribute("aria-label");let t=this.root.querySelector(".text");t&&(t.textContent=this.getAttribute("label")??"")}#e(){let e=this.input,t=document.createElement("label"),i=document.createElement("span");i.className="track",i.setAttribute("aria-hidden","true");let r=document.createElement("span");r.className="thumb",i.appendChild(r);let n=document.createElement("span");n.className="text",n.textContent=this.getAttribute("label")??"",t.appendChild(e),t.appendChild(i),t.appendChild(n),this.root.appendChild(t),e.addEventListener("change",()=>{this.toggleAttribute("checked",e.checked),this.emit("k-change",{checked:e.checked})})}get text(){return this.getAttribute("label")}set text(e){e===null?this.removeAttribute("label"):this.setAttribute("label",e);let t=this.root.querySelector(".text");t&&(t.textContent=e??"")}get checked(){return this.hasAttribute("checked")}set checked(e){this.toggleAttribute("checked",e),this.input&&(this.input.checked=e)}focus(e){this.input?.focus(e)}};o("k-switch",d);
