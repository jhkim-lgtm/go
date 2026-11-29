"use strict";
(() => {
  const serviceOrigin="https://bk-macmini.tail738f1c.ts.net";
  const editorURL = new URL("/kit-editions/",location.origin===serviceOrigin ? location.origin : serviceOrigin);
  const sandbox = new URLSearchParams(location.search).get("sandbox")==="1";
  function endpoint(name) {
    const url=new URL(".netlify/functions/"+name,editorURL);
    if (sandbox) url.searchParams.set("sandbox","1");
    return url.href;
  }
  const selectionAPI = endpoint("selection");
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
  const draftsKey = "1club-media-kit-work-in-progress-v1" + (sandbox ? "-test" : "");
  const cards = new Map();
  const editors = new Map();
  const notes = new Map();
  const savedPrompts = new Map();
  const promptFeedback = new Map();
  const finalButtons = [...root.querySelectorAll("[data-final]")];
  const retryButtons = [...root.querySelectorAll("[data-retry]")];
  let pending = null;
  let latestJob = null;
  let pollTimer;

  function restoreLocal() {
    try {
      const previous = JSON.parse(sessionStorage.getItem(draftsKey) || "{}");
      for (const [id, text] of previous.notes || []) if (typeof text === "string") notes.set(id, text);
      for (const [id, value] of previous.edits || []) if (typeof value === "boolean") edits.set(id, value);
      pending = previous.pending || null;
      latestJob = previous.latestJob || null;
    } catch {}
  }

  function keepLocal() {
    try {
      sessionStorage.setItem(draftsKey, JSON.stringify({notes: [...notes], edits: [...edits], pending, latestJob}));
    } catch {}
  }
  restoreLocal();

  function restorePreviousPage(allowed) {
    if (location.origin!==editorURL.origin || !/^\/kit-editions\/(?:index\.html)?$/.test(location.pathname)) return;
    const params=new URLSearchParams(location.hash.slice(1));
    if (!params.has("resume")) return;
    let anchor="";
    try {
      const incoming=JSON.parse(params.get("resume"));
      for (const [id,value] of (Array.isArray(incoming.notes)?incoming.notes:[]).slice(0,allowed.size)) {
        if (allowed.has(id) && typeof value==="string" && value.length<=5000) notes.set(id,value);
      }
      for (const [id,value] of (Array.isArray(incoming.edits)?incoming.edits:[]).slice(0,allowed.size)) {
        if (allowed.has(id) && typeof value==="boolean") edits.set(id,value);
      }
      if (/^[a-z][a-z0-9-]{0,60}$/i.test(incoming.anchor||"")) anchor=incoming.anchor;
      keepLocal();
    } catch {}
    history.replaceState(null,"",location.pathname+location.search+(anchor?"#"+anchor:""));
  }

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
    const {timeoutMs=10000,...fetchOptions}=options;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...fetchOptions, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal });
    } finally { clearTimeout(timeout); }
  }

  const reviewAPI = endpoint("review");
  const editionAPI = endpoint("edition");
  const guestAPI = endpoint("draft");
  const sessionAPI = endpoint("session");
  const draftTokenKey = "1club-media-kit-draft-token-v1" + (sandbox ? "-test" : "");
  const savedLocalKey = "1club-media-kit-saved-requests-v1" + (sandbox ? "-test" : "");
  let guestToken = "";
  let guestRevision = 0;
  let guestDrafts = new Map();
  let guestSelection = [];
  let ownerDrafts = new Map();
  const conflictsSeen = new Map();
  let guestOnline = false;
  let ownerOnline = false;
  let attemptedDevice = false;
  let challenge = "";
  const offlineDrafts = new Map();

  function initDraftStorage() {
    try {
      guestToken = localStorage.getItem(draftTokenKey) || sessionStorage.getItem(draftTokenKey) || "";
    } catch {}
    if (!/^[a-f0-9]{64}$/.test(guestToken)) {
      guestToken = [...crypto.getRandomValues(new Uint8Array(32))].map(byte=>byte.toString(16).padStart(2,"0")).join("");
      try { localStorage.setItem(draftTokenKey,guestToken); } catch {
        try { sessionStorage.setItem(draftTokenKey,guestToken); } catch {}
      }
    }
    try {
      for (const [id,value] of JSON.parse(localStorage.getItem(savedLocalKey) || "[]")) {
        if (typeof id === "string" && typeof value === "string") offlineDrafts.set(id,value);
      }
    } catch {}
  }
  function persistLocalDrafts() {
    try { localStorage.setItem(savedLocalKey,JSON.stringify([...offlineDrafts])); return true; } catch { return false; }
  }
  initDraftStorage();
  let publicSelected = null;
  let publishedEdition = null;
  let jobOffline = false;

  function promptSnapshot() {
    const result = new Map(savedPrompts);
    for (const [id, text] of notes) {
      const trimmed = text.trim();
      if (trimmed) result.set(id, trimmed);
      else result.delete(id);
    }
    return result;
  }

  function snapshot() {
    const draft = new Set(saved);
    for (const [id, chosen] of edits) chosen ? draft.add(id) : draft.delete(id);
    const prompts = promptSnapshot();
    for (const item of items) if (item.group === "option" && prompts.has(item.id)) draft.add(item.id);
    return draft;
  }

  function validSelection(data) {
    return Number.isInteger(data?.revision) && Array.isArray(data.selected) && data.selected.every(id => typeof id === "string");
  }

  function receive(data) {
    if (!validSelection(data) || typeof data.drafts !== "object" || !data.drafts || Array.isArray(data.drafts)) throw new Error("Invalid draft state");
    if (pending && data.latestJob?.requestId === pending.requestId) acceptFinal(data.latestJob);
    revision = data.revision;
    saved = new Set(data.selected);
    ownerDrafts = checkedDrafts(data.drafts);
    rebuildSaved();
    ownerOnline = true;
    for (const [id, text] of notes) if (text.trim() === (savedPrompts.get(id) || "")) notes.delete(id);
    for (const [id, chosen] of edits) if (saved.has(id) === chosen) edits.delete(id);
    latestJob = data.latestJob || null;
    available = true;
    jobOffline = false;
    keepLocal();
  }

  function checkedDrafts(object) {
    return new Map(Object.entries(object || {}).filter(([id,value])=>editors.has(id) && typeof value==="string"));
  }
  function rebuildSaved() {
    savedPrompts.clear();
    for (const state of [ownerDrafts,guestDrafts,offlineDrafts]) {
      for (const [id,value] of state) {
        if (value) savedPrompts.set(id,value); else savedPrompts.delete(id);
      }
    }
  }
  function receiveGuest(data) {
    if (!validSelection(data) || !data.drafts || Array.isArray(data.drafts)) throw new Error("저장된 요청을 읽을 수 없습니다.");
    guestRevision = data.revision;
    guestDrafts = checkedDrafts(data.drafts);
    guestSelection = data.selected;
    guestOnline = true;
    rebuildSaved();
  }
  function mergeGuestSelection() {
    if (!guestRevision || !publicSelected) return;
    const selected = new Set(guestSelection);
    for (const item of items) {
      if (!edits.has(item.id) && selected.has(item.id)!==publicSelected.has(item.id)) edits.set(item.id,selected.has(item.id));
    }
  }

  function changedSelection(chosen) {
    return chosen.size !== saved.size || [...chosen].some(id => !saved.has(id));
  }

  function jobDescription() {
    if (!owner || !latestJob) return "";
    const titles = {queued: "새 버전 제작을 접수했습니다.", running: "새 버전을 제작하고 있습니다.", processing: "새 버전을 제작하고 있습니다.",
      completed: "새 버전 제작을 마쳤습니다.", published: "새 버전 제작을 마쳤습니다.", failed: "새 버전 제작을 마치지 못했습니다."};
    const details = typeof latestJob.message === "string" ? latestJob.message : "";
    const finished = ["completed", "published", "failed"].includes(latestJob.status);
    const reporting = finished ? (latestJob.reportedAt ? "#bk-agent에 보고했습니다." : "#bk-agent 보고 대기 중입니다.") : "";
    return [titles[latestJob.status] || "제출한 요청의 상태를 확인하고 있습니다.", details, reporting].filter(Boolean).join(" ");
  }

  function status() {
    const draft = snapshot();
    const prompts = promptSnapshot();
    const restorations = items.filter(item => item.group === "applied" && draft.has(item.id)).length;
    const proposals = items.filter(item => item.group === "option" && draft.has(item.id)).length;
    const changed = changedSelection(draft) || prompts.size > 0 || latestJob?.status === "failed";
    const count = "이전 장표 사용 " + restorations + " · 제안 채택 " + proposals + " · 수정 요청 " + prompts.size;
    for (const node of root.querySelectorAll("[data-summary]")) node.textContent = count;
    const hint = "장표 아래의 저장을 누르세요. 최종제출에는 작성 중인 수정 요청도 포함됩니다.";
    const summary = [info || (pending ? "접수 결과를 확인 중입니다. 최종제출을 다시 누르면 같은 접수를 확인합니다." : ""),
      jobDescription(), jobOffline ? "상태를 다시 확인하는 중입니다." : ""].filter(Boolean).join(" ");
    for (const node of root.querySelectorAll("[data-feedback]")) node.textContent = summary || hint;
    const resultURL = owner && ["completed","published"].includes(latestJob?.status) && safeURL(latestJob.url) || safeURL(publishedEdition?.url);
    for (const row of root.querySelectorAll("[data-results]")) {
      if ((row.dataset.href || "") !== resultURL) {
        row.replaceChildren();
        if (resultURL) row.append(link("새 버전 열기 ↗", resultURL));
        row.dataset.href = resultURL;
      }
    }
    for (const button of finalButtons) button.disabled = busy || (!pending && !changed);
    byId("reset").hidden = !edits.size;
    byId("reset").disabled = busy || Boolean(pending);
    for (const button of retryButtons) button.hidden = available && !jobOffline || busy;
    for (const [id, box] of checks) {
      const forced = box.dataset.group === "option" && prompts.has(id);
      box.checked = draft.has(id);
      box.disabled = busy || Boolean(pending) || forced;
      const restore = box.dataset.group === "applied";
      const firstEdition = box.hasAttribute("data-first-edition");
      const hasLatest = publishedEdition?.previewIds?.includes(id);
      box.parentElement.hidden = firstEdition && !hasLatest && !box.checked;
      box.parentElement.querySelector(".check-text").textContent = restore
        ? (firstEdition ? "최초 발행본 사용" : "이전 장표 사용")
        : (box.checked ? "제안 선택됨" : "제안 선택");
      const savedSide = hasLatest ? "after" : (restore === Boolean(publicSelected?.has(id)) ? "before" : "after");
      for (const label of cards.get(id).querySelectorAll(".current-label")) {
        label.hidden = firstEdition || (!hasLatest && !publicSelected) || label.dataset.side !== savedSide;
        label.textContent = id === "rate2027" && publicSelected?.has(id) && Date.now() < rateEffective ? "2027년 예약" : "현재 공개본";
      }
      const {field,button,message,other,otherText} = editors.get(id);
      const conflict = sharedConflict(id);
      other.hidden = !conflict;
      if (conflict) otherText.textContent = ownerDrafts.get(id);
      const value = notes.has(id) ? notes.get(id) : savedPrompts.get(id) || "";
      if (value !== field.value) field.value = value;
      const dirty = value.trim() !== (savedPrompts.get(id) || "");
      field.disabled = busy || Boolean(pending);
      button.disabled = busy || Boolean(pending) || !dirty;
      button.textContent = !value.trim() && savedPrompts.has(id) ? "요청 삭제" : dirty ? "저장" : savedPrompts.has(id) ? "저장됨" : "저장";
      const feedback = dirty ? "작성 중 · 최종제출에 포함" : offlineDrafts.has(id) ? "이 브라우저에 저장됨 · 서버 연결 후 최종제출" : savedPrompts.has(id) ? "요청 저장됨 · 최종제출 대기" : "";
      message.textContent = promptFeedback.get(id) || feedback;
    }
  }

  function sharedConflict(id) {
    if (!owner || !ownerDrafts.has(id)) return false;
    const shadow=offlineDrafts.has(id)?offlineDrafts.get(id):guestDrafts.get(id);
    return shadow!==undefined && shadow!==ownerDrafts.get(id);
  }
  function newConflict() {
    let first=null;
    for (const item of items) {
      if (!sharedConflict(item.id)) continue;
      const signature=JSON.stringify([ownerDrafts.get(item.id),offlineDrafts.has(item.id)?offlineDrafts.get(item.id):guestDrafts.get(item.id)]);
      if (conflictsSeen.get(item.id)===signature) continue;
      conflictsSeen.set(item.id,signature);
      if (!first) first=item.id;
    }
    if (!first) return false;
    info="같은 장표에 BK 계정의 기존 요청이 있습니다. 두 내용을 확인한 뒤 최종제출하면 입력란의 요청이 반영됩니다.";
    filter("");
    const panel=editors.get(first).other;
    panel.hidden=false;panel.open=true;
    cards.get(first).scrollIntoView({block:"start"});
    return true;
  }

  function clearMessageForEdit() {
    if (available) info = "";
  }

  function ownerRequest(options = {}) { return apiRequest(reviewAPI,owner,options); }
  function guestRequest(options = {}) { return apiRequest(guestAPI,guestToken,options); }
  function sessionRequest(data) { return apiRequest(sessionAPI,"",{method:"POST",body:JSON.stringify(data),timeoutMs:data.action==="device"?4000:data.action==="sendCode"?50000:12000}); }
  async function apiRequest(url, credential, options = {}) {
    const response = await request(url, {
      ...options,
      headers: {...(credential ? {Authorization:"Bearer "+credential} : {}), ...(options.body ? {"Content-Type":"application/json"} : {})}
    });
    let data = {};
    try { data = await response.json(); } catch {}
    if (!response.ok) {
      const error = new Error(typeof data.message === "string" ? data.message : "서버에서 요청을 완료하지 못했습니다.");
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function displayEdition(data, imageURL) {
    publishedEdition = data?.id ? data : null;
    const previews = new Set(data?.previewIds || []);
    for (const item of items) {
      const next = previews.has(item.id) ? imageURL(item.id) : item.catalogAfter;
      if (item.after === next) continue;
      item.after = next;
      cards.get(item.id).querySelector(".preview-cell.after img").src = next;
      if (openItem?.id === item.id && openSide === "after") setLightbox("after");
    }
  }

  async function readPublicMirror() {
    const releases = new URL("./releases/", location.href);
    const response = await request(new URL("current.json", releases));
    if (!response.ok) throw new Error("No public release record");
    const data = await response.json();
    if (!Array.isArray(data.selected) || !Array.isArray(data.previewIds) ||
      (data.id !== null && (typeof data.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(data.id)))) throw new Error("Invalid release record");
    const release = data.id && new URL(data.id + "/", releases);
    publicSelected = new Set(data.selected);
    if (!owner) saved = new Set(publicSelected);
    displayEdition(release ? {...data, url:release.href} : null, id => new URL("preview/" + encodeURIComponent(id) + ".webp", release).href);
  }

  async function refreshPublic() {
    // The public release and its previews stay readable while the editor is offline.
    if (location.origin === "https://jhkim-lgtm.github.io" && !new URLSearchParams(location.search).has("sandbox")) {
      try { await readPublicMirror(); return; } catch {}
    }
    const [selection] = await Promise.allSettled([
      request(selectionAPI).then(async response => {
        if (!response.ok) throw new Error("Missing selection");
        const data = await response.json();
        if (!validSelection(data)) throw new Error("Invalid selection");
        publicSelected = new Set(data.selected);
        if (!owner) saved = new Set(publicSelected);
      }),
      request(editionAPI).then(async response => {
        if (response.status === 404) { displayEdition(null); return; }
        if (!response.ok) throw new Error("No edition");
        const data = await response.json();
        if (typeof data.id !== "string" || !Array.isArray(data.previewIds)) return;
        displayEdition(data, id => {
          const url = new URL(editionAPI);
          url.searchParams.set("id", data.id);
          url.searchParams.set("preview", id);
          return url.href;
        });
      })
    ]);
    if (!owner && selection.status === "rejected") throw selection.reason;
  }

  async function handleFailure(error, ambiguous = false) {
    if (error.status === 401 || error.status === 403) {
      owner = "";
      try { sessionStorage.removeItem(storageKey); } catch {}
      ownerOnline = false;
      available = guestOnline;
      info = "발행 권한을 다시 확인합니다. 이 페이지에 입력한 요청은 보관했습니다.";
    } else if (error.status === 409) {
      pending = null;
      available = false;
      try { receive(await ownerRequest()); } catch {}
      info = "다른 창에서 수정한 내용을 불러왔습니다. 현재 선택과 요청을 확인한 뒤 다시 제출하세요.";
    } else if (error.status >= 400 && error.status < 500) {
      pending = null;
      info = error.message;
    } else {
      available = false;
      info = ambiguous ? "접수 여부를 확인할 수 없습니다. 다시 연결한 뒤 같은 요청으로 재시도할 수 있습니다." : "연결을 확인할 수 없습니다. 입력 내용을 유지했습니다. 다시 연결해주세요.";
    }
    keepLocal();
  }

  async function refreshState() {
    if (busy) return;
    busy = true;
    status();
    try {
      const editorState = (async()=>{
        if (!owner && !attemptedDevice) {
          attemptedDevice=true;
          try { rememberSession(await sessionRequest({action:"device"})); } catch { return; }
        }
        if (owner) receive(await ownerRequest());
      })();
      const results = await Promise.allSettled([refreshPublic(),guestRequest().then(receiveGuest),editorState]);
      if (owner && results[2]?.status === "rejected") {
        ownerOnline = false;
        if ([401,403].includes(results[2].reason?.status)) clearOwner();
      }
      guestOnline = results[1].status === "fulfilled";
      available = guestOnline || ownerOnline;
      mergeGuestSelection();
      info = available ? "" : "서버 연결을 확인할 수 없습니다. 수정 요청을 이 브라우저에 저장할 수 있습니다.";
    } finally {
      busy = false;
      status();
      schedulePoll();
    }
  }

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (!owner || !latestJob) return;
    const running = ["queued","running","processing"].includes(latestJob.status);
    const awaitingReport = ["completed","published","failed"].includes(latestJob.status) && !latestJob.reportedAt;
    if (!running && !awaitingReport) return;
    pollTimer = setTimeout(async () => {
      if (busy || document.hidden) { schedulePoll(); return; }
      const previous = latestJob.id;
      try {
        const state = await ownerRequest();
        if (!busy && latestJob?.id === previous && state.latestJob) {
          if (state.latestJob.status === "failed" && latestJob.status !== "failed") {
            receive(state);
            info = "수정 요청을 다시 불러왔습니다. 내용을 확인하고 최종제출하면 재시도합니다.";
          }
          const becamePublished = ["published","completed"].includes(state.latestJob.status) && (latestJob.id !== state.latestJob.id || latestJob.status !== state.latestJob.status);
          latestJob = state.latestJob;
          jobOffline = false;
          keepLocal();
          if (becamePublished) await refreshPublic();
        }
      } catch (error) {
        if (error.status === 401 || error.status === 403) await handleFailure(error);
        else jobOffline = true;
      }
      status();
      schedulePoll();
    }, running ? 7000 : 16000);
  }

  function clearOwner() {
    owner="";
    ownerOnline=false;
    try { sessionStorage.removeItem(storageKey); } catch {}
  }
  function rememberSession(data) {
    if (typeof data?.token !== "string" || !data.token || data.token.length>256) throw Error("발행 권한을 확인하지 못했습니다.");
    owner=data.token;
    try { sessionStorage.setItem(storageKey,owner); } catch {}
  }
  function storeOnDevice(id,prompt) {
    offlineDrafts.set(id,prompt);
    if (!persistLocalDrafts()) {
      offlineDrafts.delete(id);
      promptFeedback.set(id,"이 브라우저에서 저장할 수 없습니다. 연결을 확인하고 다시 저장하세요.");
      return;
    }
    notes.delete(id);
    rebuildSaved(); keepLocal();
    promptFeedback.set(id,"이 브라우저에 저장됨 · 서버 연결 후 최종제출");
  }
  async function savePrompt(id) {
    if (busy || pending) return;
    const prompt = editors.get(id).field.value.trim();
    busy = true; promptFeedback.set(id,"저장 중…"); status();
    try {
      // A personal draft created before signing in stays in its original workspace
      // until final acceptance. Other authenticated drafts sync across BK devices.
      const useOwner = !!owner && !guestDrafts.has(id) && !offlineDrafts.has(id);
      if (useOwner) {
        if (!ownerOnline) receive(await ownerRequest());
        receive(await ownerRequest({method:"PUT",body:JSON.stringify({revision,id,prompt})}));
      } else {
        if (!guestOnline) receiveGuest(await guestRequest());
        receiveGuest(await guestRequest({method:"PUT",body:JSON.stringify({revision:guestRevision,id,prompt,selected:[...snapshot()].sort()})}));
      }
      // Keep a deletion override if this private request shadowed a shared BK note.
      if (!prompt && !useOwner && ownerDrafts.has(id)) offlineDrafts.set(id,"");
      else offlineDrafts.delete(id);
      persistLocalDrafts();
      notes.delete(id); rebuildSaved(); keepLocal();
      promptFeedback.set(id,prompt?"저장됨 · 최종제출 대기":"요청을 지웠습니다.");
      available = true; info = "";
    } catch (error) {
      if (error.status===409) {
        if (owner && !guestDrafts.has(id) && !offlineDrafts.has(id)) { try { receive(await ownerRequest()); } catch {} }
        else { try { receiveGuest(await guestRequest()); } catch {} }
        promptFeedback.set(id,"다른 창에서 저장한 내용을 불러왔습니다. 다시 저장하면 이 입력을 반영합니다.");
      } else if (error.status && error.status!==401 && error.status!==403 && error.status<500) {
        promptFeedback.set(id,error.message);
      } else {
        if (error.status===401 || error.status===403) clearOwner();
        storeOnDevice(id,prompt);
      }
    } finally { busy=false; status(); }
  }

  function acceptFinal(job) {
    const submittedGuestRev = pending?.guestRevision;
    pending=null;
    edits.clear();notes.clear();savedPrompts.clear();promptFeedback.clear();
    ownerDrafts.clear(); guestDrafts.clear(); guestSelection=[];
    offlineDrafts.clear();persistLocalDrafts();
    latestJob=job;keepLocal();
    if (Number.isInteger(submittedGuestRev) && submittedGuestRev>0) {
      // A newer edit in a second tab wins the revision check.
      guestRequest({method:"DELETE",body:JSON.stringify({revision:submittedGuestRev})}).then(receiveGuest).catch(()=>{});
    }
  }

  async function finish() {
    if (!pending && newConflict()) return;
    const chosen=snapshot(), prompts=promptSnapshot();
    if (!pending && !prompts.size && !changedSelection(chosen) && latestJob?.status!=="failed") return;
    if (!pending) pending={requestId:crypto.randomUUID(),revision,selected:[...chosen].sort(),drafts:Object.fromEntries(prompts),guestRevision};
    keepLocal(); info="수정 요청을 최종제출하고 있습니다."; status();
    try {
      const {guestRevision:personalRevision,...submission}=pending;
      const result=await ownerRequest({method:"POST",body:JSON.stringify(submission)});
      if (!result.job?.id) throw Error("접수번호를 확인하지 못했습니다.");
      saved=new Set(submission.selected);
      acceptFinal(result.job);
      info="";
      try { receive(await ownerRequest()); } catch { ownerOnline=false; info="접수했습니다. 다시 연결하면 제작 상태를 확인할 수 있습니다."; }
    } catch(error) { await handleFailure(error,true); }
  }

  async function save() {
    if (busy) return;
    busy=true; info="최종제출을 준비하고 있습니다."; status();
    try {
      if (owner) {
        if (!ownerOnline) receive(await ownerRequest());
      } else {
        try { rememberSession(await sessionRequest({action:"device"})); }
        catch(error) {
          if (error.status===401 || error.status===403) {
            info=""; byId("editor-access").showModal(); return;
          }
          throw error;
        }
        if (!await showOwnerWorkspace()) return;
      }
      await finish();
    } catch(error) { await handleFailure(error); }
    finally { busy=false;status();schedulePoll(); }
  }

  async function showOwnerWorkspace() {
    const visible=promptSnapshot(), chosen=snapshot(), previousChanges=new Map(edits);
    const data=await ownerRequest();
    const unseen=Object.entries(data.drafts || {}).some(([id,value])=>!visible.has(id) && !!value) ||
      (data.selected || []).some(id=>!chosen.has(id) && !previousChanges.has(id));
    receive(data);
    if (unseen) {
      info="BK 계정에 저장된 다른 요청도 불러왔습니다. 내용을 확인한 뒤 최종제출을 눌러주세요.";
      return false;
    }
    return true;
  }

  const authDialog=byId("editor-access"), authCode=byId("auth-code"), authEmail=byId("auth-email");
  const codeButton=byId("request-code"), verifyButton=byId("verify-code");
  authDialog.querySelector(".close").addEventListener("click",()=>authDialog.close());
  codeButton.addEventListener("click",async()=>{
    if (!authEmail.reportValidity()) return;
    codeButton.disabled=true;
    byId("access-help").textContent="인증 코드를 요청하고 있습니다.";
    try {
      const data=await sessionRequest({action:"sendCode",email:authEmail.value.trim()});
      if (!data.challenge) throw Error("인증 코드를 요청하지 못했습니다.");
      challenge=data.challenge;
      byId("access-help").textContent="BK 이메일로 받은 인증 코드를 입력하세요.";
      byId("code-label").hidden=false;
      verifyButton.hidden=false;codeButton.textContent="다시 받기";authCode.required=true; authCode.focus();
    } catch(error) { byId("access-help").textContent=error.message || "인증 코드 요청에 실패했습니다."; }
    finally { codeButton.disabled=false; }
  });
  byId("auth-form").addEventListener("submit",async event=>{
    event.preventDefault();
    if (!challenge) { codeButton.click();return; }
    if (busy) return;
    busy=true;codeButton.disabled=true;verifyButton.disabled=true;
    try {
      rememberSession(await sessionRequest({action:"verifyCode",challenge,code:authCode.value.trim()}));
      const proceed=await showOwnerWorkspace();
      authDialog.close();authCode.value="";
      if (proceed) await finish();
    } catch(error) { byId("access-help").textContent=error.message || "인증을 완료하지 못했습니다."; }
    finally { busy=false;codeButton.disabled=false;verifyButton.disabled=false;status();schedulePoll(); }
  });

  function sideLabel(item, side) {
    if (item.firstEdition) return side === "before" ? "최초 발행본" : "최신 발행본";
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

  function makeEditor(item) {
    const form = element("form", "request-editor");
    form.setAttribute("aria-label", item.title + " 수정 요청");
    const label = element("label", "", "수정 요청");
    const field = element("textarea");
    field.id = "prompt-" + item.id;
    label.htmlFor = field.id;
    field.setAttribute("aria-label", item.title + " 수정 요청");
    field.rows = 2;
    field.maxLength = 5000;
    field.placeholder = "이 장표에서 바꿀 문구, 이미지 또는 배치를 적어주세요.";
    const tools = element("div", "request-tools");
    const message = element("p");
    message.id = "feedback-" + item.id;
    message.setAttribute("role", "status");
    field.setAttribute("aria-describedby", message.id);
    const button = element("button", "card-submit", "저장");
    button.type = "submit";
    tools.append(message, button);
    form.append(label, field, tools);
    const other=element("details","shared-request");
    other.hidden=true;
    const otherText=element("p");
    other.append(element("summary","","BK 계정에 저장된 기존 요청"),otherText);
    form.append(other);
    editors.set(item.id, {field, button, message, other, otherText});
    field.value = notes.get(item.id) || "";
    field.addEventListener("input", () => {
      const saved = savedPrompts.get(item.id) || "";
      if (field.value === saved) notes.delete(item.id);
      else notes.set(item.id, field.value);
      promptFeedback.delete(item.id);
      clearMessageForEdit();
      keepLocal();
      status();
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      savePrompt(item.id);
    });
    return form;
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
      if (item.firstEdition) {
        check.dataset.firstEdition = item.firstEdition;
        label.hidden = true;
      }
      const action = item.firstEdition ? "최초 발행본 사용" : item.group === "applied" ? "이전 장표 사용" : "제안 선택";
      check.setAttribute("aria-label", item.title + " " + action);
      check.addEventListener("change", () => {
        if (check.checked === saved.has(item.id)) edits.delete(item.id);
        else edits.set(item.id, check.checked);
        clearMessageForEdit();
        keepLocal();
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
    article.append(makeEditor(item));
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
    restorePreviousPage(seen);
    items = data.items;
    for (const item of items) item.catalogAfter = item.after;
    for (const map of [notes, edits]) for (const id of map.keys()) if (!seen.has(id)) map.delete(id);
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
    const target = location.hash && byId(location.hash.slice(1));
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

  byId("reset").addEventListener("click", () => { edits.clear(); keepLocal(); clearMessageForEdit(); status(); });
  for (const button of retryButtons) button.addEventListener("click", refreshState);
  for (const button of finalButtons) button.addEventListener("click", save);
  window.addEventListener("online", () => { if (loaded) refreshState(); });
  window.addEventListener("offline", () => {
    available = false;
    info = "오프라인입니다. 선택을 유지했습니다. 다시 연결하면 공개본과 대조합니다.";
    status();
  });
  window.addEventListener("hashchange", () => { if (readOwnerLink() && loaded) refreshState(); });
  scheduleRateActivation();
  start();
})();
