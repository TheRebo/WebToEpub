import{d as c,e as h,f as m,g as v}from"./chunk-BEDMFHL3.js";var g=`
:host { display: contents; }

dialog {
    width: var(--_dialog-width, min(480px, calc(100vw - 32px)));
    max-height: calc(100vh - 64px);
    padding: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    background: var(--surface-raised);
    color: var(--text);
    box-shadow: var(--shadow-3);
    overflow: hidden;
}

/*
 * The dialog's width.
 *
 * The attribute is what the callers use, so it has to do something: a
 * size that was set but ignored meant the site's selector dialog and the
 * filter dialog were both the default width, whatever the design asked for.
 *
 * Every size has its own rule, including the default one. A size that
 * was only implied \u2014 "md" meaning whatever the dialog happened to be \u2014
 * was a size the design system did not really have.
 */
:host([size="sm"]) { --_dialog-width: min(360px, calc(100vw - 32px)); }
:host([size="md"]) { --_dialog-width: min(480px, calc(100vw - 32px)); }
:host([size="lg"]) { --_dialog-width: min(720px, calc(100vw - 32px)); }
:host([size="full"]) {
    --_dialog-width: min(960px, calc(100vw - 32px));
    height: min(720px, calc(100vh - 64px));
}

dialog::backdrop {
    background: rgb(0 0 0 / 55%);
    backdrop-filter: blur(2px);
}

.dialog {
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 64px);
}

.header {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-5) var(--space-5) var(--space-3);
}

.heading {
    flex: 1;
    min-width: 0;
    font-size: var(--text-lg);
    font-weight: var(--weight-semibold);
    line-height: var(--leading-snug);
}

.close {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-secondary);
    cursor: pointer;
    transition: background-color var(--dur-instant) var(--ease-out);
}

.close:hover { background: var(--bg-subtle); color: var(--text); }
.close:focus-visible { outline: 2px solid transparent; box-shadow: var(--ring); }

.body {
    flex: 1;
    overflow-y: auto;
    padding: 0 var(--space-5) var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    font-size: var(--text-base);
    color: var(--text-secondary);
}

.footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);
    border-top: 1px solid var(--border-subtle);
    background: var(--surface);
}

.footer .spacer { flex: 1; }

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own "[data-reduce-motion="true"] *" rule cannot pierce the
 * shadow boundary, so the component mirrors the preference onto its host.
 */
:host([data-reduced-motion]) dialog[open] { animation: none; }
:host([data-reduced-motion]) .close { transition: none; }

@media (prefers-reduced-motion: reduce) {
    dialog[open] { animation: none; }
    .close { transition: none; }
}
`,u=class extends c{static styles=g;static observedAttributes=["heading","open","size"];headingId=`k-dialog-${crypto.randomUUID().slice(0,8)}-heading`;dialog;heading;#t=null;render(){this.dialog||(this.root.replaceChildren(),this.dialog=document.createElement("dialog"),this.#e());let e=this.heading;e&&this.setText(e,this.getAttribute("heading")??""),this.dialog?.setAttribute("aria-labelledby",this.headingId),this.hasAttribute("open")?this.#i():this.dialog?.open&&this.dialog.close()}#e(){let e=this.dialog,i=document.createElement("div");i.className="dialog";let t=document.createElement("div");t.className="header";let n=document.createElement("h2");n.className="heading",n.id=this.headingId,this.heading=n;let r=document.createElement("button");r.type="button",r.className="close",r.setAttribute("aria-label",m("commonClose","Close")),r.appendChild(v("close",18)),r.addEventListener("click",()=>this.close()),t.appendChild(n),t.appendChild(r);let a=document.createElement("div");a.className="body",a.appendChild(document.createElement("slot"));let o=document.createElement("div");o.className="footer";let s=document.createElement("slot");s.name="footer",o.appendChild(s),i.appendChild(t),i.appendChild(a),i.appendChild(o),e.appendChild(i),this.root.appendChild(e),e.addEventListener("close",()=>{this.removeAttribute("open"),this.#n(),this.emit("k-close",{})}),e.addEventListener("cancel",l=>{l.preventDefault(),this.close()})}open(){this.setAttribute("open",""),this.#i()}close(){this.removeAttribute("open"),this.dialog?.open&&this.dialog.close()}#i(){let e=this.dialog;if(!e||e.open)return;let i=document.activeElement;this.#t=i instanceof HTMLElement?i:null;try{e.showModal()}catch{this.removeAttribute("open")}}disconnectedCallback(){this.dialog?.open&&this.dialog.close(),super.disconnectedCallback()}#n(){let e=this.#t;this.#t=null,!(!e||!e.isConnected)&&e.focus()}};h("k-dialog",u);var f=`
/* The page's own box-sizing reset does not reach into a shadow root, and
   without it a full-width input with padding spills out of its card. */
*, *::before, *::after { box-sizing: border-box; }

:host {
    display: block;
    --_gap: var(--space-1);
}

/* A number is a few digits; a field the width of the card says otherwise. */
input[type="number"] { max-width: 12rem; }

:host([hidden]) { display: none; }

.field {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
}

:host([horizontal]) .field {
    flex-direction: row;
    align-items: flex-start;
    gap: var(--space-4);
}

:host([horizontal]) .label {
    flex: 0 0 132px;
    padding-top: 7px;
    text-align: right;
}

.label {
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    color: var(--text-secondary);
}

.control {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
    flex: 1;
    min-width: 0;
}

:host([horizontal]) .control { padding-top: 0; }

input, select, textarea {
    width: 100%;
    min-height: 34px;
    padding: 6px 10px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--surface-raised);
    color: var(--text);
    font-family: var(--font-sans);
    font-size: var(--text-base);
    line-height: 1.4;
    transition: border-color var(--dur-fast) var(--ease-out);
    -webkit-appearance: none;
    appearance: none;
}

