import{a as ne,b as hr}from"./chunks/chunk-6XOAP7DD.js";import{a as pe,b as u,c as Ar,d as Lr}from"./chunks/chunk-L5BJJIXP.js";import{a as _r}from"./chunks/chunk-TG3ZMGGS.js";import{a as Tr}from"./chunks/chunk-ZHQDDVZC.js";import{e as xr,h as Cr,j as b}from"./chunks/chunk-AFAYBJ5G.js";import"./chunks/chunk-QI47RGR2.js";import{a as o,b as Er,c as Sr,d as y,e as x,f as S,g as h,h as _e,i as Mr}from"./chunks/chunk-BEDMFHL3.js";import{d as pr}from"./chunks/chunk-JWVZIZ47.js";import{f as ur,k as vr,l as wr,m as kr,o as yr}from"./chunks/chunk-J3T6YOEW.js";import{c as mr,h as gr,i as fr,k as br}from"./chunks/chunk-A2H6F6JD.js";var Gr=`
:host {
    display: inline-flex;
}

:host([hidden]) { display: none; }

label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    cursor: pointer;
    font-size: var(--text-base);
    color: var(--text);
    min-width: 0;
}

input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
}

.box {
    position: relative;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    border: 1.5px solid var(--border-strong);
    border-radius: var(--radius-xs);
    background: var(--surface-raised);
    transition: background-color var(--dur-instant) var(--ease-out),
                border-color var(--dur-instant) var(--ease-out);
}

.box svg {
    position: absolute;
    inset: 0;
    margin: auto;
    opacity: 0;
    transform: scale(0.7);
    transition: opacity var(--dur-instant) var(--ease-out),
                transform var(--dur-instant) var(--ease-out);
    color: var(--text-on-accent);
}

.box .check, .box .dash { position: absolute; inset: 0; margin: auto; }
.box .check svg, .box .dash svg { position: static; margin: 0; }

input:checked + .box {
    background: var(--accent);
    border-color: var(--accent);
}

input:checked + .box .check {
    opacity: 1;
    transform: scale(1);
}

input:indeterminate + .box {
    background: var(--accent);
    border-color: var(--accent);
}

input:indeterminate + .box .dash {
    opacity: 1;
}

input:focus-visible + .box {
    box-shadow: var(--ring);
}

:host([disabled]) label {
    cursor: not-allowed;
    color: var(--text-muted);
}

:host([disabled]) .box {
    background: var(--surface-sunken);
    border-color: var(--border);
}

.text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) .box svg { transition: none; transform: none; }

@media (prefers-reduced-motion: reduce) {
    .box svg { transition: none; transform: none; }
}
`,Ne=class extends y{static styles=Gr;static observedAttributes=["checked","indeterminate","disabled","label"];input;render(){this.input||(this.root.replaceChildren(),this.input=document.createElement("input"),this.input.type="checkbox",this.#e());let e=this.input;e.checked=this.hasAttribute("checked"),e.indeterminate=this.hasAttribute("indeterminate"),e.disabled=this.hasAttribute("disabled");let t=this.root.querySelector(".text");t&&(t.textContent=this.getAttribute("label")??"")}#e(){let e=this.input,t=document.createElement("label"),r=document.createElement("span");r.className="box",r.setAttribute("aria-hidden","true");let s=document.createElement("span");s.className="check",s.appendChild(h("check",12)),r.appendChild(s);let a=document.createElement("span");a.className="dash",a.appendChild(h("minus",12)),r.appendChild(a);let l=document.createElement("span");l.className="text",t.appendChild(e),t.appendChild(r),t.appendChild(l),this.root.appendChild(t),e.addEventListener("change",()=>{this.toggleAttribute("checked",e.checked),this.removeAttribute("indeterminate"),this.emit("k-change",{checked:e.checked})})}get text(){return this.getAttribute("label")}set text(e){e===null?this.removeAttribute("label"):this.setAttribute("label",e);let t=this.root.querySelector(".text");t&&(t.textContent=e??"")}get checked(){return this.hasAttribute("checked")}set checked(e){this.toggleAttribute("checked",e),this.input&&(this.input.checked=e)}get indeterminate(){return this.hasAttribute("indeterminate")}set indeterminate(e){this.toggleAttribute("indeterminate",e),this.input&&(this.input.indeterminate=e)}focus(e){this.input?.focus(e)}};x("k-checkbox",Ne);var Vr=`
:host {
    display: flex;
    justify-content: center;
    padding: var(--space-8) var(--space-5);
}

:host([hidden]) { display: none; }

.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    max-width: 360px;
    text-align: center;
}

.illustration {
    width: 96px;
    height: 96px;
    color: var(--border-strong);
    margin-bottom: var(--space-2);
}

.heading {
    margin: 0;
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
    color: var(--text);
}

.description {
    font-size: var(--text-sm);
    color: var(--text-secondary);
    line-height: var(--leading-relaxed);
}

.actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-3);
}
`,Fe=class extends y{static styles=Vr;static observedAttributes=["heading","description","illustration","action-label"];render(){let e=this.getAttribute("illustration")??"book";this.root.replaceChildren();let t=document.createElement("div");t.className="empty";let r=document.createElement("div");r.className="illustration",r.setAttribute("aria-hidden","true"),r.appendChild(h(e,96));let s=document.createElement("h3");s.className="heading",s.textContent=this.getAttribute("heading")??"";let a=document.createElement("p");a.className="description",a.textContent=this.getAttribute("description")??"",t.appendChild(r),t.appendChild(s),t.appendChild(a);let l=this.getAttribute("action-label");if(l){let c=document.createElement("div");c.className="actions";let d=document.createElement("k-button");d.setAttribute("variant","primary"),d.setAttribute("size","sm"),d.textContent=l,c.appendChild(d),t.appendChild(c)}this.root.appendChild(t)}};x("k-empty",Fe);var Nr={idle:"empty-circle",queued:"half-circle",fetching:"spinner",loaded:"filled-circle",downloaded:"check-circle",failed:"alert-triangle"},Yr=new Map(Object.entries(Nr).map(([n,e])=>[e,n]));function Be(n){switch(n){case"queued":return S("chapterStateQueued","Queued");case"fetching":return S("chapterStateFetching","Fetching");case"loaded":return S("chapterStateLoaded","Loaded");case"downloaded":return S("chapterStateDownloaded","Downloaded");case"failed":return S("chapterStateFailed","Failed");case"idle":default:return S("chapterStateNotStarted","Not started")}}var Qr=8,Xr=`
:host {
    position: relative;
    /*
     * The rows are absolutely positioned inside a spacer of a computed
     * height, so the host needs a size of its own \u2014 otherwise it collapses
     * and the rows spill out of the panel.
     *
     * The containment is deliberately "content" rather than "strict":
     * "strict" implies "size", which makes the element's size independent of
     * its contents and stops the flex algorithm from sizing it at all. The
     * list is a flex item that has to grow with the panel.
     */
    flex: 1 1 0;
    min-height: 240px;
    contain: content;
    /*
     * The host is a flex column, and the viewport is its only child. The
     * viewport has to fill the host and stop there: a viewport with no
     * height of its own grows to fit the rows, and a viewport that is as
     * tall as its contents cannot scroll at all \u2014 the scroll range is
     * zero, and the user cannot reach the chapters below the fold.
     */
    display: flex;
    flex-direction: column;
}

:host([hidden]) { display: none; }

.viewport {
    position: relative;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    border-radius: var(--radius-sm);
    /*
     * The viewport is the flex item that fills the host. It may not grow
     * past the host \u2014 that is the whole point of the list \u2014 and it may not
     * be pushed up by its contents either, so its minimum height is zero.
     */
    flex: 1 1 0;
    min-height: 0;
}

/* The viewport is the list's tab stop; the document's focus rule does not
   reach into the shadow root, so the ring is drawn here. */
