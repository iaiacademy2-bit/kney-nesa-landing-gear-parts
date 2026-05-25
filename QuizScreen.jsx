// Quiz / Practice screen
const { useState: useStateQ, useEffect: useEffectQ, useMemo: useMemoQ, useRef: useRefQ } = React;

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function QuizScreen({ onHome, onBackToLearn, tweaks }) {
  // The view we're quizzing on (side view)
  const rawView = VIEWS[0];
  const editMode = !!(tweaks && tweaks.editPositions);

  // Same overrides as ExplorerScreen
  const [overrides, setOverrides] = useStateQ(() => {
    try {return JSON.parse(localStorage.getItem("b777.hotspot-overrides") || "{}");}
    catch {return {};}
  });
  function saveOverride(viewId, hotspotId, x, y) {
    const key = `${viewId}.${hotspotId}`;
    const next = { ...overrides, [key]: { x, y } };
    setOverrides(next);
    try {localStorage.setItem("b777.hotspot-overrides", JSON.stringify(next));} catch {}
  }

  const view = useMemoQ(() => ({
    ...rawView,
    hotspots: rawView.hotspots.map((h) => {
      const ov = overrides[`${rawView.id}.${h.id}`];
      return ov ? { ...h, x: ov.x, y: ov.y } : h;
    })
  }), [rawView, overrides]);

  const hotspotIds = view.hotspots.map((h) => h.id);

  // Phase: "match" → "role" → "summary"  (intro removed)
  const [phase, setPhase] = useStateQ("match");

  // Match phase state
  const [shuffledNames, setShuffledNames] = useStateQ(() => shuffleArray(hotspotIds));
  const [selectedName, setSelectedName] = useStateQ(null);
  const [matched, setMatched] = useStateQ({}); // hotspotId → true
  const [wrongFlash, setWrongFlash] = useStateQ(null); // hotspotId being shaken
  const [mistakes, setMistakes] = useStateQ({}); // hotspotId → count
  const [hintFor, setHintFor] = useStateQ(null);

  // Role phase state
  const [roleQueue, setRoleQueue] = useStateQ([]);
  const [roleIdx, setRoleIdx] = useStateQ(0);
  const [roleAnswers, setRoleAnswers] = useStateQ({});
  const [rolePicked, setRolePicked] = useStateQ(null);
  const [roleOptions, setRoleOptions] = useStateQ([]);

  // Tutorial popup state — auto-shows at start of each new phase
  const [tutorial, setTutorial] = useStateQ("match"); // "match" | "role" | null
  const [seenTutorials, setSeenTutorials] = useStateQ({ match: false, role: false });

  // Stats
  const [startedAt, setStartedAt] = useStateQ(() => Date.now());
  const [endedAt, setEndedAt] = useStateQ(null);

  const allMatched = hotspotIds.every((id) => matched[id]);

  // When match phase completes, transition to role
  useEffectQ(() => {
    if (phase === "match" && allMatched) {
      const queue = shuffleArray(hotspotIds);
      setRoleQueue(queue);
      setRoleIdx(0);
      setRoleAnswers({});
      setRolePicked(null);
      setTimeout(() => {
        setRoleOptions(buildRoleOptions(queue[0]));
        setPhase("role");
        // Auto-open role tutorial (first time)
        if (!seenTutorials.role) {
          setTutorial("role");
        }
      }, 900);
    }
  }, [matched, phase]);

  function closeTutorial() {
    setSeenTutorials((prev) => ({ ...prev, [tutorial]: true }));
    setTutorial(null);
  }

  function openTutorial() {
    if (phase === "match" || phase === "role") {
      setTutorial(phase);
    }
  }

  function buildRoleOptions(componentId) {
    const correct = COMPONENTS[componentId].role;
    const others = Object.keys(COMPONENTS).
    filter((id) => id !== componentId).
    map((id) => COMPONENTS[id].role).
    filter((r) => r && r !== correct);
    const picked = shuffleArray(others).slice(0, 3);
    return shuffleArray([correct, ...picked]);
  }

  function handleNameClick(id) {
    if (matched[id]) return;
    setSelectedName((prev) => prev === id ? null : id);
  }

  function handleHotspotClick(targetId) {
    if (!selectedName || matched[targetId]) return;

    if (selectedName === targetId) {
      setMatched((prev) => ({ ...prev, [targetId]: true }));
      setSelectedName(null);
      setHintFor(null);
    } else {
      setWrongFlash(targetId);
      setMistakes((prev) => {
        const next = { ...prev, [selectedName]: (prev[selectedName] || 0) + 1 };
        if (next[selectedName] >= 2) {
          setHintFor(selectedName);
        }
        return next;
      });
      setTimeout(() => setWrongFlash(null), 600);
    }
  }

  function handleRolePick(option) {
    if (rolePicked && rolePicked.finalized) return;
    const currentId = roleQueue[roleIdx];
    const correct = COMPONENTS[currentId].role === option;
    const attempts = (rolePicked && rolePicked.wrongOptions ? rolePicked.wrongOptions.length : 0) + 1;

    if (correct) {
      // Got it right (either on first or second attempt)
      const next = {
        option,
        correct: true,
        finalized: true,
        attempts,
        wrongOptions: rolePicked ? rolePicked.wrongOptions : []
      };
      setRolePicked(next);
      setRoleAnswers((prev) => ({ ...prev, [currentId]: { picked: option, correct: true, attempts } }));
    } else if (attempts === 1) {
      // First wrong attempt — let them try again
      setRolePicked({
        option,
        correct: false,
        finalized: false,
        attempts,
        wrongOptions: [option]
      });
    } else {
      // Second wrong attempt — reveal correct answer
      const wrongOptions = [...(rolePicked.wrongOptions || []), option];
      setRolePicked({
        option,
        correct: false,
        finalized: true,
        attempts,
        wrongOptions
      });
      setRoleAnswers((prev) => ({ ...prev, [currentId]: { picked: option, correct: false, attempts } }));
    }
  }

  function handleRoleNext() {
    const next = roleIdx + 1;
    if (next >= roleQueue.length) {
      setEndedAt(Date.now());
      setPhase("summary");
      return;
    }
    setRoleIdx(next);
    setRolePicked(null);
    setRoleOptions(buildRoleOptions(roleQueue[next]));
  }

  function restart() {
    setEndedAt(null);
    setShuffledNames(shuffleArray(hotspotIds));
    setSelectedName(null);
    setMatched({});
    setMistakes({});
    setHintFor(null);
    setStartedAt(Date.now());
    setSeenTutorials({ match: false, role: false });
    setTutorial("match");
    setPhase("match");
  }

  return (
    <div className="quiz">
      <header className="topbar dark">
        <button className="home-btn" onClick={onHome} title="חזרה לדף הפתיחה">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12 L12 3 L21 12 M5 10 V21 H19 V10" />
          </svg>
        </button>
        <div className="topbar-title">
          <span className="topbar-eyebrow" style={{ fontFamily: "Heebo", color: "rgb(255, 255, 255)" }}>תרגול ובחינה עצמית</span>
          <span className="topbar-main" style={{ color: "rgb(255, 255, 255)", fontWeight: 700, fontFamily: "Heebo", fontSize: "20px" }}>B777 · NOSE LANDING GEAR</span>
        </div>
        {phase !== "summary" &&
        <div className="quiz-progress-top">
            <QuizPhaseIndicator phase={phase} matched={matched} hotspotIds={hotspotIds} roleIdx={roleIdx} roleLen={roleQueue.length} />
          </div>
        }
      </header>

      <main className="quiz-body">
        {phase === "match" &&
        <MatchPhase
          view={view}
          shuffledNames={shuffledNames}
          selectedName={selectedName}
          matched={matched}
          wrongFlash={wrongFlash}
          mistakes={mistakes}
          hintFor={hintFor}
          onNameClick={handleNameClick}
          onHotspotClick={handleHotspotClick}
          editMode={editMode}
          onMove={(hotspotId, x, y) => saveOverride(view.id, hotspotId, x, y)} />

        }
        {phase === "role" &&
        <RolePhase
          componentId={roleQueue[roleIdx]}
          options={roleOptions}
          picked={rolePicked}
          onPick={handleRolePick}
          onNext={handleRoleNext}
          idx={roleIdx}
          total={roleQueue.length} />

        }
        {phase === "summary" &&
        <QuizSummary
          hotspotIds={hotspotIds}
          mistakes={mistakes}
          roleAnswers={roleAnswers}
          startedAt={startedAt}
          endedAt={endedAt}
          onRestart={restart}
          onBackToLearn={onBackToLearn}
          onHome={onHome} />

        }

        {/* Floating help button */}
        {phase !== "summary" &&
        <button className="help-fab" onClick={openTutorial} title="הצג הסבר">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.5 9 A 2.5 2.5 0 1 1 13 12 V 13.5" />
              <circle cx="12" cy="17" r="0.6" fill="currentColor" />
            </svg>
          </button>
        }

        {/* Tutorial popup */}
        {tutorial === "match" && <MatchTutorial onClose={closeTutorial} />}
        {tutorial === "role" && <RoleTutorial onClose={closeTutorial} />}
      </main>
    </div>);

}