select {
    padding-right: 30px;
    /* Two gradients draw the chevron, so it takes the theme's colour. */
    background-image:
        linear-gradient(45deg, transparent 50%, var(--text-secondary) 50%),
        linear-gradient(135deg, var(--text-secondary) 50%, transparent 50%);
    background-repeat: no-repeat;
    background-position:
        right 15px center,
        right 10px center;
    background-size: 5px 5px;
}

input::placeholder, textarea::placeholder { color: var(--text-muted); }

input:focus-visible, select:focus-visible, textarea:focus-visible {
    outline: 2px solid transparent;
    border-color: var(--accent);
    box-shadow: var(--ring);
}

input:disabled, select:disabled, textarea:disabled {
    background: var(--surface-sunken);
    color: var(--text-muted);
    border: var(--border);
    cursor: not-allowed;
}

.hint {
    font-size: var(--text-xs);
    color: var(--text-muted);
}

.error {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    font-size: var(--text-xs);
    color: var(--danger);
}

.error svg { flex-shrink: 0; margin-top: 1px; }

.invalid input, .invalid select, .invalid textarea {
    border-color: var(--danger);
}

.detected {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-2xs);
    color: var(--text-muted);
}

.detected .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) input,
:host([data-reduced-motion]) select,
:host([data-reduced-motion]) textarea { transition: none; }