.viewport:focus-visible {
    outline: 2px solid transparent;
    box-shadow: inset 0 0 0 var(--focus-ring-width) var(--focus-ring);
}

.spacer {
    position: relative;
    width: 100%;
    /*
     * The rows are absolutely positioned, so a margin on the spacer is the
     * only way to give the first and last row some breathing room. The
     * virtualiser adds the same offset to the spacer's height, so the scroll
     * range stays exact.
     */
    margin-block: var(--space-2);
}

.rows {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
}

.row {
    display: grid;
    grid-template-columns: 28px 20px minmax(0, 1fr) 56px;
    align-items: center;
    gap: var(--space-2);
    height: var(--row-height);
    padding: 0 var(--space-3);
    border-bottom: 1px solid var(--border-subtle);
    cursor: pointer;
    user-select: none;
    transition: background-color var(--dur-instant) var(--ease-out);
}

/* A ticked row is shown by its checkbox. Tinting the whole row as well turned
   a fully selected book (the usual case) into one block of accent colour. */
.row:hover { background: var(--control-hover); }

/*
 * The checkbox is drawn with borders and a background rather than with a
 * glyph, so the check mark is a pseudo-element. It inherits the current
 * text colour.
 */
.check {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin: 0 auto;
    border: 1.5px solid var(--border-strong);
    border-radius: var(--radius-xs);
    background: var(--surface-raised);
    color: var(--text-on-accent);
    transition: background-color var(--dur-instant) var(--ease-out),
                border-color var(--dur-instant) var(--ease-out);
}

.row[data-selected="true"] .check {
    border-color: var(--accent);
    background: var(--accent);
}

.check[data-indeterminate="true"]::after {
    content: "";
    width: 8px;
    height: 2px;
    border-radius: 1px;
    background: currentColor;
}

.row[data-selected="true"] .check:not([data-indeterminate="true"])::after {
    content: "";
    width: 4px;
    height: 8px;
    margin-top: -2px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
}

.state {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
}

.row[data-state="loaded"] .state { color: var(--success); }
.row[data-state="downloaded"] .state { color: var(--success); }
.row[data-state="failed"] .state { color: var(--danger); }
.row[data-state="fetching"] .state { color: var(--accent); }

.state svg[data-spin="true"] {
    animation: k-spin 0.7s linear infinite;
}

@keyframes k-spin { to { transform: rotate(360deg); } }