function QuizPhaseIndicator({ phase, matched, hotspotIds, roleIdx, roleLen }) {
  const matchDone = hotspotIds.filter((id) => matched[id]).length;
  return (
    <div className="phase-indicator">
      <div className={`phase-step ${phase === "match" ? "active" : "done"}`}>
        <span className="phase-num">1</span>
        <span className="phase-label">חיבור</span>
        <span className="phase-count">{matchDone}/{hotspotIds.length}</span>
      </div>
      <span className="phase-arrow">←</span>
      <div className={`phase-step ${phase === "role" ? "active" : ""}`}>
        <span className="phase-num">2</span>
        <span className="phase-label">תפקיד</span>
        <span className="phase-count">{phase === "role" ? `${roleIdx + 1}/${roleLen}` : `0/${hotspotIds.length}`}</span>
      </div>
    </div>);

}

function QuizIntro() {return null;}

// ============================================================
// Tutorial popups (auto-shown at start of each phase)
// ============================================================
function TutorialShell({ onClose, eyebrow, title, children, demo }) {
  return (
    <div className="tutorial-overlay" onClick={onClose}>
      <div className="tutorial-card" onClick={(e) => e.stopPropagation()}>
        <button className="tutorial-close" onClick={onClose} aria-label="סגור">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6 L18 18 M18 6 L6 18" />
          </svg>
        </button>

        <div className="tutorial-text" data-comment-anchor="7572b4383a-div-310-9">
          <div className="tutorial-eyebrow">{eyebrow}</div>
          <h2 className="tutorial-title" style={{ margin: "20px 0px 18px" }}>{title}</h2>
          {children}
          <button className="btn-primary tutorial-cta" onClick={onClose}>מוכנים? בואו נתחיל!</button>
        </div>

        <div className="tutorial-demo">{demo}</div>
      </div>
    </div>);
}

