import{d as c}from"./chunk-AFAYBJ5G.js";import{a as u,b as d,d as m,e as f}from"./chunk-BEDMFHL3.js";var b=`
:host {
    display: block;
}

:host([hidden]) { display: none; }

.bar {
    position: relative;
    height: 6px;
    border-radius: var(--radius-full);
    background: var(--surface-sunken);
    overflow: hidden;
}

.fill {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--accent);
    transform-origin: left center;
    transform: scaleX(var(--progress, 0));
    transition: transform var(--dur-base) var(--ease-out);
}

/*
 * The in-app "Reduce motion" setting.
 *
 * The document's own rule cannot pierce the shadow boundary, so the base
 * class mirrors the preference onto the host.
 */
:host([data-reduced-motion]) .fill { transition: none; }

@media (prefers-reduced-motion: reduce) {
    .fill { transition: none; }
}
`,l=class extends m{static styles=b;static observedAttributes=["value","max","label"];fill;render(){if(!this.fill){this.root.replaceChildren();let i=document.createElement("div");i.className="bar",i.setAttribute("role","progressbar"),this.fill=document.createElement("div"),this.fill.className="fill",i.appendChild(this.fill),this.root.appendChild(i)}let r=this.max,s=Math.min(Math.max(this.value,0),r),o=r>0?s/r:0;this.fill.style.setProperty("--progress",String(o));let t=this.root.querySelector(".bar");t?.setAttribute("aria-valuemin","0"),r>0?(t?.setAttribute("aria-valuemax",String(r)),t?.setAttribute("aria-valuenow",String(Math.round(s)))):(t?.removeAttribute("aria-valuemax"),t?.removeAttribute("aria-valuenow"));let n=this.getAttribute("label");n?t?.setAttribute("aria-label",n):t?.removeAttribute("aria-label"),t?.setAttribute("aria-valuetext",`${Math.round(o*100)}%`)}get value(){return Number(this.getAttribute("value")??0)}set value(r){this.setAttribute("value",String(r))}get max(){return Number(this.getAttribute("max")??100)}set max(r){this.setAttribute("max",String(r))}};f("k-progress",l);var g={NETWORK:"errorNetwork",HTTP_STATUS:"errorHttpStatus",RATE_LIMITED:"errorRateLimited",CHALLENGE:"errorChallenge",EMPTY_CONTENT:"errorEmptyChapter",STORAGE_FULL:"errorStorageFull",PARSE_FAILED:"errorParse",CANCELLED:"errorCancelled",PERMISSION_DENIED:"errorPermission",BUSY:"errorBusy",UNKNOWN:"errorGeneric"};function x(e){return e?h(e.message,e.code,e.url,e.detail):""}function L(e){return e instanceof c?h(e.message,e.code,e.url,e.detail):e instanceof Error&&e.message?e.message:u("errorGeneric")}function h(e,r,s,o){if(r==="UNKNOWN"){let n=o??(e.startsWith("Something went wrong")?"":e);if(n)return`${u("errorGeneric")} (${n})`}let t=g[r];if(t){let n=d(t),i=v(s);return i&&!n.includes(i)?`${n} (${i})`:n}return e}function v(e){if(!e)return null;try{return new URL(e).hostname}catch{return null}}var p=class{#e=0;begin(){return this.#e+=1,this.#e}isCurrent(r){return r===this.#e}get current(){return this.#e}};function M(e){let r=e.maxFailures??5,s=0,o=!1,t,n=()=>{o=!0,t!==void 0&&(clearTimeout(t),t=void 0)},i=async()=>{if(!o){try{let a=await e.step();if(o)return;if(s=0,a===void 0){n();return}e.onSuccess?.(a)}catch(a){if(o)return;if(s+=1,s>=r){n(),e.onGiveUp?.(a);return}}o||(t=setTimeout(()=>void i(),e.intervalMs))}};return i(),n}export{x as a,L as b,p as c,M as d};
