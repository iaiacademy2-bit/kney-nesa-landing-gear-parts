// Interactive component explorer
const { useState: useStateE, useEffect: useEffectE, useRef: useRefE, useMemo } = React;

function ExplorerScreen({ onHome, onQuiz, tweaks, setTweak }) {
  const [viewIdx, setViewIdx] = useStateE(0);
  const [activeId, setActiveId] = useStateE(null);
  const [seen, setSeen] = useStateE(() => new Set());
  const [showAll, setShowAll] = useStateE(false);

  // Hotspot position overrides — keyed by `${viewId}.${hotspotId}` → {x, y}
  const [overrides, setOverrides] = useStateE(() => {
    try {return JSON.parse(localStorage.getItem("b777.hotspot-overrides") || "{}");}
    catch {return {};}
  });

  function saveOverride(viewId, hotspotId, x, y) {
    const key = `${viewId}.${hotspotId}`;
    const next = { ...overrides, [key]: { x, y } };
    setOverrides(next);
    try {localStorage.setItem("b777.hotspot-overrides", JSON.stringify(next));} catch {}
  }
  function resetOverrides() {
    setOverrides({});
    try {localStorage.removeItem("b777.hotspot-overrides");} catch {}
  }
  function exportOverrides() {
    // Print updated hotspot arrays for each view, ready to paste into data.js
    const lines = [];
    VIEWS.forEach((v) => {
      lines.push(`// === ${v.label} (${v.id}) ===`);
      v.hotspots.forEach((h) => {
        const ov = overrides[`${v.id}.${h.id}`];
        const x = ov ? ov.x : h.x;
        const y = ov ? ov.y : h.y;
        lines.push(`{ id: "${h.id}", x: ${x.toFixed(1)}, y: ${y.toFixed(1)} },`);
      });
      lines.push("");
    });
    const txt = lines.join("\n");
    console.log(txt);
    try {navigator.clipboard.writeText(txt);} catch {}
    alert("המיקומים הועתקו ללוח (Console). הדבק לתוך data.js במידת הצורך.");
  }

  // Build view with overrides applied
  const view = useMemo(() => {
    const raw = VIEWS[viewIdx];
    return {
      ...raw,
      hotspots: raw.hotspots.map((h) => {
        const ov = overrides[`${raw.id}.${h.id}`];
        return ov ? { ...h, x: ov.x, y: ov.y } : h;
      })
    };
  }, [viewIdx, overrides]);

  const componentIds = Object.keys(COMPONENTS);
  const viewHotspotIds = view.hotspots.map((h) => h.id);
  const viewTotal = viewHotspotIds.length;
  const viewSeen = viewHotspotIds.filter((id) => seen.has(id)).length;
  const editMode = !!tweaks.editPositions;
  const allSeen = viewTotal > 0 && viewSeen === viewTotal;
  const [showCompletionPrompt, setShowCompletionPrompt] = useStateE(false);
  const [completionShown, setCompletionShown] = useStateE(false);

  function openHotspot(id) {
    setActiveId(id);
    setSeen((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  function nextInTour() {
    const ids = view.hotspots.map((h) => h.id);
    if (!activeId) return openHotspot(ids[0]);
    const i = ids.indexOf(activeId);
    // If on the last component AND all are explored — open completion popup
    if (i === ids.length - 1) {
      const allDone = ids.every((id) => seen.has(id));
      if (allDone && !completionShown) {
        setShowCompletionPrompt(true);
        setCompletionShown(true);
        setActiveId(null);
        return;
      }
      setActiveId(null);
      return;
    }
    if (i < 0) {
      setActiveId(null);
      return;
    }
    openHotspot(ids[i + 1]);
  }
  function prevInTour() {
    const ids = view.hotspots.map((h) => h.id);
    if (!activeId) return;
    const i = ids.indexOf(activeId);
    if (i <= 0) return setActiveId(null);
    openHotspot(ids[i - 1]);
  }

  useEffectE(() => {
    function onKey(e) {
      if (e.key === "Escape") setActiveId(null);
      if (e.key === "ArrowLeft") nextInTour(); // RTL: left = next
      if (e.key === "ArrowRight") prevInTour();
      if (e.key >= "1" && e.key <= "5") {
        const n = parseInt(e.key, 10) - 1;
        if (n < VIEWS.length) setViewIdx(n);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId]);

  return (
    <div className="explorer">
      {/* Top bar */}
      <header className="topbar dark">
        <button className="home-btn" onClick={onHome} title="חזרה לדף הפתיחה" style={{ backgroundColor: "rgb(155, 155, 155)" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12 L12 3 L21 12 M5 10 V21 H19 V10" />
          </svg>
        </button>
        <div className="topbar-title">
          <span className="topbar-eyebrow"></span>
          <span className="topbar-main" style={{ color: "rgb(255, 255, 255)", fontWeight: 700, fontFamily: "Heebo", fontSize: "20px" }}>B777 · NOSE LANDING GEAR</span>
        </div>
        <div className="topbar-progress">
          <div className="progress-text">
            <span className="progress-num">{viewSeen}</span>
            <span className="progress-slash">/</span>
            <span className="progress-total" style={{ fontSize: "20px" }}>{viewTotal}</span>
            <span className="progress-label"></span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${viewSeen / Math.max(viewTotal, 1) * 100}%` }}></div>
          </div>
        </div>
        <button
          className={`quiz-cta-btn ${allSeen ? "ready" : "disabled"}`}
          onClick={onQuiz}
          disabled={!allSeen}
          title={allSeen ? "כל הרכיבים נחקרו - בוא נתרגל!" : "חקור את כל הרכיבים כדי לפתוח את התרגול"}>
          
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M9 12 L11 14 L15 10" />
            <circle cx="12" cy="12" r="9" />
          </svg>
          <span>תרגול</span>
          {allSeen && <span className="quiz-cta-pulse"></span>}
        </button>
      </header>

      <div className="explorer-body single-view">
        {/* Left: view thumbnails — hidden when only one view */}
        {VIEWS.length > 1 &&
        <aside className="view-rail" style={{ backgroundColor: "rgba(10, 71, 253, 0.098)" }}>
            <div className="rail-label">זוויות תצוגה</div>
            {VIEWS.map((v, i) =>
          <button
            key={v.id}
            className={`view-thumb ${i === viewIdx ? "active" : ""}`}
            onClick={() => {setViewIdx(i);setActiveId(null);}}>

                <div className="thumb-img-wrap">
                  <img src={v.src} alt={v.label} />
                </div>
                <div className="thumb-meta">
                  <div className="thumb-label">{v.label}</div>
                  <div className="thumb-sub">{v.sub}</div>
                </div>
              </button>
          )}
          </aside>
        }

        {/* Center: image with hotspots */}
        <main className="stage" style={{ backgroundColor: "rgb(255, 255, 255)", borderColor: "rgb(255, 255, 255)" }} data-comment-anchor="fa5c83c2cc-main-177-9">
          <ViewStage
            view={view}
            activeId={activeId}
            seen={seen}
            onHotspot={openHotspot}
            shape={tweaks.hotspotShape}
            showAll={showAll}
            editMode={editMode}
            onMove={(hotspotId, x, y) => saveOverride(view.id, hotspotId, x, y)} />

          <div className="stage-controls">
            <button
              className={`pill-btn ${showAll ? "on" : ""}`}
              onClick={() => setShowAll((s) => !s)} style={{ fontSize: "15px", backgroundColor: "rgb(10, 71, 253)", color: "rgb(255, 255, 255)" }}>
              {showAll ? "הצגת שמות הרכיבים" : "הצגת שמות הרכיבים"}
            </button>
            {editMode &&
            <>
                <button className="pill-btn on" onClick={exportOverrides} title="העתק מיקומים מעודכנים">
                  <span className="dot-mini"></span>
                  ייצא מיקומים
                </button>
                <button className="pill-btn" onClick={resetOverrides} title="אפס כל המיקומים">
                  <span className="dot-mini"></span>
                  אפס מיקומים
                </button>
              </>
            }
          </div>

          {editMode &&
          <div className="edit-mode-banner">
              <span>🎯 מצב עריכת מיקומים — גרור כל נקודה לאן שתרצה</span>
            </div>
          }
        </main>

        {/* Right: detail panel */}
        <aside className={`detail ${activeId ? "open" : ""}`} style={{ backgroundColor: "rgb(255, 255, 255)" }}>
          {activeId ?
          <ComponentDetail
            id={activeId}
            tweaks={tweaks}
            onClose={() => setActiveId(null)}
            onNext={nextInTour}
            onPrev={prevInTour}
            tourIndex={view.hotspots.map((h) => h.id).indexOf(activeId)}
            tourLen={view.hotspots.length}
            allSeen={allSeen} /> :


          <EmptyDetail componentIds={view.hotspots.map((h) => h.id)} seen={seen} onPick={openHotspot} />
          }
        </aside>
      </div>

      {showCompletionPrompt &&
      <div className="completion-overlay" onClick={() => setShowCompletionPrompt(false)} data-comment-anchor="904384a081-div-234-7">
          <div className="completion-card" onClick={(e) => e.stopPropagation()}>
            <button
            className="completion-close"
            onClick={() => setShowCompletionPrompt(false)}
            aria-label="סגור">
            
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6 L18 18 M18 6 L6 18" /></svg>
            </button>

            <div className="completion-burst">
              {[...Array(18)].map((_, i) =>
            <span key={i} className="cb-dot" style={{
              "--i": i,
              "--angle": `${i / 18 * 360}deg`
            }}></span>
            )}
            </div>

            <div className="completion-eyebrow" style={{ fontFamily: "Heebo", fontWeight: "900", fontSize: "40px", width: "450px" }}>סיימתם!</div>
            <h2 className="completion-title" style={{ width: "440px", fontSize: "25px" }}>עכשיו הגיע הזמן לתרגל</h2>
            <p className="completion-sub">


          </p>

            <div className="completion-actions">
              <button className="btn-secondary" onClick={() => setShowCompletionPrompt(false)}>חזרה

            </button>
              <button className="btn-primary" onClick={() => {setShowCompletionPrompt(false);onQuiz();}}>התחילו בתרגול

            </button>
            </div>
          </div>
        </div>
      }
    </div>);

}

function ViewStage({ view, activeId, seen, onHotspot, shape, showAll, editMode, onMove }) {
  const stageRef = useRefE(null);
  const dragRef = useRefE({ id: null, didMove: false });

  function onPointerDown(e, hotspotId) {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { id: hotspotId, didMove: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e, hotspotId) {
    if (!editMode || dragRef.current.id !== hotspotId) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    let x = (e.clientX - rect.left) / rect.width * 100;
    let y = (e.clientY - rect.top) / rect.height * 100;
    x = Math.max(0, Math.min(100, x));
    y = Math.max(0, Math.min(100, y));
    dragRef.current.didMove = true;
    onMove(hotspotId, x, y);
  }
  function onPointerUp(e, hotspotId) {
    if (!editMode || dragRef.current.id !== hotspotId) return;
    try {e.currentTarget.releasePointerCapture(e.pointerId);} catch {}
    setTimeout(() => {dragRef.current = { id: null, didMove: false };}, 50);
  }

  return (
    <div className={`stage-inner ${editMode ? "edit-mode" : ""}`} ref={stageRef} style={{ aspectRatio: `${view.w} / ${view.h}`, borderColor: "rgb(189, 206, 255)" }}>
      <div className="grid-bg"></div>
      <img src={view.src} alt={view.label} className="stage-img" />
      <div className="hotspot-layer">
        {view.hotspots.map((h) => {
          const isActive = h.id === activeId;
          const isSeen = seen.has(h.id);
          const handleClick = () => {
            if (editMode && dragRef.current.didMove) return; // suppress click after drag
            onHotspot(h.id);
          };
          return (
            <button
              key={h.id}
              className={`hotspot shape-${shape || "pulse"} ${isActive ? "active" : ""} ${isSeen ? "seen" : ""} ${showAll ? "show-label" : ""} ${editMode ? "draggable" : ""}`}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              onClick={handleClick}
              onPointerDown={(e) => onPointerDown(e, h.id)}
              onPointerMove={(e) => onPointerMove(e, h.id)}
              onPointerUp={(e) => onPointerUp(e, h.id)}
              onPointerCancel={(e) => onPointerUp(e, h.id)}
              aria-label={COMPONENTS[h.id].he}>

              <span className="hs-pulse"></span>
              <span className="hs-pulse hs-pulse-2"></span>
              <span className="hs-core" style={{ backgroundColor: "rgb(10, 71, 253)", borderColor: "rgb(33, 87, 250)", fontSize: "13px" }}></span>
              <span className="hs-label">{COMPONENTS[h.id].he}</span>
              {editMode &&
              <span className="hs-coords">{h.x.toFixed(1)},&nbsp;{h.y.toFixed(1)}</span>
              }
            </button>);

        })}
      </div>
      <div className="stage-watermark" style={{ display: "none" }}>
        <span>{view.label}</span>
        <span className="wm-dot"></span>
        <span>{view.sub}</span>
      </div>
    </div>);

}

function EmptyDetail({ componentIds, seen, onPick }) {
  return (
    <div className="detail-empty" style={{ borderWidth: "1px", borderStyle: "solid", borderColor: "rgba(0, 0, 0, 0.24)" }}>
      <div className="empty-header">
        <div className="empty-eyebrow" style={{ fontFamily: "Heebo", fontSize: "13px" }}></div>
        <h2 style={{ fontSize: "20px", color: "rgb(240, 109, 30)" }}>לחצו על נקודה כחולה או בחרו רכיב מהרשימה
        </h2>
      </div>
      <ul className="component-list">
        {componentIds.map((id) => {const c = COMPONENTS[id];
          const isSeen = seen.has(id);
          return (
            <li key={id}>
              <button className={`comp-row ${isSeen ? "seen" : ""}`} onClick={() => onPick(id)}>
                <span className="comp-row-mark">{isSeen ? "✓" : ""}</span>
                <span className="comp-row-text">
                  <span className="comp-row-he" style={{ color: "rgb(0, 0, 0)", fontWeight: "500", fontFamily: "Heebo", fontSize: "18px" }}>{c.he} <span className="comp-row-en-inline">({c.en})</span></span>
                </span>
              </button>
            </li>);

        })}
      </ul>
    </div>);

}

function ComponentDetail({ id, tweaks, onClose, onNext, onPrev, tourIndex, tourLen, allSeen }) {
  const c = COMPONENTS[id];
  if (!c) return null;
  const depth = tweaks.depth || "medium";

  return (
    <div className="detail-card" key={id} style={{ borderColor: "rgb(255, 255, 255)" }}>
      <header className="detail-head">
        <button className="close-btn" onClick={onClose} aria-label="סגור">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6 L18 18 M18 6 L6 18" /></svg>
        </button>
      </header>

      <h2 className="detail-title">{c.he}</h2>

      <div className="detail-body">
        {depth !== "short" && <p className="detail-short" data-comment-anchor="cb01cdcb4a-p-391-31">{c.short}</p>}
        {depth === "full" && <p className="detail-long">{c.detail}</p>}
      </div>

      {false && c.fact &&
      <div className="detail-fact" style={{ backgroundColor: "rgb(253, 253, 253)" }}>
          <div className="fact-marker">!</div>
          <div className="fact-text">{c.fact}</div>
        </div>
      }

      <footer className="detail-foot">
        <button className="nav-btn" onClick={onPrev} disabled={tourIndex <= 0}>
          <span>הקודם</span>
        </button>
        <button className="nav-btn primary" onClick={onNext} disabled={tourIndex >= tourLen - 1 && !allSeen}>
          <span>{tourIndex >= tourLen - 1 && allSeen ? "סיום" : "הבא"}</span>
        </button>
      </footer>
    </div>);

}

window.ExplorerScreen = ExplorerScreen;