function MatchTutorial({ onClose }) {
  return (
    <TutorialShell
      onClose={onClose}
      eyebrow=""
      title="חברו בין השם למיקום"
      demo={<MatchDemoAnimation />}>
      <ol className="tutorial-steps">
        <li data-comment-anchor="15303064ed-li-330-9"><span className="ts-num">1</span><span style={{ fontSize: "16px" }}><b style={{ fontSize: "16px" }}>בחרו</b> שם רכיב מהרשימה</span></li>
        <li><span className="ts-num">2</span><span style={{ fontSize: "16px" }}><b style={{ fontSize: "16px" }}>לחצו</b> על המספר במיקומו בתמונה</span></li>
        <li><span className="ts-num">✓</span><span style={{ fontSize: "16px", width: "280px" }}>נכון? הנקודה תהפוך לירוקה והרכיב יסומן</span></li>
        <li><span className="ts-num">✗</span><span style={{ fontSize: "16px" }}>טעות? נסו שוב</span></li>
      </ol>
    </TutorialShell>);}

function RoleTutorial({ onClose }) {
  return (
    <TutorialShell
      onClose={onClose}
      eyebrow=""
      title="ענו על השאלות הבאות"
      demo={<RoleDemoAnimation />}>
      <ol className="tutorial-steps no-nums">
        <li><span style={{ fontSize: "16px" }}>לפניכם 4 תשובות אפשריות, בחרו את התשובה המתאימה</span></li>
      </ol>
    </TutorialShell>);}

