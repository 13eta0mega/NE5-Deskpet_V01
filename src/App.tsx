import { useEffect, useRef, useState } from "react";
import {
  COATS,
  EMOTIONS,
  IDLE_ACTIONS,
  GreusCat,
  type CoatPreset,
  type EasingPreset,
  type Emotion,
  type GreusCatHandle,
  type IdleAction,
  type IdleAnchor,
} from "./GreusCat";
import "./app.css";

const emotionLabel: Record<Emotion, { ko: string; en: string }> = {
  idle: { ko: "평온", en: "IDLE" },
  listening: { ko: "듣기", en: "LISTENING" },
  happy: { ko: "기쁨", en: "HAPPY" },
  sleepy: { ko: "졸림", en: "SLEEPY" },
  curious: { ko: "호기심", en: "CURIOUS" },
  alert: { ko: "경계", en: "ALERT" },
  playful: { ko: "장난", en: "PLAYFUL" },
  excited: { ko: "신남", en: "EXCITED" },
  affectionate: { ko: "애정", en: "AFFECTIONATE" },
  relaxed: { ko: "편안", en: "RELAXED" },
  hunting: { ko: "사냥", en: "HUNTING" },
  startled: { ko: "깜짝", en: "STARTLED" },
  anxious: { ko: "불안", en: "ANXIOUS" },
  annoyed: { ko: "짜증", en: "ANNOYED" },
  angry: { ko: "분노", en: "ANGRY" },
  sad: { ko: "슬픔", en: "SAD" },
  scared: { ko: "공포", en: "SCARED" },
  laughing: { ko: "폭소", en: "LAUGHING" },
  love: { ko: "사랑", en: "LOVE" },
  wink: { ko: "윙크", en: "WINK" },
  proud: { ko: "뿌듯", en: "PROUD" },
  thinking: { ko: "고민", en: "THINKING" },
  confused: { ko: "혼란", en: "CONFUSED" },
  disappointed: { ko: "실망", en: "DISAPPOINTED" },
  tired: { ko: "피곤", en: "TIRED" },
  crying: { ko: "울음", en: "CRYING" },
};

const coatLabel: Record<CoatPreset, { ko: string; en: string }> = {
  greeny: { ko: "초록냥", en: "GREENY" },
  cheese: { ko: "치즈냥", en: "CHEESE" },
  calico: { ko: "삼색냥", en: "CALICO" },
  black: { ko: "검은냥", en: "BLACK" },
  custom: { ko: "커스텀", en: "CUSTOM" },
};

const backgrounds = ["#16181c", "#20242b", "#0d1117", "#fff6e9", "#e7f9ed", "#e8e3ff"];

const idleActionLabel: Record<(typeof IDLE_ACTIONS)[number], { ko: string; en: string }> = {
  "air-punch": { ko: "냥냥 펀치", en: "AIR PUNCH" },
  sleep: { ko: "잠자기", en: "SLEEP" },
  stretch: { ko: "기지개", en: "STRETCH" },
  groom: { ko: "세수하기", en: "GROOM" },
  yawn: { ko: "하품", en: "YAWN" },
  knead: { ko: "꾹꾹이", en: "KNEAD" },
  butterfly: { ko: "나비 사냥", en: "BUTTERFLY" },
};

function TransitionCapture({ from, to }: { from: Emotion; to: Emotion }) {
  const [state, setState] = useState<Emotion>(from);
  useEffect(() => {
    const timer = window.setTimeout(() => setState(to), 80);
    return () => window.clearTimeout(timer);
  }, [to]);
  return <main className="capture-shell"><GreusCat coat="greeny" bodyRatio={.86} emotion={state} size={430} durationMs={620} enableIdleActions={false} /></main>;
}

