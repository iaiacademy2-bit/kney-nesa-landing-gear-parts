// Main app
const { useState: useStateA, useEffect: useEffectA } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "light",
  "hotspotShape": "numbered",
  "depth": "medium",
  "accent": "red",
  "editPositions": false
}/*EDITMODE-END*/;

function App() {
  const [screen, setScreen] = useStateA("welcome");
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);

  useEffectA(() => {
    document.documentElement.dataset.theme = tweaks.theme;
    document.documentElement.dataset.accent = tweaks.accent;
  }, [tweaks.theme, tweaks.accent]);

  useEffectA(() => {
    function onKey(e) {
      if (screen === "welcome" && (e.key === "Enter" || e.key === " ")) {
        setScreen("explorer");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  return (
    <div className="app">
      {screen === "welcome" && <WelcomeScreen onStart={() => setScreen("explorer")} />}
      {screen === "explorer" && (
        <ExplorerScreen
          onHome={() => setScreen("welcome")}
          onQuiz={() => setScreen("quiz")}
          tweaks={tweaks}
          setTweak={setTweak}
        />
      )}
      {screen === "quiz" && (
        <QuizScreen
          onHome={() => setScreen("welcome")}
          onBackToLearn={() => setScreen("explorer")}
          tweaks={tweaks}
        />
      )}

      <TweaksPanel title="Tweaks">
        <TweakSection label="מראה">
          <TweakRadio
            label="ערכת צבעים"
            value={tweaks.theme}
            onChange={v => setTweak("theme", v)}
            options={[{ label: "כהה", value: "dark" }, { label: "בהיר", value: "light" }]}
          />
          <TweakRadio
            label="צבע מבטא"
            value={tweaks.accent}
            onChange={v => setTweak("accent", v)}
            options={[
              { label: "כחול", value: "red" },
              { label: "ענבר", value: "amber" },
              { label: "ציאן", value: "cyan" },
            ]}
          />
        </TweakSection>
        <TweakSection label="נקודות חמות">
          <TweakRadio
            label="סגנון"
            value={tweaks.hotspotShape}
            onChange={v => setTweak("hotspotShape", v)}
            options={[
              { label: "Pulse", value: "pulse" },
              { label: "Crosshair", value: "crosshair" },
              { label: "Numbered", value: "numbered" },
            ]}
          />
        </TweakSection>
        <TweakSection label="עומק הסבר">
          <TweakRadio
            label="רמה"
            value={tweaks.depth}
            onChange={v => setTweak("depth", v)}
            options={[
              { label: "קצר", value: "short" },
              { label: "בינוני", value: "medium" },
              { label: "מורחב", value: "full" },
            ]}
          />
        </TweakSection>
        <TweakSection label="עריכת מיקומים">
          <TweakToggle
            label="גרור נקודות ידנית"
            value={tweaks.editPositions}
            onChange={(v) => setTweak("editPositions", v)}
          />
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