// Animated demo: cursor selects a name → moves to image → clicks number → turns green
function MatchDemoAnimation() {
  return (
    <svg viewBox="0 0 360 200" className="demo-svg" xmlns="http://www.w3.org/2000/svg">
      {/* Left panel - name list */}
      <rect x="8" y="14" width="120" height="172" rx="10" fill="#f7f9ff" stroke="#d8dde9" />

      {/* Name rows */}
      <g className="demo-name demo-name-1">
        <rect x="16" y="24" width="104" height="28" rx="6" fill="white" stroke="#d8dde9" />
        <circle cx="28" cy="38" r="5" fill="none" stroke="#b5bcd1" strokeWidth="1.5" />
        <rect x="40" y="32" width="64" height="6" rx="2" fill="#494f6c" opacity="0.7" />
        <rect x="40" y="42" width="44" height="4" rx="2" fill="#6a7090" opacity="0.5" />
      </g>
      <g className="demo-name demo-name-2">
        <rect x="16" y="58" width="104" height="28" rx="6" fill="white" stroke="#d8dde9" />
        <circle cx="28" cy="72" r="5" fill="none" stroke="#b5bcd1" strokeWidth="1.5" />
        <rect x="40" y="66" width="56" height="6" rx="2" fill="#494f6c" opacity="0.7" />
        <rect x="40" y="76" width="40" height="4" rx="2" fill="#6a7090" opacity="0.5" />
      </g>
      <g className="demo-name demo-name-3">
        <rect x="16" y="92" width="104" height="28" rx="6" fill="white" stroke="#d8dde9" />
        <circle cx="28" cy="106" r="5" fill="none" stroke="#b5bcd1" strokeWidth="1.5" />
        <rect x="40" y="100" width="72" height="6" rx="2" fill="#494f6c" opacity="0.7" />
        <rect x="40" y="110" width="48" height="4" rx="2" fill="#6a7090" opacity="0.5" />
      </g>

      {/* Right panel - image area */}
      <rect x="138" y="14" width="214" height="172" rx="10" fill="#fafbff" stroke="#d8dde9" />

      {/* Schematic landing gear lines */}
      <g stroke="#b5bcd1" strokeWidth="1.5" fill="none">
        <path d="M 200 30 L 230 60" />
        <path d="M 230 60 L 240 130" />
        <path d="M 240 130 L 250 160" />
        <path d="M 240 130 L 280 130" />
        <path d="M 220 60 L 240 60" />
      </g>

      {/* Hotspot numbers on image */}
      <g className="demo-hotspot demo-hotspot-1">
        <circle cx="218" cy="40" r="13" fill="white" stroke="#1C48F0" strokeWidth="2" />
        <text x="218" y="44" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1C48F0">1</text>
      </g>
      <g className="demo-hotspot demo-hotspot-2">
        <circle cx="238" cy="90" r="13" fill="white" stroke="#1C48F0" strokeWidth="2" />
        <text x="238" y="94" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1C48F0">2</text>
      </g>
      <g className="demo-hotspot demo-hotspot-3">
        <circle cx="258" cy="150" r="13" fill="white" stroke="#1C48F0" strokeWidth="2" />
        <text x="258" y="154" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1C48F0">3</text>
      </g>

      {/* Animated cursor */}
      <g className="demo-cursor">
        <path d="M 0 0 L 0 16 L 4 12 L 7 18 L 9 17 L 6 11 L 11 11 Z"
        fill="#0a0e1f" stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    </svg>);
}