function QaGallery({ mode }: { mode: "emotions" | "actions" }) {
  const items = mode === "emotions" ? EMOTIONS : IDLE_ACTIONS;
  return (
    <main className="qa-gallery">
      <header><strong>GREUS CAT · {mode.toUpperCase()} QA</strong><span>{items.length} CELLS</span></header>
      <section>
        {items.map((item) => {
          const isEmotion = mode === "emotions";
          const title = isEmotion ? emotionLabel[item as Emotion] : idleActionLabel[item as (typeof IDLE_ACTIONS)[number]];
          return (
            <article key={item} data-qa-state={item}>
              <GreusCat
                coat="greeny"
                bodyRatio={.86}
                emotion={isEmotion ? item as Emotion : "idle"}
                idleAction={isEmotion ? undefined : item as IdleAction}
                enableIdleActions={false}
                size={190}
                durationMs={0}
              />
              <p><strong>{title.ko}</strong><span>{title.en}</span></p>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default function App() {
  const searchParams = new URLSearchParams(window.location.search);
  const captureParam = searchParams.get("capture");
  const captureEmotion = EMOTIONS.includes(captureParam as Emotion) ? captureParam as Emotion : null;
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");
  const transitionFrom = EMOTIONS.includes(fromParam as Emotion) ? fromParam as Emotion : null;
  const transitionTo = EMOTIONS.includes(toParam as Emotion) ? toParam as Emotion : null;
  const actionParam = searchParams.get("action");
  const captureAction = IDLE_ACTIONS.includes(actionParam as (typeof IDLE_ACTIONS)[number]) ? actionParam as IdleAction : undefined;
  const galleryParam = searchParams.get("gallery");
  const galleryMode = galleryParam === "emotions" || galleryParam === "actions" ? galleryParam : null;
  const captureAuto = searchParams.get("auto") === "1";
  const requestedIdleDelay = Number(searchParams.get("idleDelay"));
  const captureIdleDelay = Number.isFinite(requestedIdleDelay) && requestedIdleDelay > 0 ? Math.max(500, requestedIdleDelay) : 12000;
  const captureSpeaking = searchParams.get("speaking") === "1";
  const captureBlink = searchParams.get("blink") === "1";
  const captureSpeech = Math.max(0, Math.min(1, Number(searchParams.get("speech") ?? ".72")));
  const rigRef = useRef<GreusCatHandle>(null);
  const [emotion, setEmotion] = useState<Emotion>(captureEmotion ?? "idle");
  const [coat, setCoat] = useState<CoatPreset>("greeny");
  const [customColor, setCustomColor] = useState("#8fd6ff");
  const [bodyRatio, setBodyRatio] = useState(.86);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechLevel, setSpeechLevel] = useState(.72);
  const [easing, setEasing] = useState<EasingPreset>("ease-in-out");
  const [durationMs, setDurationMs] = useState(620);
  const [idleAnchor, setIdleAnchor] = useState<IdleAnchor>("bottom-center");
  const [background, setBackground] = useState("#16181c");
  const [ambientAction, setAmbientAction] = useState<IdleAction>("none");

  const pickEmotion = (next: Emotion) => {
    setEmotion(next);
    rigRef.current?.transitionTo(next);
  };

  const pickCustomColor = (color: string) => {
    setCustomColor(color);
    setCoat("custom");
  };

  if (galleryMode) return <QaGallery mode={galleryMode} />;

  if (captureEmotion) {
    return (
      <main className="capture-shell">
        <GreusCat
          coat="greeny"
          bodyRatio={bodyRatio}
          emotion={captureEmotion}
          isSpeaking={captureSpeaking}
          speechLevel={captureSpeech}
          idleAction={captureAction}
          enableIdleActions={captureAuto}
          idleActionDelayMs={captureIdleDelay}
          forceBlink={captureBlink}
          size={430}
          durationMs={0}
        />
      </main>
    );
  }

  if (transitionFrom && transitionTo) return <TransitionCapture from={transitionFrom} to={transitionTo} />;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          <strong>GREUS CAT</strong>
          <span>SVG ANIMATOR</span>
        </div>
        <div className="build-stats">
          <span>1 CHARACTER</span><i />
          <span>5 COATS</span><i />
          <span>{EMOTIONS.length} CAT STATES</span><i />
          <span>{IDLE_ACTIONS.length} IDLE SURPRISES</span><i />
          <span>LIP SYNC READY</span>
        </div>
      </header>

      <section className="studio-shell">
        <div className="canvas-column">
          <div className="canvas-toolbar">
            <div>
              <span className="online-dot" />
              LIVE PREVIEW
            </div>
            <span>{coatLabel[coat].ko} / {isSpeaking ? "TALKING" : emotionLabel[emotion].en}</span>
          </div>

          <div className="stage" style={{ background }}>
            <div className="stage-grid" />
            <GreusCat
              ref={rigRef}
              coat={coat}
              customColor={customColor}
              bodyRatio={bodyRatio}
              emotion={emotion}
              isSpeaking={isSpeaking}
              speechLevel={speechLevel}
              size={430}
              easing={easing}
              durationMs={durationMs}
              idleAnchor={idleAnchor}
              onIdleActionChange={setAmbientAction}
            />
            <div className="stage-caption">
              <strong>{coatLabel[coat].en} CAT</strong>
              <span>{ambientAction === "none" ? "breath · random blink · random ears" : idleActionLabel[ambientAction].en.toLowerCase()} · {isSpeaking ? "lip sync on" : "lip sync standby"}</span>
            </div>
          </div>

          <div className="state-strip">
            {EMOTIONS.map((item) => (
              <button key={item} className={emotion === item ? "active" : ""} onClick={() => pickEmotion(item)}>
                <span className="state-dot">{item === emotion ? "●" : "○"}</span>
                <b>{emotionLabel[item].ko}</b>
                <small>{emotionLabel[item].en}</small>
              </button>
            ))}
          </div>
        </div>

        <aside className="control-panel">
          <div className="panel-title">
            <span>CAT ANIMATOR</span>
            <b>v3.1</b>
          </div>

          <section>
            <p className="panel-kicker">01 · COAT PRESET</p>
            <div className="coat-switcher">
              {COATS.map((item) => (
                <button key={item} className={coat === item ? "active" : ""} onClick={() => setCoat(item)}>
                  <GreusCat coat={item} customColor={customColor} emotion="idle" size={68} durationMs={0} enableIdleActions={false} />
                  <span>{coatLabel[item].ko}<small>{coatLabel[item].en}</small></span>
                </button>
              ))}
            </div>
            <label className="custom-color-row">
              <span>Custom body color</span>
              <output>{customColor.toUpperCase()}</output>
              <input type="color" value={customColor} onInput={(event) => pickCustomColor(event.currentTarget.value)} />
            </label>
            <label>
              <span>Body height ratio</span>
              <output>{Math.round(bodyRatio * 100)}%</output>
              <input type="range" min=".78" max="1.08" step=".01" value={bodyRatio} onInput={(event) => setBodyRatio(Number(event.currentTarget.value))} />
            </label>
          </section>

          <section>
            <p className="panel-kicker">02 · LIP SYNC</p>
            <button className={`talk-button ${isSpeaking ? "active" : ""}`} onClick={() => setIsSpeaking((value) => !value)}>
              <span className="voice-bars"><i /><i /><i /><i /></span>
              <span><strong>{isSpeaking ? "STOP TALKING" : "START TALKING"}</strong><small>isSpeaking prop</small></span>
            </button>
            <label>
              <span>Mouth openness</span>
              <output>{Math.round(speechLevel * 100)}%</output>
              <input type="range" min="0" max="1" step=".01" value={speechLevel} onInput={(event) => setSpeechLevel(Number(event.currentTarget.value))} />
            </label>
            <p className="control-note">실제 음성 재생 상태를 <code>isSpeaking</code>에 연결하면 입 모션이 자동으로 반복됩니다.</p>
          </section>

          <section>
            <p className="panel-kicker">03 · MOTION</p>
            <label>
              <span>Easing</span>
              <select value={easing} onChange={(event) => setEasing(event.target.value as EasingPreset)}>
                <option value="ease-in-out">Ease in/out</option>
                <option value="snappy">Snappy</option>
                <option value="bouncy">Bouncy</option>
                <option value="dreamy">Dreamy</option>
              </select>
            </label>
            <label>
              <span>Transition</span>
              <output>{durationMs} ms</output>
              <input type="range" min="300" max="1500" step="20" value={durationMs} onInput={(event) => setDurationMs(Number(event.currentTarget.value))} />
            </label>
            <label>
              <span>Breath anchor</span>
              <select value={idleAnchor} onChange={(event) => setIdleAnchor(event.target.value as IdleAnchor)}>
                <option value="bottom-center">Bottom center</option>
                <option value="center">Center</option>
                <option value="top-center">Top center</option>
              </select>
            </label>
            <p className="control-note">머리 위에 포인터를 올리면 쓰다듬기에 반응합니다. 입력이 12초 이상 없으면 7가지 행동을 중복 없이 섞어 한 번씩 보여줍니다.</p>
          </section>

          <section>
            <p className="panel-kicker">04 · CANVAS</p>
            <div className="swatches">
              {backgrounds.map((color) => (
                <button key={color} aria-label={`배경 ${color}`} className={background === color ? "selected" : ""} style={{ background: color }} onClick={() => setBackground(color)} />
              ))}
              <input aria-label="사용자 배경색" type="color" value={background} onChange={(event) => setBackground(event.target.value)} />
            </div>
          </section>
        </aside>
      </section>

      <section className="reference-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ONE CAT / FOUR NATURAL COATS</p>
            <h1>둥근 몸 하나.<br />스물여섯 가지 신호.</h1>
          </div>
          <p>귀의 각도, 수염의 방향, 눈의 긴장도와 꼬리 속도를 함께 바꿔 실제 고양이의 몸짓에 가깝게 구성했습니다. 분노에서는 낮아진 귀와 바닥을 두드리는 꼬리, 슬픔에서는 처진 귀·수염·꼬리가 동시에 반응합니다.</p>
        </div>
        <div className="coat-reference-grid">
          {(["greeny", "cheese", "calico", "black"] as const).map((item, index) => (
            <button key={item} className={coat === item ? "active" : ""} onClick={() => setCoat(item)}>
              <span className="card-index">{String(index + 1).padStart(2, "0")}</span>
              <GreusCat coat={item} bodyRatio={bodyRatio} emotion={emotion} isSpeaking={isSpeaking} speechLevel={speechLevel} size={220} easing={easing} durationMs={durationMs} enableIdleActions={false} />
              <span className="card-label"><strong>{coatLabel[item].ko}</strong><small>{coatLabel[item].en}</small></span>
            </button>
          ))}
        </div>
      </section>

      <footer>
        <span>GREUS CAT RIG · 2026</span>
        <span>BREATH 5S · BLINK RANDOM 3–6S · LISTENING EARS RANDOM 2–5S · {IDLE_ACTIONS.length} IDLE ACTIONS</span>
      </footer>
    </main>
  );
}