@media (prefers-reduced-motion: reduce) {
    input, select, textarea { transition: none; }
}
`,p=class extends c{static styles=f;static observedAttributes=["label","hint","error","type","value","disabled","placeholder","detected","min","max","step","pattern","name","required","group"];static formAssociated=!0;inputId=`k-field-${crypto.randomUUID().slice(0,8)}`;labelId=`${this.inputId}-label`;input;controlWrap;hintNode;errorNode;groupField;groupBuilt=!1;internals;initialValue="";constructor(){if(super(),typeof this.attachInternals=="function")try{this.internals=this.attachInternals()}catch{this.internals=void 0}}render(){let e=this.getAttribute("type")??"text";if(this.hasAttribute("group")){this.#i();return}let i=!1;(!this.input||this.input.tagName!==b(e))&&(i=!0,this.root.replaceChildren(),this.input=x(e),this.#a());let t=this.input;if(!t)return;t.id=this.inputId,t instanceof HTMLSelectElement&&this.#t(t),t.disabled=this.hasAttribute("disabled"),t.required=this.hasAttribute("required");let n=this.getAttribute("name");if(n?t.name=n:t.removeAttribute("name"),t instanceof HTMLInputElement){let a=this.getAttribute("value")??"";t.value!==a&&(t.value=a);let o=this.getAttribute("placeholder");o?t.placeholder=o:t.removeAttribute("placeholder"),t.getAttribute("type")!==e&&t.setAttribute("type",e),this.#e(t,"min","min"),this.#e(t,"max","max"),this.#e(t,"step","step"),this.#e(t,"pattern","pattern")}else if(t instanceof HTMLSelectElement){let a=this.getAttribute("value")??"";t.options.length>0&&t.value!==a&&(t.value=a)}else{let a=this.getAttribute("value")??"";t.value!==a&&(t.value=a);let o=this.getAttribute("placeholder");o?t.placeholder=o:t.removeAttribute("placeholder")}this.#o();let r=this.getAttribute("error");t.setAttribute("aria-invalid",r?"true":"false"),this.internals?.setFormValue(t.value),i&&(this.initialValue=t.value)}#t(e){let i=Array.from(this.querySelectorAll("option"));if(i.length===0)return;let t=i.map(n=>n.value);for(let n of Array.from(e.options))n.dataset.kintsugiMirror&&(t.includes(n.value)||n.remove());for(let n of i){let r=Array.from(e.options).find(a=>a.dataset.kintsugiMirror==="true"&&a.value===n.value);if(r)r.textContent=n.textContent,r.disabled=n.disabled;else{let a=document.createElement("option");a.value=n.value,a.textContent=n.textContent,a.disabled=n.disabled,a.dataset.kintsugiMirror="true",e.appendChild(a)}}}#e(e,i,t){let n=this.getAttribute(i);n===null?e.removeAttribute(i):e.setAttribute(i,n),t in e&&(e[t]=n===null?"":n)}#i(){if(!this.groupBuilt){this.root.replaceChildren(),this.groupBuilt=!0,this.input=void 0,this.hintNode=void 0,this.errorNode=void 0,this.controlWrap=void 0;let i=document.createElement("div");i.className="field";let t=document.createElement("span");t.className="label",t.id=this.labelId,i.appendChild(t),this.groupField=i,this.root.appendChild(i)}let e=this.root.querySelector(".label");e&&this.setText(e,this.getAttribute("label")??""),this.#n()}#n(){let e=this.groupField;if(!e)return;let i=this.getAttribute("hint");if(i){if(!this.hintNode){let t=document.createElement("div");t.className="hint",t.id=this.hintId,this.hintNode=t,e.appendChild(t)}this.setText(this.hintNode,i)}else this.hintNode&&(this.hintNode.remove(),this.hintNode=void 0)}#a(){let e=document.createElement("div");e.className="field";let i=document.createElement("label");i.className="label",i.htmlFor=this.inputId,this.setText(i,this.getAttribute("label")??""),e.appendChild(i);let t=document.createElement("div");t.className="control",this.controlWrap=t,this.hintNode=void 0,this.errorNode=void 0,this.groupField=void 0,this.groupBuilt=!1;let n=this.getAttribute("detected");if(n){let o=document.createElement("span");o.className="detected";let s=document.createElement("span");s.className="dot",o.appendChild(s);let l=document.createElement("span");this.setText(l,n),o.appendChild(l),t.appendChild(o)}t.appendChild(this.input),e.appendChild(t),this.root.appendChild(e);let r=this.input;if(!r)return;let a=r instanceof HTMLSelectElement?"change":"input";r.addEventListener(a,this.#r)}#o(){let e=this.controlWrap,i=this.input;if(!e||!i)return;let t=this.getAttribute("hint");if(t){if(!this.hintNode){let a=document.createElement("div");a.className="hint",a.id=this.hintId,this.hintNode=a,e.appendChild(a)}this.setText(this.hintNode,t)}else this.hintNode&&(this.hintNode.remove(),this.hintNode=void 0);let n=this.getAttribute("error");if(n){if(!this.errorNode){let o=document.createElement("div");o.className="error",o.id=this.errorId,o.setAttribute("role","alert");let s=document.createElement("span");s.setAttribute("aria-hidden","true"),s.textContent="\u26A0",o.appendChild(s);let l=document.createElement("span");o.appendChild(l),this.errorNode=o,e.appendChild(o)}let a=this.errorNode.lastElementChild;a&&this.setText(a,n)}else this.errorNode&&(this.errorNode.remove(),this.errorNode=void 0);let r=[];this.hintNode&&r.push(this.hintId),this.errorNode&&r.push(this.errorId),r.length>0?i.setAttribute("aria-describedby",r.join(" ")):i.removeAttribute("aria-describedby")}get value(){return this.input?.value??this.getAttribute("value")??""}set value(e){if(this.getAttribute("value")===e){this.input&&this.input.value!==e&&(this.input.value=e);return}this.setAttribute("value",e)}get hintId(){return`${this.inputId}-hint`}get errorId(){return`${this.inputId}-error`}focus(e){this.input?.focus(e)}#r=()=>{let e=this.input;e&&(this.getAttribute("value")!==e.value&&this.setAttribute("value",e.value),this.internals?.setFormValue(e.value),this.emit("k-change",{value:e.value,name:this.getAttribute("name")}))};formResetCallback(){this.value=this.initialValue}formDisabledCallback(e){this.input&&(this.input.disabled=e)}};function b(d){return d==="select"?"SELECT":d==="textarea"?"TEXTAREA":"INPUT"}function x(d){if(d==="select")return document.createElement("select");if(d==="textarea")return document.createElement("textarea");let e=document.createElement("input");return e.setAttribute("type",d),e}h("k-field",p);var N=[{code:"en",name:"English"},{code:"zh",name:"\u4E2D\u6587"},{code:"ja",name:"\u65E5\u672C\u8A9E"},{code:"ko",name:"\uD55C\uAD6D\uC5B4"},{code:"fr",name:"Fran\xE7ais"},{code:"de",name:"Deutsch"},{code:"es",name:"Espa\xF1ol"},{code:"pt",name:"Portugu\xEAs"},{code:"it",name:"Italiano"},{code:"ru",name:"\u0420\u0443\u0441\u0441\u043A\u0438\u0439"},{code:"uk",name:"\u0423\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0430"},{code:"pl",name:"Polski"},{code:"nl",name:"Nederlands"},{code:"sv",name:"Svenska"},{code:"tr",name:"T\xFCrk\xE7e"},{code:"ar",name:"\u0627\u0644\u0639\u0631\u0628\u064A\u0629"},{code:"he",name:"\u05E2\u05D1\u05E8\u05D9\u05EA"},{code:"hi",name:"\u0939\u093F\u0928\u094D\u0926\u0940"},{code:"id",name:"Bahasa Indonesia"},{code:"ms",name:"Bahasa Melayu"},{code:"th",name:"\u0E44\u0E17\u0E22"},{code:"vi",name:"Ti\u1EBFng Vi\u1EC7t"},{code:"fil",name:"Filipino"},{code:"pt-BR",name:"Portugu\xEAs (Brasil)"},{code:"es-419",name:"Espa\xF1ol (Latinoam\xE9rica)"}];export{N as a};