function RoleDemoAnimation() {
  return (
    <svg viewBox="0 0 360 200" className="demo-svg" xmlns="http://www.w3.org/2000/svg">
      {/* Question title */}
      <rect x="18" y="14" width="120" height="8" rx="3" fill="#15192e" opacity="0.85" />
      <rect x="18" y="28" width="84" height="6" rx="2" fill="#6a7090" opacity="0.6" />

      {/* Options */}
      <g className="demo-opt demo-opt-1">
        <rect x="18" y="46" width="324" height="28" rx="8" fill="white" stroke="#d8dde9" strokeWidth="1.5" />
        <rect x="28" y="56" width="22" height="10" rx="3" fill="#f0f3fa" />
        <rect x="58" y="58" width="200" height="6" rx="2" fill="#494f6c" opacity="0.7" />
      </g>
      <g className="demo-opt demo-opt-2">
        <rect x="18" y="80" width="324" height="28" rx="8" fill="white" stroke="#d8dde9" strokeWidth="1.5" />
        <rect x="28" y="90" width="22" height="10" rx="3" fill="#f0f3fa" />
        <rect x="58" y="92" width="240" height="6" rx="2" fill="#494f6c" opacity="0.7" />
      </g>
      <g className="demo-opt demo-opt-3 demo-correct">
        <rect x="18" y="114" width="324" height="28" rx="8" fill="white" stroke="#d8dde9" strokeWidth="1.5" />
        <rect x="28" y="124" width="22" height="10" rx="3" fill="#f0f3fa" />
        <rect x="58" y="126" width="180" height="6" rx="2" fill="#494f6c" opacity="0.7" />
        <circle cx="330" cy="128" r="9" className="demo-check-bg" fill="#2d8f49" opacity="0" />
        <path d="M 326 128 L 330 132 L 336 124" stroke="white" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" className="demo-check" opacity="0" />
      </g>
      <g className="demo-opt demo-opt-4">
        <rect x="18" y="148" width="324" height="28" rx="8" fill="white" stroke="#d8dde9" strokeWidth="1.5" />
        <rect x="28" y="158" width="22" height="10" rx="3" fill="#f0f3fa" />
        <rect x="58" y="160" width="160" height="6" rx="2" fill="#494f6c" opacity="0.7" />
      </g>

      <g className="demo-cursor demo-cursor-role">
        <path d="M 0 0 L 0 16 L 4 12 L 7 18 L 9 17 L 6 11 L 11 11 Z"
        fill="#0a0e1f" stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    </svg>);
}

