"use strict";
(() => {
  const api = "https://onepercentclub-kit-editions.netlify.app/.netlify/functions/selection";
  const storageKey = "1club-publication-owner";
  const root = document;
  const byId = id => root.getElementById(id);
  let owner = "";
  function readOwnerLink() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (!params.has("owner")) return false;
    owner = params.get("owner") || "";
    params.delete("owner");
    history.replaceState(null, "", location.pathname + location.search + (params.size ? "#" + params.toString() : ""));
    try { owner ? sessionStorage.setItem(storageKey, owner) : sessionStorage.removeItem(storageKey); } catch {}
    return true;
  }
  if (!readOwnerLink()) {
    try { owner = sessionStorage.getItem(storageKey) || ""; } catch {}
  }

  let items = [];
  let category = "";
  let revision = null;
  let saved = new Set();
  const edits = new Map();
  const cards = new Map();
  const checks = new Map();
  let busy = false;
  let available = false;
  let info = "";
  let openItem = null;
  let openSide = "";
  let loaded = false;
  const rateEffective = Date.parse("2027-01-01T00:00:00+09:00");

  function scheduleRateActivation() {
    const remaining = rateEffective - Date.now();
    if (remaining > 0) {
      setTimeout(scheduleRateActivation, Math.min(remaining, 2147483647));
    } else if (loaded) {
      status();
    }
  }

  function element(tag, className, text) {
    const node = root.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function safeURL(raw) {
    if (typeof raw !== "string" || !raw.trim()) return "";
    try {
      const target = new URL(raw, location.href);
      return ["https:", "http:"].includes(target.protocol) ? target.href : "";
    } catch { return ""; }
  }

  function link(label, raw, className = "") {
    const url = safeURL(raw);
    if (!url) return element("strong", className, label);
    const a = element("a", className, label);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  async function request(url, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      return await fetch(url, { ...options, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal });
    } finally { clearTimeout(timeout); }
  }

  function snapshot() {
    const draft = new Set(saved);
    for (const [id, chosen] of edits) chosen ? draft.add(id) : draft.delete(id);
    return draft;
  }

  function receive(data) {
    if (!Number.isInteger(data?.revision) || !Array.isArray(data.selected) || data.selected.some(id => typeof id !== "string")) {
      throw new Error("Invalid edition state");
    }
    revision = data.revision;
    saved = new Set(data.selected);
    for (const [id, chosen] of edits) if (saved.has(id) === chosen) edits.delete(id);
    available = true;
  }

  function status() {
    const draft = snapshot();
    const restorations = items.filter(item => item.group === "applied" && draft.has(item.id)).length;
    const proposals = items.filter(item => item.group === "option" && draft.has(item.id)).length;
    byId("selection-count").textContent = "원본 복귀 " + restorations + " · 제안 채택 " + proposals;
    byId("selection-status").textContent = info || (owner
      ? (edits.size ? "변경한 선택을 공개본에 반영할 수 있습니다." : "공개본에 적용된 선택입니다.")
      : (edits.size ? "이 창에서 미리 보는 선택입니다. 공개본 반영은 BK 전용 링크에서 가능합니다." : "장표를 골라 미리 볼 수 있습니다. 공개본 반영은 BK 전용 링크에서 가능합니다."));
    byId("save").hidden = !owner;
    byId("save").disabled = busy || !edits.size || !available || revision === null;
    byId("save").textContent = busy ? "처리 중…" : "선택 반영";
    byId("reset").hidden = !edits.size;
    byId("reset").disabled = busy;
    byId("retry-state").hidden = available || busy;
    for (const [id, box] of checks) {
      box.checked = draft.has(id);
      box.disabled = busy;
      const restore = box.dataset.group === "applied";
      box.parentElement.querySelector(".check-text").textContent = restore ? "이전 장표 사용" : (box.checked ? "제안 선택됨" : "제안 선택");
      const savedSide = restore === saved.has(id) ? "before" : "after";
      for (const label of cards.get(id).querySelectorAll(".current-label")) {
        label.hidden = revision === null || label.dataset.side !== savedSide;
        label.textContent = id === "rate2027" && saved.has(id) && Date.now() < rateEffective ? "2027년 예약" : "현재 공개본";
      }
    }
  }

  function clearMessageForEdit() {
    if (available) info = "";
  }

  async function refreshState() {
    if (busy) return;
    busy = true;
    info = "공개본의 선택을 확인하고 있습니다.";
    status();
    try {
      const r = await request(api);
      if (!r.ok) throw new Error("Unreadable edition state");
      receive(await r.json());
      info = "";
    } catch {
      available = false;
      info = "현재 공개본의 선택을 확인할 수 없습니다. 연결을 복구한 뒤 다시 시도하세요.";
    } finally {
      busy = false;
      status();
    }
  }

  async function save() {
    if (!owner || !edits.size || !available || revision === null || busy) return;
    busy = true;
    info = "선택한 변경을 반영하고 있습니다.";
    status();
    try {
      const r = await request(api, {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: "Bearer " + owner },
        body: JSON.stringify({ revision, selected: [...snapshot()].sort() })
      });
      if (r.status === 409) {
        const latest = await request(api);
        if (!latest.ok) throw new Error("Conflict refresh failed");
        receive(await latest.json());
        info = edits.size ? "다른 창의 변경을 불러왔습니다. 현재 선택을 확인한 뒤 다시 반영하세요." : "다른 창에서 같은 선택을 이미 반영했습니다.";
      } else if (r.status === 401 || r.status === 403) {
        owner = "";
        try { sessionStorage.removeItem(storageKey); } catch {}
        info = "편집 권한을 확인할 수 없습니다. BK 전용 링크를 다시 열어주세요.";
      } else if (!r.ok) {
        throw new Error("Unable to save");
      } else {
        receive(await r.json());
        info = "선택을 반영했습니다. 공개 매체소개서를 새로 열어 확인하세요.";
      }
    } catch {
      available = false;
      info = "저장 결과를 확인할 수 없습니다. 선택을 유지했습니다. 다시 연결하면 공개본과 대조합니다.";
    } finally {
      busy = false;
      status();
    }
  }

  function sideLabel(item, side) {
    if (side === "before") return "이전 장표";
    return item.group === "applied" ? "이번 수정안" : "제안 장표";
  }

  const dialog = byId("lightbox");
  function setLightbox(side) {
    if (!openItem) return;
    openSide = side;
    const title = sideLabel(openItem, side);
    byId("lightbox-title").textContent = openItem.title;
    byId("lightbox-image").src = safeURL(openItem[side]);
    byId("lightbox-image").alt = openItem.title + " · " + title;
    byId("full-image").href = safeURL(openItem[side]);
    for (const button of dialog.querySelectorAll("button[data-side]")) {
      button.setAttribute("aria-pressed", String(button.dataset.side === side));
      button.textContent = sideLabel(openItem, button.dataset.side);
    }
  }
  function openPreview(item, side) {
    openItem = item;
    setLightbox(side);
    dialog.showModal();
    dialog.querySelector(".close").focus();
  }
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { openItem = null; byId("lightbox-image").removeAttribute("src"); });
  dialog.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setLightbox(openSide === "before" ? "after" : "before");
    }
  });
  for (const button of dialog.querySelectorAll("button[data-side]")) button.addEventListener("click", () => setLightbox(button.dataset.side));

  function preview(item, side) {
    const figure = element("figure", "preview-cell " + side);
    const label = sideLabel(item, side);
    const button = element("button");
    button.type = "button";
    button.setAttribute("aria-label", item.title + " · " + label + " 확대");
    const img = element("img");
    img.src = safeURL(item[side]);
    img.alt = item.title + " · " + label;
    img.loading = "lazy";
    img.decoding = "async";
    const enlarge = element("span", "expand", "확대 ↗");
    enlarge.setAttribute("aria-hidden", "true");
    button.append(img, enlarge);
    button.addEventListener("click", () => openPreview(item, side));
    const caption = element("figcaption", "", label);
    const current = element("span", "current-label", "현재 공개본");
    current.dataset.side = side;
    current.hidden = true;
    caption.append(current);
    figure.append(caption, button);
    return figure;
  }

  function makeCard(item) {
    const article = element("article", "revision");
    article.id = item.id;
    const head = element("div", "revision-head");
    const body = element("div");
    const title = element("h3", "", item.title);
    body.append(element("p", "category", item.category), title, element("p", "why", item.why));
    head.append(body);
    {
      const label = element("label", "select-option");
      const check = element("input");
      check.type = "checkbox";
      check.dataset.group = item.group;
      const action = item.group === "applied" ? "이전 장표 사용" : "제안 선택";
      check.setAttribute("aria-label", item.title + " " + action);
      check.addEventListener("change", () => {
        if (check.checked === saved.has(item.id)) edits.delete(item.id);
        else edits.set(item.id, check.checked);
        clearMessageForEdit();
        status();
      });
      label.append(check, element("span", "check-text", action));
      head.append(label);
      checks.set(item.id, check);
    }
    const previews = element("div", "preview-row");
    previews.append(preview(item, "before"), preview(item, "after"));
    article.append(head, previews);
    if (item.note) article.append(element("p", "card-note", item.note));
    if (item.id === "rate2027" && !item.note?.includes("2027")) {
      article.append(element("p", "card-note", "선택하면 2027년 신규 한국 미디어 패키지 옵션으로 예약됩니다. 현재 공개 단가는 유지됩니다."));
    }
    const urls = element("div", "original-links");
    if (item.original) urls.append(link("매체소개서의 해당 장표 ↗", item.original));
    for (const src of item.sourceLinks || []) if (src?.url) urls.append(link(src.title + " ↗", src.url));
    if (urls.childElementCount) article.append(urls);
    cards.set(item.id, article);
    return article;
  }

  function filter(chosen) {
    category = chosen;
    const count = { applied: 0, option: 0 };
    for (const item of items) {
      const visible = !category || item.category === category;
      cards.get(item.id).hidden = !visible;
      if (visible) count[item.group]++;
    }
    for (const button of byId("categories").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.category === chosen));
    }
    byId("applied-count").textContent = count.applied + "건";
    byId("option-count").textContent = count.option + "건";
    for (const [node, n] of [["applied-cards", count.applied], ["option-cards", count.option]]) {
      byId(node).querySelector(".empty").hidden = n !== 0;
    }
  }

  function renderRetained(retained = []) {
    if (!Array.isArray(retained) || !retained.length) return;
    byId("retained-title").textContent = "기존 사례 유지 권고 · " + retained.length + "개 업종";
    const format = new Intl.NumberFormat("ko-KR");
    for (const row of retained) {
      const section = element("section", "retained-item");
      section.append(element("h3", "", row.category), element("p", "", row.reason));
      const examples = element("ul", "retained-links");
      for (const example of row.current || []) {
        const item = element("li");
        item.append(link(example.name + " ↗", example.url));
        if (typeof example.views === "number" && Number.isFinite(example.views)) {
          item.append(element("span", "", "조회 " + format.format(example.views) + "회"));
        }
        examples.append(item);
      }
      section.append(examples);
      byId("retained-list").append(section);
    }
    byId("retained").hidden = false;
  }

  function render(data) {
    if (!Array.isArray(data.items) || !data.items.length) throw new Error("Missing items");
    const seen = new Set();
    for (const item of data.items) {
      if (typeof item?.id !== "string" || !item.id || seen.has(item.id) || byId(item.id)
          || !["applied", "option"].includes(item.group) || !safeURL(item.before) || !safeURL(item.after)) throw new Error("Invalid slide");
      seen.add(item.id);
    }
    items = data.items;
    for (const item of items) byId(item.group === "applied" ? "applied-cards" : "option-cards").append(makeCard(item));
    for (const id of ["applied-cards", "option-cards"]) byId(id).append(element("p", "empty", "이 분야에 해당하는 장표가 없습니다."));
    for (const tag of ["", ...new Set(items.map(item => item.category).filter(Boolean))]) {
      const button = element("button", "", tag || "전체");
      button.type = "button";
      button.dataset.category = tag;
      button.addEventListener("click", () => filter(tag));
      byId("categories").append(button);
    }
    renderRetained(data.retained);
    for (const ref of data.sources || []) {
      const row = element("div", "reference");
      row.append(link(ref.url ? ref.title + " ↗" : ref.title, ref.url), element("p", "", ref.takeaway));
      byId("reference-list").append(row);
    }
    if (!byId("reference-list").childElementCount) {
      byId("references").hidden = true;
      root.querySelector('nav a[href="#references"]').hidden = true;
    }
    filter("");
    byId("review-body").hidden = false;
    root.querySelector(".action-bar").hidden = false;
    byId("load-notice").hidden = true;
    loaded = true;
    status();
    const target = location.hash && byId(decodeURIComponent(location.hash.slice(1)));
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  }

  async function start() {
    try {
      const r = await request("./catalog.json");
      if (!r.ok) throw new Error("Missing catalogue");
      render(await r.json());
      await refreshState();
    } catch {
      if (loaded) return;
      const notice = byId("load-notice");
      const button = element("button", "", "다시 불러오기");
      button.type = "button";
      button.addEventListener("click", () => location.reload());
      notice.replaceChildren("장표 목록을 불러올 수 없습니다.", button);
    }
  }

  byId("reset").addEventListener("click", () => { edits.clear(); clearMessageForEdit(); status(); });
  byId("retry-state").addEventListener("click", refreshState);
  byId("save").addEventListener("click", save);
  window.addEventListener("online", () => { if (loaded) refreshState(); });
  window.addEventListener("offline", () => {
    available = false;
    info = "오프라인입니다. 선택을 유지했습니다. 다시 연결하면 공개본과 대조합니다.";
    status();
  });
  window.addEventListener("hashchange", () => { if (readOwnerLink() && loaded) { clearMessageForEdit(); status(); } });
  scheduleRateActivation();
  start();
})();