.title {
    font-size: var(--text-xs);
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.meta {
    font-size: var(--text-2xs);
    color: var(--text-muted);
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.row:focus-visible {
    outline: 2px solid transparent;
    box-shadow: var(--ring);
    border-radius: var(--radius-xs);
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own "[data-reduce-motion="true"] *" rule cannot pierce the
 * shadow boundary, so the component mirrors the preference onto its host
 * and stops the spinner itself.
 */
:host([data-reduced-motion]) .state svg[data-spin="true"] { animation: none; }
:host([data-reduced-motion]) .row { transition: none; }

@media (prefers-reduced-motion: reduce) {
    .state svg[data-spin="true"] { animation: none; }
    .row { transition: none; }
}
`,Ie=class extends y{static styles=Xr;static observedAttributes=["row-height","overscan"];#e=[];#t=new Map;#n=0;#i=0;#o=32;#d=6;viewport;rows;spacer;render(){this.viewport||(this.root.replaceChildren(),this.viewport=document.createElement("div"),this.viewport.className="viewport",this.viewport.setAttribute("role","listbox"),this.viewport.setAttribute("aria-multiselectable","true"),this.viewport.tabIndex=0,this.spacer=document.createElement("div"),this.spacer.className="spacer",this.spacer.setAttribute("role","presentation"),this.rows=document.createElement("div"),this.rows.className="rows",this.rows.setAttribute("role","presentation"),this.spacer.appendChild(this.rows),this.viewport.appendChild(this.spacer),this.root.appendChild(this.viewport),this.viewport.addEventListener("scroll",this.#v,{passive:!0}),this.viewport.addEventListener("keydown",this.#c));let e=this.getAttribute("row-height"),t=Number.parseFloat(getComputedStyle(this).getPropertyValue("--row-height"));this.#o=e?Number(e):Number.isFinite(t)&&t>0?t:32,this.#d=Number(this.getAttribute("overscan")??6);let r=this.getAttribute("aria-label");r?this.viewport.setAttribute("aria-label",r):this.viewport.removeAttribute("aria-label"),this.rows&&this.#a()}setItems(e){let t=Jr(this.#e,e);this.#e=e,this.#t=new Map(e.map(r=>[r.id,r])),this.#n=Math.min(this.#n,Math.max(0,e.length-1)),t||(this.#i=0,this.viewport&&(this.viewport.scrollTop=0)),this.#a()}get items(){return this.#e}setState(e,t){let r=this.#t.get(e);r&&(r.icon=Nr[t],r.state=t,r.accessibleName=`${r.title}, ${Be(t)}`,this.#a())}toggleSelection(e){let t=this.#t.get(e);t&&(t.selected=!t.selected,this.#a(),this.emit("k-select",{id:e,selected:t.selected}))}setAllSelected(e){for(let t of this.#e)t.selected=e;this.#a(),this.emit("k-select-all",{selected:e})}get selectedCount(){return this.#e.filter(e=>e.selected).length}#a(){if(!this.rows||!this.spacer||!this.viewport)return;let e=this.#e.length;this.#i=Math.min(this.#i,Math.max(0,e-1)),this.spacer.style.height=`${e*this.#o+Qr*2}px`;let t=this.viewport.clientHeight||400,r=Math.ceil(t/this.#o),s=Math.max(0,this.#i-this.#d),a=Math.min(e,this.#i+r+this.#d),l=this.#m(),c=document.createDocumentFragment();for(let d=s;d<a;d+=1)c.appendChild(this.#g(this.#e[d],d));this.rows.replaceChildren(c),l!==void 0&&this.#h(l)}#m(){if(!this.rows)return;let e=this.root.activeElement;if(!(e instanceof HTMLElement)||!this.rows.contains(e))return;let t=Number(e.dataset.index);return Number.isInteger(t)?t:void 0}#g(e,t){let r=document.createElement("div");r.className="row",r.setAttribute("role","option"),r.setAttribute("aria-selected",String(e.selected??!1)),r.setAttribute("aria-setsize",String(this.#e.length)),r.setAttribute("aria-posinset",String(t+1)),r.dataset.selected=String(e.selected??!1),r.dataset.state=e.state??(e.icon?Yr.get(e.icon):void 0)??"idle",r.dataset.index=String(t),r.style.position="absolute",r.style.top=`${t*this.#o}px`,r.style.left="0",r.style.right="0",r.tabIndex=-1;let s=document.createElement("span");s.className="check",s.setAttribute("aria-hidden","true"),e.indeterminate&&(s.dataset.indeterminate="true");let a=document.createElement("span");if(a.className="state",a.setAttribute("aria-hidden","true"),e.icon){let d=h(e.icon,16);e.icon==="spinner"&&(d.dataset.spin="true"),a.appendChild(d)}let l=document.createElement("span");l.className="title",l.textContent=e.title,l.title=e.title;let c=document.createElement("span");return c.className="meta",c.textContent=e.meta??"",r.appendChild(s),r.appendChild(a),r.appendChild(l),r.appendChild(c),r.setAttribute("aria-label",e.accessibleName??e.title),r.addEventListener("click",()=>{this.#n=t,this.toggleSelection(e.id),this.#u()}),r.addEventListener("focus",()=>{this.#n=t,this.#u()}),r.addEventListener("dblclick",()=>{this.emit("k-edit",{id:e.id,index:t})}),r}#u(){this.#n=Math.min(this.#n,Math.max(0,this.#e.length-1))}#c=e=>{let t=this.#e.length-1;if(t<0)return;let r=this.#n;switch(e.key){case"ArrowDown":r=Math.min(t,this.#n+1);break;case"ArrowUp":r=Math.max(0,this.#n-1);break;case"Home":r=0;break;case"End":r=t;break;case" ":e.preventDefault(),this.toggleSelection(this.#e[this.#n].id);return;case"Enter":{let s=this.#e[this.#n];this.emit("k-edit",{id:s.id,index:this.#n});return}default:return}e.preventDefault(),this.#n=r,this.#s(r),this.#a(),this.#h(r)};#s(e){if(!this.viewport)return;let t=e*this.#o,r=t+this.#o,s=this.viewport.scrollTop,a=s+this.viewport.clientHeight;t<s?this.viewport.scrollTop=t:r>a&&(this.viewport.scrollTop=r-this.viewport.clientHeight)}#h(e){if(!this.rows||!this.viewport)return;let t=this.#f(e);t||(this.#s(e),this.#i=e,this.#a(),t=this.#f(e)),t?.focus()}#f(e){if(this.rows)return this.rows.querySelector(`[data-index="${e}"]`)??void 0}#v=()=>{if(!this.viewport)return;let e=Math.floor(this.viewport.scrollTop/this.#o);e!==this.#i&&(this.#i=e,this.#n=e,this.#a())}};function Jr(n,e){if(e.length<n.length)return!1;for(let t=0;t<n.length;t+=1)if(n[t]?.id!==e[t]?.id)return!1;return!0}x("k-list",Ie);var Zr=`
:host { display: block; }
:host([hidden]) { display: none; }

details {
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--surface);
    overflow: hidden;
}

summary {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    cursor: pointer;
    list-style: none;
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
    letter-spacing: 0.02em;
    color: var(--text);
    user-select: none;
    transition: background-color var(--dur-instant) var(--ease-out);
}

summary::-webkit-details-marker { display: none; }
summary:hover { background: var(--bg-subtle); }
summary:focus-visible { outline: 2px solid transparent; box-shadow: var(--ring); }

.title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.summary-text {
    font-size: var(--text-xs);
    font-weight: var(--weight-regular);
    color: var(--text-muted);
    flex-shrink: 0;
}

.chevron {
    flex-shrink: 0;
    color: var(--text-muted);
    transition: transform var(--dur-base) var(--ease-out);
}

details[open] .chevron { transform: rotate(180deg); }

.body {
    padding: 0 var(--space-4) var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) .chevron { transition: none; }

@media (prefers-reduced-motion: reduce) {
    .chevron { transition: none; }
}
`,He=class extends y{static styles=Zr;static observedAttributes=["heading","summary","open"];details;titleNode;summaryNode;render(){this.details||(this.root.replaceChildren(),this.details=document.createElement("details"),this.#t()),this.details.open=this.hasAttribute("open"),this.details.ontoggle=this.#n,this.#e()}#e(){this.titleNode&&(this.titleNode.textContent=this.getAttribute("heading")??""),this.summaryNode&&(this.summaryNode.textContent=this.getAttribute("summary")??"")}#t(){let e=this.details,t=document.createElement("summary"),r=document.createElement("span");r.className="title",this.titleNode=r;let s=document.createElement("span");s.className="summary-text",this.summaryNode=s;let a=document.createElement("span");a.className="chevron",a.setAttribute("aria-hidden","true"),a.appendChild(h("chevron-down",16)),t.appendChild(r),t.appendChild(s),t.appendChild(a);let l=document.createElement("div");l.className="body";let c=document.createElement("slot");l.appendChild(c),e.appendChild(t),e.appendChild(l),this.root.appendChild(e)}#n=()=>{let e=this.details?.open??!1;this.toggleAttribute("open",e),this.emit("k-toggle",{open:e})}};x("k-panel",He);var en={idle:"empty-circle",queued:"half-circle",fetching:"spinner",loaded:"filled-circle",downloaded:"check-circle",failed:"alert-triangle"};function Fr(n){n.replaceChildren();let e=i("div","k-shell");n.appendChild(e);let t=i("header","k-app-bar"),r=i("div","k-app-bar__mark"),s=h("book",20);r.appendChild(s);let a=i("span","");a.textContent=o("appName"),r.appendChild(a);let l=i("div","workbench-title"),c=i("h1","workbench-title__name"),d=i("span","workbench-title__author");l.append(c,d);let g=i("div","workbench-actions"),p=document.createElement("k-button");p.setAttribute("variant","primary"),p.setAttribute("size","md"),p.setAttribute("icon","download"),p.textContent=o("workbenchPack");let C=i("span","workbench-actions__hint");C.setAttribute("aria-live","polite"),g.append(C,p),t.append(r,l,g),e.appendChild(t);let B=i("div","workbench-layout"),m=i("aside","workbench-sidebar"),T=i("main","workbench-main");B.append(m,T),e.appendChild(B);let k=i("div","access-banner");k.setAttribute("role","status"),k.hidden=!0;let f=i("div","access-banner__icon");f.setAttribute("aria-hidden","true"),f.appendChild(h("lock",18));let Oe=i("div","access-banner__body"),We=i("p","access-banner__title");We.textContent=o("accessTitle");let qe=i("p","access-banner__text");qe.textContent=o("accessText");let je=i("p","access-banner__host");Oe.append(We,qe,je);let H=document.createElement("k-button");H.setAttribute("variant","primary"),H.setAttribute("size","sm"),H.textContent=o("accessGrant"),k.append(f,Oe,H),T.appendChild(k);let P=i("div","workbench-error");P.setAttribute("role","alert"),P.hidden=!0;let ve=i("span","workbench-error__icon");ve.setAttribute("aria-hidden","true"),ve.appendChild(h("alert-triangle",18));let $e=i("p","workbench-error__text");P.append(ve,$e),T.appendChild(P);let we=i("details","workbench-panel");we.open=!0;let Ge=i("summary","workbench-panel__summary"),Ve=i("h2","workbench-panel__title");Ve.textContent=o("workbenchStoryDetails");let Ye=i("span","workbench-panel__chevron");Ye.appendChild(h("chevron-down",16)),Ge.append(Ve,Ye);let Qe=i("div","workbench-panel__body"),Xe=i("div","story-fields");Qe.appendChild(Xe);let Je=v(o("workbenchFieldTitle"),"story-title"),Ze=v(o("workbenchFieldAuthor"),"story-author"),et=v(o("workbenchFieldUrl"),"story-url"),tt=i("div","story-field__row"),R=document.createElement("k-button");R.setAttribute("variant","secondary"),R.setAttribute("size","md"),R.textContent=o("workbenchLoadStory"),tt.append(et.wrapper,R);let rt=i("p","story-field__hint");rt.textContent=o("workbenchFieldUrlHint");let nt=i("div","story-field__group");nt.append(tt,rt);let D=document.createElement("select");D.id="story-language",D.className="story-field__input";for(let he of _r){let re=document.createElement("option");re.value=he.code,re.textContent=he.name,D.appendChild(re)}let Ur=nn(o("workbenchFieldLanguage"),D),st=v(o("workbenchFieldFilename"),"story-filename"),it=i("div","story-field__group"),ot=i("div","story-field__row"),E=document.createElement("button");E.type="button",E.className="story-field__reset",E.setAttribute("aria-label",o("workbenchResetFilename")),E.title=o("workbenchResetFilename"),E.appendChild(h("refresh",14)),ot.append(st.wrapper,E),it.appendChild(ot),Xe.append(nt,Je.wrapper,Ze.wrapper,Ur,it),we.append(Ge,Qe),m.appendChild(we);let at=i("details","workbench-panel"),lt=i("summary","workbench-panel__summary"),ct=i("h2","workbench-panel__title");ct.textContent=o("workbenchCover");let zr=i("span","workbench-panel__badge"),dt=i("span","workbench-panel__chevron");dt.appendChild(h("chevron-down",16)),lt.append(ct,zr,dt);let ut=i("div","workbench-panel__body"),ht=i("div","cover-row"),ke=i("div","cover-preview");ke.setAttribute("aria-hidden","true");let pt=i("div","cover-side"),mt=v(o("workbenchCoverUrl"),"cover-url"),gt=i("div","cover-actions"),A=document.createElement("k-button");A.setAttribute("variant","ghost"),A.setAttribute("size","sm"),A.textContent=o("workbenchRemoveCover"),A.hidden=!0,gt.append(A),pt.append(mt.wrapper,gt),ht.append(ke,pt),ut.appendChild(ht),at.append(lt,ut),m.appendChild(at);let ft=i("details","workbench-panel"),bt=i("summary","workbench-panel__summary"),vt=i("h2","workbench-panel__title");vt.textContent=o("workbenchOptions");let wt=i("span","workbench-panel__chevron");wt.appendChild(h("chevron-down",16)),bt.append(vt,wt);let kt=i("div","workbench-panel__body"),yt=i("div","option-rows"),ye=document.createElement("k-switch"),xt=i("div","option-row"),Ct=i("div","option-row__label");Ct.textContent=o("workbenchIncludeAuthorNotes"),ye.setAttribute("aria-label",o("workbenchIncludeAuthorNotes")),xt.append(Ct,ye);let xe=document.createElement("k-switch"),Et=i("div","option-row"),St=i("div","option-row__label");St.textContent=o("workbenchIncludeTocPage"),xe.setAttribute("aria-label",o("workbenchIncludeTocPage")),Et.append(St,xe);let L=document.createElement("button");L.type="button",L.className="workbench-link",L.textContent=o("workbenchMoreOptions"),L.appendChild(h("arrow-right",14));let Tt=i("p","option-rows__hint");Tt.textContent=o("workbenchOptionsHint"),yt.append(xt,Et,Tt,L),kt.appendChild(yt),ft.append(bt,kt),m.appendChild(ft);let K=i("div","selector-banner");K.hidden=!0,K.setAttribute("role","status");let Ce=i("div","selector-banner__icon");Ce.setAttribute("aria-hidden","true"),Ce.appendChild(h("wrench",18));let At=i("div","selector-banner__body"),Lt=i("p","selector-banner__title");Lt.textContent=o("siteSelectorBannerTitle");let Mt=i("p","selector-banner__text");Mt.textContent=o("siteSelectorBannerText"),At.append(Lt,Mt);let U=document.createElement("k-button");U.setAttribute("variant","secondary"),U.setAttribute("size","sm"),U.textContent=o("siteSelectorOpen"),K.append(Ce,At,U),T.appendChild(K);let _t=i("section","chapters-panel"),Nt=i("header","chapters-header"),Ee=document.createElement("label");Ee.className="chapters-header__select";let z=document.createElement("input");z.type="checkbox",z.id="select-all-chapters",z.setAttribute("aria-label",o("workbenchSelectAll")),Ee.appendChild(z);let Ft=i("h2","chapters-header__title");Ft.textContent=o("workbenchChapters");let It=i("span","chapters-header__count"),Or=i("div","chapters-header__spacer");Nt.append(Ee,Ft,It,Or);let se=document.createElement("k-list");se.className="chapters-list",se.setAttribute("aria-label",o("workbenchChapters"));let ie=i("div","workbench-state");ie.hidden=!0;let Bt=document.createElement("k-skeleton");Bt.setAttribute("rows","8"),ie.appendChild(Bt);let Se=i("div","workbench-state"),Ht=i("div","workbench-state__icon");Ht.appendChild(h("book",24));let Pt=i("p","workbench-state__title");Pt.textContent=o("workbenchNoStoryHere");let Rt=i("p","workbench-state__body");Rt.textContent=o("workbenchNoStoryHint");let O=document.createElement("k-button");O.setAttribute("variant","secondary"),O.setAttribute("size","md"),O.textContent=o("siteSelectorOpen"),Se.append(Ht,Pt,Rt,O);let oe=i("div","workbench-state");oe.hidden=!0;let Dt=i("p","workbench-state__title");Dt.textContent=o("filterNoMatches");let W=document.createElement("k-button");W.setAttribute("variant","secondary"),W.setAttribute("size","md"),W.textContent=o("filterClearAll"),oe.append(Dt,W);let Kt=i("div","chapters-body");Kt.append(ie,Se,oe,se);let Ut=i("div","chapters-toolbar"),zt=me(o("workbenchSelectAll")),Ot=me(o("workbenchSelectNone")),Wt=me(o("workbenchInvert")),Wr=i("div","chapters-toolbar__spacer"),qt=me(o("workbenchRanges")),q=document.createElement("select");q.className="chapters-toolbar__sort",q.setAttribute("aria-label",o("workbenchSortLabel"));for(let[he,re]of[["listed","workbenchSortListed"],["number","workbenchSortNumber"],["title","workbenchSortTitle"]]){let Me=document.createElement("option");Me.value=he,Me.textContent=o(re),q.appendChild(Me)}let M=document.createElement("k-button");M.setAttribute("variant","secondary"),M.setAttribute("size","sm"),M.setAttribute("icon","filter"),M.textContent=o("workbenchFilter"),Ut.append(zt,Ot,Wt,Wr,q,qt,M),_t.append(Nt,Kt,Ut),T.appendChild(_t);let _=i("footer","status-bar");_.hidden=!0,_.setAttribute("role","status"),_.setAttribute("aria-live","polite");let jt=i("div","status-bar__icon"),$t=i("div","status-bar__body"),Gt=i("span","status-bar__label"),Vt=i("span","status-bar__count"),Te=i("div","status-bar__track"),Yt=i("div","status-bar__fill");Te.appendChild(Yt);let Qt=i("span","status-bar__percent"),Xt=i("span","status-bar__detail");$t.append(Gt,Vt,Te,Qt,Xt);let Jt=i("div","status-bar__actions");_.append(jt,$t,Jt),e.appendChild(_);let N=document.createElement("k-dialog");N.setAttribute("heading",o("workbenchFilter")),N.setAttribute("size","md");let Zt=i("div","filter-body"),er=v(o("filterSearch"),"filter-search"),qr=er.input,Ae=document.createElement("k-switch");Ae.setAttribute("label",o("filterUseRegex"));let tr=v(o("filterInclude"),"filter-include"),jr=tr.input,rr=v(o("filterExclude"),"filter-exclude"),$r=rr.input,ae=i("p","filter-error");ae.setAttribute("role","alert"),ae.hidden=!0;let nr=i("p","filter-count");Zt.append(er.wrapper,Ae,tr.wrapper,rr.wrapper,ae,nr),N.appendChild(Zt);let le=document.createElement("div");le.setAttribute("slot","footer"),le.className="filter-footer";let j=document.createElement("k-button");j.setAttribute("variant","ghost"),j.setAttribute("size","md"),j.textContent=o("filterClear");let $=document.createElement("k-button");$.setAttribute("variant","primary"),$.setAttribute("size","md"),$.textContent=o("filterApply"),le.append(j,$),N.appendChild(le),n.appendChild(N);let F=document.createElement("k-dialog");F.setAttribute("heading",o("siteSelectorDialogTitle")),F.setAttribute("size","md");let sr=i("div","selector-body"),ir=i("p","selector-intro");ir.textContent=o("siteSelectorIntro");let or=Re(o("siteSelectorContent"),o("siteSelectorContentHint"),"selector-content"),ar=Re(o("siteSelectorTitle"),o("siteSelectorTitleHint"),"selector-title"),lr=Re(o("siteSelectorRemove"),o("siteSelectorRemoveHint"),"selector-remove"),G=i("p","selector-status");G.setAttribute("role","status"),G.setAttribute("aria-live","polite"),G.hidden=!0,sr.append(ir,or.wrapper,ar.wrapper,lr.wrapper,G),F.appendChild(sr);let ce=document.createElement("div");ce.setAttribute("slot","footer"),ce.className="selector-footer";let V=document.createElement("k-button");V.setAttribute("variant","ghost"),V.setAttribute("size","md"),V.textContent=o("siteSelectorForget");let Y=document.createElement("k-button");Y.setAttribute("variant","ghost"),Y.setAttribute("size","md"),Y.textContent=o("siteSelectorSuggest");let Q=document.createElement("k-button");Q.setAttribute("variant","secondary"),Q.setAttribute("size","md"),Q.textContent=o("siteSelectorTest");let X=document.createElement("k-button");X.setAttribute("variant","primary"),X.setAttribute("size","md"),X.textContent=o("siteSelectorSave"),ce.append(V,Y,Q,X),F.appendChild(ce),n.appendChild(F);let I=document.createElement("k-dialog");I.setAttribute("heading",o("workbenchRangeTitle")),I.setAttribute("size","md");let cr=i("div","filter-body"),J=v(o("workbenchRangeFrom"),"range-from");J.input.type="number",J.input.min="1",J.input.inputMode="numeric";let Z=v(o("workbenchRangeTo"),"range-to");Z.input.type="number",Z.input.min="1",Z.input.inputMode="numeric";let de=i("p","filter-error");de.setAttribute("role","alert"),de.hidden=!0;let Le=i("p","filter-count");Le.setAttribute("aria-live","polite"),cr.append(J.wrapper,Z.wrapper,Le,de),I.appendChild(cr);let ue=document.createElement("div");ue.setAttribute("slot","footer"),ue.className="filter-footer";let ee=document.createElement("k-button");ee.setAttribute("variant","ghost"),ee.setAttribute("size","md"),ee.textContent=o("workbenchRangeDeselect");let te=document.createElement("k-button");te.setAttribute("variant","primary"),te.setAttribute("size","md"),te.textContent=o("workbenchRangeSelect"),ue.append(ee,te),I.appendChild(ue),n.appendChild(I);let dr=i("div","workbench-toasts");return n.appendChild(dr),{title:c,author:d,urlField:et.input,urlLoadButton:R,titleField:Je.input,authorField:Ze.input,languageField:D,filenameField:st.input,resetFilename:E,coverPreview:ke,coverUrlField:mt.input,removeCover:A,authorNotesSwitch:ye,tocPageSwitch:xe,packButton:p,selectAll:z,selectAllButton:zt,selectNoneButton:Ot,invertButton:Wt,rangesButton:qt,rangeDialog:I,rangeFrom:J.input,rangeTo:Z.input,rangeError:de,rangeCount:Le,rangeSelect:te,rangeDeselect:ee,filterButton:M,sortSelect:q,chapterCount:It,list:se,emptyState:Se,emptyAction:O,packHint:C,moreOptions:L,noMatchesState:oe,noMatchesClear:W,loadingState:ie,statusBar:_,statusLabel:Gt,statusCount:Vt,statusTrack:Te,statusFill:Yt,statusPercent:Qt,statusDetail:Xt,statusIcon:jt,statusActions:Jt,filterDialog:N,filterSearch:qr,filterRegex:Ae,filterInclude:jr,filterExclude:$r,filterCount:nr,filterError:ae,filterClear:j,filterApply:$,selectorBanner:K,selectorBannerButton:U,accessBanner:k,accessBannerHost:je,accessGrantButton:H,errorBanner:P,errorText:$e,selectorDialog:F,selectorContent:or.input,selectorTitle:ar.input,selectorRemove:lr.input,selectorSuggest:Y,selectorTest:Q,selectorSave:X,selectorForget:V,selectorStatus:G,toastHost:dr}}function Ir(n,e,t,r){if(e.story.title?(n.title.textContent=e.story.title,n.title.removeAttribute("data-placeholder")):n.title.textContent=o("appName"),n.author.textContent=e.story.author,Pe(n.titleField,e.story.title),Pe(n.authorField,e.story.author),Pe(n.filenameField,e.story.fileName),!Array.from(n.languageField.options).some(m=>m.value===e.story.language)&&e.story.language){let m=document.createElement("option");m.value=e.story.language,m.textContent=e.story.language,n.languageField.appendChild(m)}n.languageField.value=e.story.language,tn(n,e.story.coverUrl),n.accessBanner.hidden=!e.accessOrigin,n.accessBannerHost.textContent=e.accessOrigin?vr(e.accessOrigin):"",n.selectorBanner.hidden=!e.usedDefaultParser,n.errorBanner.hidden=!e.error,n.errorText.textContent=e.error??"";let l=e.progress!==void 0&&e.progress.outcome===void 0,c=r>0&&!e.loadingChapters&&!l;n.packButton.toggleAttribute("disabled",!c);let d=l?o("workbenchBusy"):e.loadingChapters?o("workbenchWaitingForChapters"):r>0?"":o("workbenchNoChaptersSelected");n.packButton.setAttribute("title",d),n.packHint.textContent=e.story.sourceUrl?d:"";let g=e.chapters.length;n.chapterCount.textContent=o("workbenchChapterCount",[String(t.length),String(g)]);let p=e.chapters.filter(m=>m.isIncludeable!==!1),C=p.filter(m=>m.selected).length;n.selectAll.checked=p.length>0&&C===p.length,n.selectAll.indeterminate=C>0&&C<p.length,n.selectAll.disabled=g===0,n.loadingState.hidden=!e.loadingChapters,n.emptyState.hidden=e.loadingChapters||g>0,n.emptyAction.hidden=!e.story.sourceUrl;let B=!e.loadingChapters&&g>0&&t.length===0;if(n.noMatchesState.hidden=!B,n.list.hidden=e.loadingChapters||g===0||B,n.sortSelect.value!==e.sort&&(n.sortSelect.value=e.sort),!e.loadingChapters&&g>0){let m=t.map(k=>{let f=e.chapters[k];return{id:String(k),title:f.title,selected:f.selected,icon:en[f.state],meta:f.size!==void 0?Ke(f.size):"",accessibleName:`${f.title}, ${Be(f.state)}`}});n.list.setItems(m)}rn(n,e)}function tn(n,e){n.removeCover.hidden=!e;let t=n.coverPreview.querySelector("img");if(!e){n.coverPreview.replaceChildren(h("image",24));return}if(t&&t.getAttribute("src")===e)return;let r=t??document.createElement("img");r.src=e,r.alt="",r.loading="lazy",r.addEventListener("error",()=>{n.coverPreview.replaceChildren(h("image",24))}),t||n.coverPreview.replaceChildren(r)}function rn(n,e){let t=e.progress;if(!t){n.statusBar.hidden=!0,n.statusActions.replaceChildren();return}let r=t.outcome;n.statusBar.hidden=!1,n.statusBar.dataset.variant=r==="success"?"success":r==="failed"?"danger":r==="cancelled"?"neutral":"running",n.statusLabel.textContent=t.message;let s=r===void 0;n.statusCount.hidden=!s,n.statusTrack.hidden=!s,n.statusPercent.hidden=!s,n.statusDetail.hidden=s||!t.detail,n.statusCount.textContent=`${t.done} / ${t.total}`,n.statusPercent.textContent=`${Math.round(t.percent)}%`,n.statusDetail.textContent=t.detail??"",n.statusFill.style.transform=`scaleX(${Math.max(0,Math.min(1,t.percent/100))})`;let a=r==="success"?"check-circle":r==="failed"?"alert-triangle":r==="cancelled"?"close":"spinner";n.statusIcon.replaceChildren(h(a,16)),s&&n.statusIcon.querySelector("svg")?.setAttribute("data-spin","true"),n.statusActions.replaceChildren();let l=(c,d,g)=>{let p=document.createElement("k-button");p.setAttribute("variant",g),p.setAttribute("size","sm"),p.dataset.action=c,p.textContent=d,n.statusActions.appendChild(p)};s?l("cancel",o("workbenchCancel"),"ghost"):(r!=="success"&&l("retry",o("workbenchRetry"),"secondary"),l("dismiss",o("workbenchDismiss"),"ghost"))}function De(n,e="",t=ne){return hr(t,{title:n,author:e})}function Ke(n){return n<1024?`${n} B`:n<1024*1024?`${(n/1024).toFixed(1)} KB`:`${(n/(1024*1024)).toFixed(1)} MB`}function Pe(n,e){n.value!==e&&(n.value=e)}function i(n,e){let t=document.createElement(n);return t.className=e,t}function v(n,e){let t=i("div","story-field"),r=i("label","story-field__label");r.htmlFor=e,r.textContent=n;let s=document.createElement("input");return s.type="text",s.id=e,s.className="story-field__input",t.append(r,s),{wrapper:t,input:s}}function nn(n,e){let t=i("div","story-field"),r=i("label","story-field__label");return r.htmlFor=e.id,r.textContent=n,t.append(r,e),t}function me(n){let e=document.createElement("k-button");return e.setAttribute("variant","ghost"),e.setAttribute("size","sm"),e.textContent=n,e}function Re(n,e,t){let r=i("div","selector-field"),s=i("label","selector-field__label");s.htmlFor=t,s.textContent=n;let a=document.createElement("input");a.type="text",a.id=t,a.className="selector-field__input",a.spellcheck=!1,a.autocomplete="off";let l=i("p","selector-field__hint");return l.id=`${t}-hint`,a.setAttribute("aria-describedby",l.id),l.textContent=e,r.append(s,a,l),{wrapper:r,input:a}}function Hr(n,e){let t=new Set(n.failed),r=[];for(let s=0;s<=n.upTo;s+=1){let a=e[s];a!==void 0&&r.push({index:a,state:t.has(s)?"failed":"loaded"})}return r}var ge=class{#e;#t=new Set;constructor(e){this.#e=e}get state(){return this.#e}subscribe(e){return this.#t.add(e),()=>this.#t.delete(e)}update(e){e(this.#e);for(let t of this.#t)t(this.#e)}setStory(e){this.update(t=>{t.story={...t.story,...e}})}setChapters(e){this.update(t=>{t.chapters=e,t.loadingChapters=!1})}setLoading(e){this.update(t=>{t.loadingChapters=e})}setUsedDefaultParser(e){this.update(t=>{t.usedDefaultParser=e})}setAccessOrigin(e){this.update(t=>{t.accessOrigin=e})}setFilter(e){this.update(t=>{t.filter={...t.filter,...e}})}setProgress(e){this.update(t=>{t.progress=e})}setError(e){this.update(t=>{t.error=e})}toggleChapter(e){this.update(t=>{let r=t.chapters[e];r&&(r.selected=!r.selected)})}setAllSelected(e){this.update(t=>{for(let r of t.chapters)r.isIncludeable&&(r.selected=e)})}invertSelection(){this.update(e=>{for(let t of e.chapters)t.isIncludeable&&(t.selected=!t.selected)})}setRange(e,t,r){this.update(s=>{let a=Math.max(0,Math.min(e,t)),l=Math.min(s.chapters.length-1,Math.max(e,t));for(let c=a;c<=l;c+=1){let d=s.chapters[c];d&&d.isIncludeable&&(d.selected=r)}})}setChapterState(e,t,r){this.update(s=>{let a=s.chapters[e];a&&(a.state=t,r!==void 0&&(a.size=r))})}get selectedCount(){return this.#e.chapters.filter(e=>e.selected).length}get visibleChapters(){let e=Ue(this.#e.chapters,this.#e.filter),t=new Set(e);return on(this.#e.chapters,this.#e.sort).filter(r=>t.has(r))}setSort(e){this.update(t=>{t.sort=e})}};function Pr(n,e,t){if(t<=0)return null;let r=Number.parseInt(n,10),s=Number.parseInt(e,10);return!Number.isFinite(r)||!Number.isFinite(s)||r<1||s<1||r>t||s>t?null:{from:Math.min(r,s),to:Math.max(r,s)}}function Rr(n){return{includeAuthorNotes:!n.removeAuthorNotes,includeTocPage:n.includeTocPage}}function Ue(n,e){let t=e.query.trim();if(!t&&e.include.length===0&&e.exclude.length===0)return n.map((c,d)=>d);let r;if(t)if(e.useRegex){let c=fe(t);if(!c)return[];r=d=>c.test(d)}else{let c=t.toLowerCase();r=d=>d.toLowerCase().includes(c)}let s=e.include.map(c=>c.toLowerCase()).filter(Boolean),a=e.exclude.map(c=>c.toLowerCase()).filter(Boolean),l=[];for(let c=0;c<n.length;c+=1){let d=n[c].title,g=d.toLowerCase();r&&!r(d)||s.length>0&&!s.some(p=>g.includes(p))||a.length>0&&a.some(p=>g.includes(p))||l.push(c)}return l}function Br(n){let e=/\d+/.exec(n);if(!e)return null;let t=Number.parseInt(e[0],10);return Number.isFinite(t)?t:null}function sn(n,e){let t=Br(n.title),r=Br(e.title);return t===null&&r===null?0:t===null?1:r===null?-1:t!==r?t-r:Dr(n,e)}function Dr(n,e){let t=n.title.toLowerCase(),r=e.title.toLowerCase();return t!==r?t<r?-1:1:n.title===e.title?0:n.title<e.title?-1:1}function on(n,e){let t=n.map((s,a)=>a);if(e==="listed")return t;let r=e==="number"?sn:Dr;return t.sort((s,a)=>{let l=r(n[s],n[a]);return l!==0?l:s-a})}function fe(n){try{return new RegExp(n,"i")}catch{return null}}function Kr(){return{story:{title:"",author:"",language:"en",coverUrl:"",description:"",sourceUrl:"",parserName:"",fileName:"untitled.epub",fileNameEdited:!1},chapters:[],loadingChapters:!1,filter:{query:"",useRegex:!1,include:[],exclude:[]},sort:"listed",usedDefaultParser:!1,accessOrigin:void 0,progress:void 0,error:void 0}}var ze=class{#e=new ge(Kr());#t;#n=new pr(br);#i;#o;#d;#a=[];#m;#g;#u=!1;#c=new Ar;constructor(e){this.#t=Fr(e),this.#e.subscribe(()=>this.#j()),this.#I()}get state(){return this.#e.state}get elements(){return this.#t}async start(){this.#i=await this.#n.get(),_e.start(),_e.applySettings(this.#i.appearance),this.#F(this.#i),this.#p();let e=an()??await gr();if(!e){this.#t.urlField.focus(),this.#p();return}await this.#h(e)}#s(e,t){Tr(e,t)}async#h(e){let t=this.#c.begin();this.#e.setError(void 0),this.#t.urlField.value=e,e!==this.#e.state.story.sourceUrl&&(this.#e.setStory({...Kr().story}),this.#e.setChapters([]),this.#e.setUsedDefaultParser(!1));let r=wr(e);if(r&&!await kr(r)){if(!this.#c.isCurrent(t))return;this.#e.setAccessOrigin(r),this.#p();return}this.#e.setAccessOrigin(void 0),await this.#C(e,t),this.#c.isCurrent(t)&&(this.#e.state.error||await this.#E(e,t))}async#f(){let e=ur(this.#t.urlField.value);if(!e){this.#e.setError(o("workbenchUrlInvalid")),this.#p();return}await this.#h(e)}async#v(){let e=this.#e.state.accessOrigin;if(!e)return;if(!await yr(e)){this.#l(o("accessDenied"),"warning");return}let r=this.#t.urlField.value;this.#e.setAccessOrigin(void 0),this.#l(o("accessGranted"),"success"),await this.#h(r)}#F(e){let t=Rr(e.story);this.#t.authorNotesSwitch.checked=t.includeAuthorNotes,this.#t.tocPageSwitch.checked=t.includeTocPage}async#C(e,t){try{let r=await b({sendMessage:s=>w(s)},"page:analyze",{url:e});if(!this.#c.isCurrent(t))return;if(!r.supported){this.#e.setError(r.error?pe(r.error):o("errorNoParser"));return}this.#e.setStory({title:r.title??"",author:r.author??"",language:r.language??this.#i?.story.defaultLanguage??"en",coverUrl:r.coverUrl??"",description:r.description??"",sourceUrl:e,parserName:r.parserName??"",fileName:De(r.title??"",r.author??"",this.#i?.story.filenameTemplate??ne),fileNameEdited:!1}),this.#e.setUsedDefaultParser(r.usedDefaultParser===!0)}catch(r){if(!this.#c.isCurrent(t))return;this.#e.setError(u(r))}}#w(e,t){if(this.#e.state.story.fileNameEdited)return{};let r=this.#i?.story.filenameTemplate??ne;return{fileName:De(e,t??this.#e.state.story.author,r)}}async#E(e,t){this.#e.setLoading(!0),this.#p();try{let r=await b({sendMessage:a=>w(a)},"chapters:list",{url:e});if(!this.#c.isCurrent(t))return;if(r.error){this.#e.setError(pe(r.error)),this.#e.setLoading(!1);return}let s=r.chapters.map(a=>({sourceUrl:a.sourceUrl,title:a.title,selected:a.isIncludeable!==!1,isIncludeable:a.isIncludeable!==!1,state:"idle"}));this.#e.setChapters(s)}catch(r){if(!this.#c.isCurrent(t))return;this.#e.setError(u(r)),this.#e.setLoading(!1)}}#I(){let e=this.#t;e.urlLoadButton.addEventListener("k-click",()=>{this.#s(()=>this.#f(),r=>this.#e.setError(u(r)))}),e.urlField.addEventListener("keydown",r=>{r.key==="Enter"&&(r.preventDefault(),this.#s(()=>this.#f(),s=>this.#e.setError(u(s))))}),e.accessGrantButton.addEventListener("k-click",()=>{this.#s(()=>this.#v(),r=>this.#l(u(r),"error"))}),e.titleField.addEventListener("input",()=>{this.#e.setStory({title:e.titleField.value,...this.#w(e.titleField.value)})}),e.authorField.addEventListener("input",()=>{this.#e.setStory({author:e.authorField.value,...this.#w(this.#e.state.story.title,e.authorField.value)})}),e.languageField.addEventListener("change",()=>{this.#e.setStory({language:e.languageField.value})}),e.filenameField.addEventListener("input",()=>{this.#e.setStory({fileName:e.filenameField.value,fileNameEdited:!0})}),e.resetFilename.addEventListener("click",()=>{this.#e.setStory({...this.#w(this.#e.state.story.title),fileNameEdited:!1})}),e.coverUrlField.addEventListener("input",()=>{this.#e.setStory({coverUrl:e.coverUrlField.value})}),e.removeCover.addEventListener("click",()=>{e.coverUrlField.value="",this.#e.setStory({coverUrl:""})}),e.authorNotesSwitch.addEventListener("k-change",r=>{let s=r.detail;this.#s(()=>this.#_("removeAuthorNotes",!s.checked),a=>this.#l(u(a),"error"))}),e.tocPageSwitch.addEventListener("k-change",r=>{let s=r.detail;this.#s(()=>this.#_("includeTocPage",s.checked),a=>this.#l(u(a),"error"))}),e.packButton.addEventListener("k-click",()=>{this.#s(()=>this.#N(),r=>this.#e.setError(u(r)))}),e.selectAll.addEventListener("change",()=>{this.#e.setAllSelected(e.selectAll.checked)}),e.list.addEventListener("k-select",r=>{let s=r.detail;this.#e.toggleChapter(Number(s.id))}),e.selectAllButton.addEventListener("k-click",()=>this.#e.setAllSelected(!0)),e.selectNoneButton.addEventListener("k-click",()=>this.#e.setAllSelected(!1)),e.invertButton.addEventListener("k-click",()=>this.#e.invertSelection()),e.rangesButton.addEventListener("k-click",()=>{this.#P()}),e.filterButton.addEventListener("k-click",()=>{this.#B()}),e.sortSelect.addEventListener("change",()=>{this.#e.setSort(e.sortSelect.value)}),e.filterRegex.addEventListener("k-change",()=>{this.#b()});for(let r of[e.filterSearch,e.filterInclude,e.filterExclude])r.addEventListener("input",()=>this.#b());e.filterClear.addEventListener("k-click",()=>{this.#T()}),e.filterApply.addEventListener("k-click",()=>{this.#H()}),e.filterDialog.addEventListener("k-close",()=>{this.#R()}),e.rangeSelect.addEventListener("k-click",()=>{this.#L(!0)}),e.rangeDeselect.addEventListener("k-click",()=>{this.#L(!1)});for(let r of[e.rangeFrom,e.rangeTo])r.addEventListener("input",()=>{this.#k()});e.noMatchesClear.addEventListener("k-click",()=>{this.#T()}),e.emptyAction.addEventListener("k-click",()=>{this.#s(()=>this.#M(),r=>this.#l(u(r),"error"))}),e.moreOptions.addEventListener("click",()=>{this.#s(()=>fr(mr("options.html")),r=>this.#l(u(r),"error"))}),e.selectorBannerButton.addEventListener("k-click",()=>{this.#s(()=>this.#M(),r=>this.#l(u(r),"error"))}),e.selectorSuggest.addEventListener("k-click",()=>{this.#s(()=>this.#D(),r=>this.#r(u(r),"error"))}),e.selectorTest.addEventListener("k-click",()=>{this.#s(()=>this.#K(),r=>this.#r(u(r),"error"))}),e.selectorSave.addEventListener("k-click",()=>{this.#s(()=>this.#U(),r=>this.#r(u(r),"error"))}),e.selectorForget.addEventListener("k-click",()=>{this.#s(()=>this.#z(),r=>this.#r(u(r),"error"))}),e.statusActions.addEventListener("k-click",r=>{let s=r.target?.closest?.("k-button")?.dataset.action;s==="cancel"?this.#s(()=>this.#q(),a=>this.#l(u(a),"error")):s==="retry"?(this.#e.setProgress(void 0),this.#s(()=>this.#N(),a=>this.#l(u(a),"error"))):s==="dismiss"&&this.#e.setProgress(void 0)})}#B(){let e=this.#t,t=this.#e.state.filter;e.filterSearch.value=t.query,e.filterInclude.value=t.include.join(", "),e.filterExclude.value=t.exclude.join(", "),e.filterRegex.toggleAttribute("checked",t.useRegex),this.#b(),e.filterDialog.open()}#b(){let e=this.#t,t=this.#S(),r=t.useRegex?fe(t.query):null;if(t.useRegex&&t.query.trim()&&!r){e.filterError.hidden=!1,e.filterError.textContent=o("filterInvalidPattern"),e.filterCount.textContent="";return}e.filterError.hidden=!0;let s=Ue(this.#e.state.chapters,t).length;e.filterCount.textContent=o("filterMatchCount",[String(s)])}#S(){let e=this.#t,t=r=>r.split(",").map(s=>s.trim()).filter(Boolean);return{query:e.filterSearch.value,useRegex:e.filterRegex.hasAttribute("checked"),include:t(e.filterInclude.value),exclude:t(e.filterExclude.value)}}#H(){let e=this.#S();if(e.useRegex&&e.query.trim()&&!fe(e.query)){this.#b();return}this.#e.setFilter(e),this.#t.filterDialog.close()}#T(){let e={query:"",useRegex:!1,include:[],exclude:[]};this.#e.setFilter(e);let t=this.#t;t.filterSearch.value="",t.filterInclude.value="",t.filterExclude.value="",t.filterRegex.toggleAttribute("checked",!1),this.#b()}#P(){let e=this.#t,t=this.#e.state.chapters.length;t!==0&&(e.rangeFrom.value="1",e.rangeTo.value=String(t),this.#k(),e.rangeDialog.open())}#A(){let e=this.#t;return Pr(e.rangeFrom.value,e.rangeTo.value,this.#e.state.chapters.length)}#k(){let e=this.#t,t=this.#e.state.chapters.length,r=this.#A();if(!r){e.rangeError.hidden=!1,e.rangeError.textContent=o("workbenchRangeInvalid",[String(t)]),e.rangeCount.textContent="";return}e.rangeError.hidden=!0,e.rangeError.textContent="",e.rangeCount.textContent=Sr("workbenchRangeCount",r.to-r.from+1)}#L(e){let t=this.#A();if(!t){this.#k();return}this.#e.setRange(t.from-1,t.to-1,e),this.#t.rangeDialog.close()}#R(){let e=this.#e.state.filter,t=this.#t;t.filterSearch.value=e.query,t.filterInclude.value=e.include.join(", "),t.filterExclude.value=e.exclude.join(", "),t.filterRegex.toggleAttribute("checked",e.useRegex)}#y(){let e=this.#e.state.story.sourceUrl;try{return Cr(new URL(e).hostname)??""}catch{return""}}async#M(){let e=this.#t;e.selectorContent.value="",e.selectorTitle.value="",e.selectorRemove.value="",this.#r("");let t=this.#y();if(t)try{let{entries:r}=await b({sendMessage:a=>w(a)},"site-selectors:list",{}),s=r.find(a=>a.hostname===t);s&&(e.selectorContent.value=s.contentCss,e.selectorTitle.value=s.titleCss,e.selectorRemove.value=s.removeCss)}catch{}e.selectorDialog.open()}async#D(){let e=this.#t,t=this.#e.state.story.sourceUrl;if(t){this.#r(o("siteSelectorSuggesting"));try{let r=await b({sendMessage:s=>w(s)},"site-selectors:suggest",{url:t});if(r.status==="toc_detected"){this.#r(o("siteSelectorTocDetected"),"error");return}if(r.status==="failed"){this.#r(r.error??o("errorGeneric"),"error");return}e.selectorContent.value=r.contentCss,e.selectorTitle.value=r.titleCss,this.#r(o("siteSelectorSuggested"))}catch(r){this.#r(u(r),"error")}}}async#K(){let e=this.#t,t=this.#e.state.story.sourceUrl;if(!t)return;let r=e.selectorContent.value.trim();if(r===""||!be(r)){this.#r(o("siteSelectorInvalid"),"error");return}this.#r(o("siteSelectorTesting"));try{let s=await b({sendMessage:a=>w(a)},"site-selectors:test",{url:t,contentCss:r,titleCss:e.selectorTitle.value.trim(),removeCss:e.selectorRemove.value.trim()});if(s.error){this.#r(s.error,"error");return}s.ok?this.#r(o("siteSelectorTestResult",[String(s.contentChars)])):this.#r(o("siteSelectorTestFailed"),"error")}catch(s){this.#r(u(s),"error")}}async#U(){let e=this.#t,t=this.#y();if(t==="")return;let r=e.selectorContent.value.trim();if(r===""||!be(r)){this.#r(o("siteSelectorInvalid"),"error");return}let s=e.selectorTitle.value.trim(),a=e.selectorRemove.value.trim();if(s!==""&&!be(s)){this.#r(o("siteSelectorInvalid"),"error");return}if(a!==""&&!be(a)){this.#r(o("siteSelectorInvalid"),"error");return}try{await b({sendMessage:c=>w(c)},"site-selectors:save",{hostname:t,contentCss:r,titleCss:s,removeCss:a,testUrl:this.#e.state.story.sourceUrl})}catch(c){this.#r(u(c),"error");return}e.selectorDialog.close(),this.#l(o("siteSelectorSaved"),"success"),this.#e.setUsedDefaultParser(!1);let l=this.#c.begin();await this.#C(this.#e.state.story.sourceUrl,l),this.#c.isCurrent(l)&&await this.#E(this.#e.state.story.sourceUrl,l)}async#z(){let e=this.#t,t=this.#y();if(t!==""){try{await b({sendMessage:r=>w(r)},"site-selectors:remove",{hostname:t})}catch(r){this.#r(u(r),"error");return}e.selectorDialog.close(),this.#l(o("siteSelectorForgotten"),"info"),this.#e.setUsedDefaultParser(!0)}}#r(e,t="info"){let r=this.#t.selectorStatus;r.textContent=e,r.hidden=e==="",r.dataset.variant=t}#l(e,t){let r=document.createElement("k-toast");r.setAttribute("message",e),r.setAttribute("variant",t),r.setAttribute("duration","4000"),this.#t.toastHost.appendChild(r)}async#_(e,t){let r=await this.#n.update({story:{[e]:t}});this.#i=r}async#N(){let e=this.#e.state,t=e.chapters.map((r,s)=>({chapter:r,index:s})).filter(r=>r.chapter.selected);if(t.length!==0){this.#a=t.map(r=>r.index),this.#d=e.story.sourceUrl;try{let{jobId:r}=await b({sendMessage:s=>w(s)},"download:start",{url:e.story.sourceUrl,title:e.story.title,fileName:e.story.fileNameEdited?e.story.fileName:void 0,author:e.story.author,language:e.story.language,coverUrl:e.story.coverUrl,chapters:t.map(s=>({sourceUrl:s.chapter.sourceUrl,title:s.chapter.title}))});this.#o=r,this.#O()}catch(r){this.#e.setError(u(r))}}}#O(){this.#o&&(this.#x(),this.#g=Lr({intervalMs:500,step:async()=>{let e=this.#o;if(!e)return;let t=await b({sendMessage:r=>w(r)},"download:progress",{jobId:e});if(this.#e.setProgress({phase:t.phase,done:t.chaptersDone,total:t.chaptersTotal,percent:t.percent,message:Er(t.message),succeeded:t.phase==="complete",...cn(t)}),this.#W(t),t.phase==="complete"||t.phase==="failed"||t.phase==="cancelled"){this.#o=void 0;return}return t},onGiveUp:e=>{this.#o=void 0,this.#e.setError(u(e))}}))}dispose(){this.#x()}#W(e){if(this.#e.state.story.sourceUrl!==this.#d)return;let t=e.finished;if(t)for(let a of Hr(t,this.#a))this.#e.setChapterState(a.index,a.state);let r=e.current;if(!r)return;let s=this.#a[r.index];s!==void 0&&this.#e.setChapterState(s,r.state)}#x(){this.#g?.(),this.#g=void 0,this.#m&&clearTimeout(this.#m),this.#m=void 0}async#q(){if(!this.#o)return;let e=this.#o;this.#o=void 0,this.#x();try{await b({sendMessage:r=>w(r)},"download:cancel",{jobId:e})}catch{}let t=this.#e.state.progress;t&&this.#e.setProgress({...t,phase:"cancelled",message:o("phaseCancelled"),outcome:"cancelled",detail:void 0})}#j(){this.#u||(this.#u=!0,requestAnimationFrame(()=>{this.#u=!1,this.#p()}))}#p(){Ir(this.#t,this.#e.state,this.#e.visibleChapters,this.#e.selectedCount)}};function be(n){return xr(n)}function an(){let n=new URLSearchParams(window.location.search).get("url");if(n)try{let e=new URL(n);return e.protocol==="http:"||e.protocol==="https:"?e.href:void 0}catch{return}}async function w(n){let{sendMessage:e}=await import("./chunks/browser-api-5IDY2LTI.js");return e(n)}async function ln(){Mr("workbenchTitle");let n=document.body;await new ze(n).start()}ln().catch(n=>{console.error("[kintsugi] The workbench failed to start:",n)});function cn(n){return n.phase==="complete"?{outcome:"success",detail:n.fileName?o("workbenchSavedAs",[n.fileName,Ke(n.fileSize??0)]):void 0}:n.phase==="failed"?{outcome:"failed",detail:pe(n.error)||void 0}:n.phase==="cancelled"?{outcome:"cancelled"}:{}}export{ze as WorkbenchController,cn as progressOutcome};