function MatchPhase({ view, shuffledNames, selectedName, matched, wrongFlash, mistakes, hintFor, onNameClick, onHotspotClick, editMode, onMove }) {
  const stageRef = useRefQ(null);
  const dragRef = useRefQ({ id: null, didMove: false });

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
    onMove && onMove(hotspotId, x, y);
  }
  function onPointerUp(e, hotspotId) {
    if (!editMode || dragRef.current.id !== hotspotId) return;
    try {e.currentTarget.releasePointerCapture(e.pointerId);} catch {}
    setTimeout(() => {dragRef.current = { id: null, didMove: false };}, 50);
  }

  return (
    <div className="match-phase">
      <aside className="match-names">
        <div className="match-eyebrow"></div>
        <h2 className="match-title">בחר שם רכיב</h2>
        <p className="match-instructions">
          ואז לחץ על המיקום שלו בתמונה.
          {editMode && <span style={{ display: "block", marginTop: 8, color: "var(--accent)", fontWeight: 600 }}>🎯 מצב עריכת מיקומים פעיל — גרור נקודות לכיוון</span>}
        </p>

        <ul className="match-name-list">
          {shuffledNames.map((id) => {
            const c = COMPONENTS[id];
            const isMatched = !!matched[id];
            const isSelected = selectedName === id;
            return (
              <li key={id}>
                <button
                  className={`match-name ${isMatched ? "matched" : ""} ${isSelected ? "selected" : ""}`}
                  onClick={() => onNameClick(id)}
                  disabled={isMatched}>
                  
                  <span className="match-name-mark">
                    {isMatched ? "✓" : isSelected ? "●" : ""}
                  </span>
                  <span className="match-name-text">{c.he}</span>
                </button>
              </li>);

          })}
        </ul>

        {hintFor &&
        <div className="match-hint">
            <div className="hint-label" style={{ fontFamily: "Heebo", fontSize: "14px" }}>רמז</div>
            <div className="hint-text">{COMPONENTS[hintFor].short}</div>
          </div>
        }
      </aside>

      <div className="match-stage-wrap">
        <div className={`match-stage ${editMode ? "edit-mode" : ""}`} ref={stageRef} style={{ aspectRatio: `${view.w} / ${view.h}` }}>
          <img src={view.src} alt={view.label} className="match-stage-img" />
          <div className="hotspot-layer">
            {view.hotspots.map((h, i) => {
              const isMatched = !!matched[h.id];
              const isWrong = wrongFlash === h.id;
              const handleClick = () => {
                if (editMode && dragRef.current.didMove) return;
                onHotspotClick(h.id);
              };
              return (
                <button
                  key={h.id}
                  className={`quiz-hotspot ${isMatched ? "matched" : ""} ${isWrong ? "wrong" : ""} ${selectedName ? "ready" : ""} ${editMode ? "draggable" : ""}`}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  onClick={handleClick}
                  onPointerDown={(e) => onPointerDown(e, h.id)}
                  onPointerMove={(e) => onPointerMove(e, h.id)}
                  onPointerUp={(e) => onPointerUp(e, h.id)}
                  onPointerCancel={(e) => onPointerUp(e, h.id)}
                  aria-label={`רכיב ${i + 1}`}>
                  
                  <span className="quiz-hs-core">{i + 1}</span>
                  {isMatched && <span className="quiz-hs-label">{COMPONENTS[h.id].he}</span>}
                  {editMode &&
                  <span className="hs-coords">{h.x.toFixed(1)},&nbsp;{h.y.toFixed(1)}</span>
                  }
                </button>);

            })}
          </div>
        </div>
      </div>
    </div>);

}

