// Open the comparison editor on its own origin so the browser can reach the
// private publisher without a cross-origin local-network permission prompt.
(() => {
  if (location.origin !== "https://jhkim-lgtm.github.io" || !/^\/go\/media-kit-editions\/(?:index\.html)?$/.test(location.pathname)) return;
  const url=new URL("https://bk-macmini.tail738f1c.ts.net/kit-editions/");
  const sandbox=new URLSearchParams(location.search).get("sandbox")==="1";
  if (sandbox) url.searchParams.set("sandbox","1");
  const suffix=sandbox?"-test":"";
  const previous=new URLSearchParams(location.hash.slice(1));
  const fragment=new URLSearchParams();
  const owner=previous.get("owner");
  if (owner && /^[a-zA-Z0-9_-]{20,256}$/.test(owner)) fragment.set("owner",owner);
  const anchor=/^#[a-z][a-z0-9-]{0,60}$/i.test(location.hash) ? location.hash.slice(1) : "";
  const notes=new Map(), edits=new Map();
  const cardIds=new Set(["restore-5","restore-6","restore-type","hero","case-fashion","case-wine","case-travel","case-tech","outcomes","rate2027","process",
    ...Array.from({length:13},(_,i)=>"restore-"+(100+i)),"restore-116","restore-117","restore-118"]);
  function take(pairs, values, text) {
    if (!Array.isArray(pairs)) return;
    for (const pair of pairs) {
      if (!Array.isArray(pair) || !cardIds.has(pair[0])) continue;
      if (text ? typeof pair[1]!=="string" || pair[1].length>5000 : typeof pair[1]!=="boolean") continue;
      values.set(pair[0],pair[1]);
    }
  }
  try {
    take(JSON.parse(localStorage.getItem("1club-media-kit-saved-requests-v1"+suffix)||"[]"),notes,true);
  } catch {}
  try {
    const previous=JSON.parse(sessionStorage.getItem("1club-media-kit-work-in-progress-v1"+suffix)||"{}");
    take(previous.notes,notes,true);take(previous.edits,edits,false);
  } catch {}
  if (notes.size || edits.size) {
    const work={notes:[...notes],edits:[...edits]};
    const snapshot=JSON.stringify(work), marker="1club-review-resumed-input-v1"+suffix;
    let delivered=false;
    try {
      delivered=sessionStorage.getItem(marker)===snapshot;
      if (!delivered) sessionStorage.setItem(marker,snapshot);
    } catch {}
    if (!delivered) fragment.set("resume",JSON.stringify({...work,anchor}));
  }
  if (fragment.size) url.hash=fragment.toString();
  else if (anchor) url.hash=anchor;
  location.replace(url.href);
})();
