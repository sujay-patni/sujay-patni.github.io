export const designs = {
  terminal: "Terminal",
  classic: "Classic Terminal",
  personal: "Personal",
} as const;
export type Design = keyof typeof designs;

export const key = "portfolio-design";
export const siteKey = "portfolio-site-default";
export const themeUrl =
  "https://raw.githubusercontent.com/sujay-patni/sujay-patni.github.io/portfolio-settings/theme.txt";

export function isDesign(value: unknown): value is Design {
  return typeof value === "string" && Object.hasOwn(designs, value);
}

// next.config.ts reads the site default when it builds, so the static HTML
// already uses it. The browser still checks for a newer default on each visit.
const built = process.env.NEXT_PUBLIC_DEFAULT_DESIGN;
export const builtDesign: Design = isDesign(built) ? built : "terminal";

/**
 * Runs before the first paint. Records the saved layout so CSS can hide a static
 * page built with another one, shows Classic's welcome when it is due, and holds
 * Classic while a saved palette is pending. The CSS stops hiding after a few seconds if React never loads.
 */
export const bootScript = `(function(){try{
var ok=${JSON.stringify(Object.keys(designs))},root=document.documentElement;
function read(k){var v=localStorage.getItem(k);return ok.indexOf(v)<0?null:v}
var d=read(${JSON.stringify(key)})||read(${JSON.stringify(siteKey)})||${JSON.stringify(builtDesign)};
root.dataset.design=d;
if(d==="classic"){
var p=localStorage.getItem("sp-theme"),welcome=location.pathname==="/"&&sessionStorage.getItem("terminal-welcome-seen-session-v1")!=="true"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
if(welcome)root.dataset.welcome="static";
if(p&&p!=="terminal")root.dataset.hold="";
}}catch(e){}})()`;