function RolePhase({ componentId, options, picked, onPick, onNext, idx, total }) {
  const c = COMPONENTS[componentId];
  if (!c) return null;
  const wrongOptions = picked && picked.wrongOptions ? picked.wrongOptions : [];
  const finalized = picked && picked.finalized;
  const tryAgain = picked && !picked.finalized && !picked.correct;

  return (
    <div className="role-phase">
      <div className="role-inner">
        <div className="role-eyebrow"> {idx + 1}/{total}</div>
        <h2 className="role-title" style={{ fontSize: "28px" }}>{c.he}</h2>
        <p className="role-question" style={{ fontSize: "16px" }}>מה תפקידו של הרכיב הזה?</p>

        <ul className="role-options">
          {options.map((opt, i) => {
            const isCorrect = c.role === opt;
            const wasWrong = wrongOptions.includes(opt);
            let cls = "role-option";

            if (finalized) {
              // Final state — reveal everything
              if (isCorrect) cls += " correct";else
              if (wasWrong) cls += " wrong";else
              cls += " dim";
            } else if (tryAgain) {
              // After first wrong — mark wrong choice, keep others active
              if (wasWrong) cls += " wrong";
            }

            const isDisabled = finalized || wasWrong;
            return (
              <li key={i}>
                <button className={cls} onClick={() => onPick(opt)} disabled={isDisabled}>
                  <span className="role-option-text" style={{ fontSize: "16px" }}>{opt}</span>
                  {finalized && isCorrect && <span className="role-option-mark">✓</span>}
                  {wasWrong && <span className="role-option-mark">✗</span>}
                </button>
              </li>);

          })}
        </ul>

        {/* Inline "try again" feedback after first wrong attempt */}
        {tryAgain &&
        <div className="role-feedback try-again">
            <div className="rf-head">לא בדיוק — נסו שוב</div>
            <p className="rf-body-mini">יש לכם עוד הזדמנות לבחור את התשובה הנכונה.</p>
          </div>
        }

        {/* Final feedback */}
        {finalized &&
        <div className={`role-feedback ${picked.correct ? "correct" : "wrong"}`}>
            <div className="rf-head">
              {picked.correct ?
            picked.attempts === 1 ? "תשובה נכונה" : "נכון, ניסיון שני!" :
            "כדאי לחזור על הרכיב הזה — הנה התשובה הנכונה"}
            </div>
            {!picked.correct &&
          <div className="rf-correct-answer">
                <div className="rf-correct-label">תשובה נכונה</div>
                <div className="rf-correct-text">{c.role}</div>
              </div>
          }
            <p className="rf-body">{c.short}</p>
            <button className="btn-primary" onClick={onNext}>
              {idx + 1 < total ? "השאלה הבאה" : "סיום וצפייה בתוצאות"}
            </button>
          </div>
        }
      </div>
    </div>);

}

function QuizSummary({ hotspotIds, mistakes, roleAnswers, startedAt, endedAt, onRestart, onBackToLearn, onHome }) {
  const matchScore = hotspotIds.length - Object.keys(mistakes).filter((id) => mistakes[id] > 0).length;
  const roleScore = Object.values(roleAnswers).filter((a) => a.correct).length;
  const total = hotspotIds.length * 2;
  const score = matchScore + roleScore;
  const pct = Math.round(score / total * 100);
  const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
  const seconds = Math.round((endedAt - startedAt) / 1000);
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const timeStr = mins ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;

  const headline = pct >= 90 ? "מצוין!" : pct >= 70 ? "כל הכבוד!" : pct >= 50 ? "התקדמת יפה" : "כדאי לחזור ולתרגל";
  const subtitle = pct >= 90 ? "ביצועים מעולים — שולט בכל הרכיבים" :
  pct >= 70 ? "ידע טוב — עוד מעט הגעת לשלמות" :
  pct >= 50 ? "התחלה טובה — שווה לחזור על הרכיבים החלשים" :
  "מומלץ לחזור לחומר הלמידה ולנסות שוב";

  // Animated ring (circumference for 80px radius)
  const ringRadius = 80;
  const ringCirc = 2 * Math.PI * ringRadius;
  const [animatedPct, setAnimatedPct] = useStateQ(0);
  useEffectQ(() => {
    const start = Date.now();
    const dur = 1100;
    let raf;
    function tick() {
      const t = Math.min(1, (Date.now() - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedPct(Math.round(pct * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pct]);
  const ringOffset = ringCirc - animatedPct / 100 * ringCirc;

  const weakIds = hotspotIds.filter((id) =>
  mistakes[id] && mistakes[id] > 0 ||
  roleAnswers[id] && !roleAnswers[id].correct
  );

  return (
    <div className="quiz-summary">
      <div className="qs-inner">
        <div className="qs-header">
          <div className="qs-eyebrow"></div>
          <h1 className="qs-title">{headline}</h1>
          <p className="qs-subtitle">{subtitle}</p>
        </div>

        <div className="qs-hero">
          <div className="qs-ring-wrap">
            <svg viewBox="0 0 200 200" className="qs-ring-svg">
              <defs>
                <linearGradient id="qsRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="oklch(0.65 0.20 240)" />
                  <stop offset="100%" stopColor="oklch(0.51 0.27 264)" />
                </linearGradient>
              </defs>
              <circle cx="100" cy="100" r={ringRadius}
              fill="none" stroke="oklch(0.92 0.02 264)" strokeWidth="14" />
              <circle cx="100" cy="100" r={ringRadius}
              fill="none" stroke="url(#qsRingGrad)" strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 100 100)" />
              
            </svg>
            <div className="qs-ring-inner">
              <div className="qs-ring-pct">{animatedPct}<span>%</span></div>
              <div className="qs-ring-score">{score} / {total}</div>
            </div>
          </div>

          <div className="qs-stars">
            {[1, 2, 3].map((i) =>
            <span key={i} className={`qs-star ${i <= stars ? "lit" : ""}`} style={{ animationDelay: `${(i - 1) * 0.2}s` }}>★</span>
            )}
          </div>
        </div>

        <div className="qs-stats">
          <div className="qs-stat">
            <div className="qs-stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <div className="qs-stat-body">
              <div className="qs-stat-value">{matchScore}<span className="qs-stat-of">/{hotspotIds.length}</span></div>
              <div className="qs-stat-label">חיבור שם-מיקום</div>
            </div>
          </div>
          <div className="qs-stat">
            <div className="qs-stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9 A 3 3 0 1 1 12 13 V 14" />
                <circle cx="12" cy="17" r="0.5" fill="currentColor" />
              </svg>
            </div>
            <div className="qs-stat-body">
              <div className="qs-stat-value">{roleScore}<span className="qs-stat-of">/{hotspotIds.length}</span></div>
              <div className="qs-stat-label">בחירת תפקיד</div>
            </div>
          </div>
          <div className="qs-stat">
            <div className="qs-stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="qs-stat-body">
              <div className="qs-stat-value">{timeStr}</div>
              <div className="qs-stat-label">זמן השלמה</div>
            </div>
          </div>
        </div>

        {weakIds.length > 0 &&
        <div className="qs-weak">
            <div className="qs-weak-head">
              <div className="qs-weak-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 9v4M12 17h.01" />
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                </svg>
              </div>
              <h3>רכיבים מומלצים לחזרה</h3>
              <span className="qs-weak-count">{weakIds.length}</span>
            </div>
            <ul>
              {weakIds.map((id) =>
            <li key={id}>
                  <span className="qs-weak-num">{hotspotIds.indexOf(id) + 1}</span>
                  <div className="qs-weak-body">
                    <span className="qs-weak-name">{COMPONENTS[id].he} <span className="qs-weak-en">({COMPONENTS[id].en})</span></span>
                    <span className="qs-weak-role">{COMPONENTS[id].role}</span>
                  </div>
                </li>
            )}
            </ul>
          </div>
        }

        <div className="qs-actions">
          <button className="btn-secondary" onClick={onHome}>חזרה לדף הפתיחה</button>
          <button className="btn-secondary" onClick={onBackToLearn}>חזור ללמידה</button>
          <button className="btn-primary" onClick={onRestart}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            נסה שוב
          </button>
        </div>
      </div>
    </div>);
}

function DotsBurst() {
  const dots = useMemoQ(() => {
    const a = [];
    for (let i = 0; i < 30; i++) {
      a.push({
        x: 50 + (Math.random() - 0.5) * 80,
        y: 50 + (Math.random() - 0.5) * 60,
        r: 2 + Math.random() * 10,
        d: Math.random() * 0.6
      });
    }
    return a;
  }, []);
  return (
    <svg viewBox="0 0 100 100" className="dots-burst-svg" preserveAspectRatio="none">
      {dots.map((d, i) =>
      <circle key={i} cx={d.x} cy={d.y} r={d.r}
      fill="var(--accent)"
      opacity={0.15}
      style={{ animationDelay: `${d.d}s` }} />

      )}
    </svg>);

}

window.QuizScreen = QuizScreen;