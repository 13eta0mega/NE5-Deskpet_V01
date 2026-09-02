import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/GreusCat.tsx", import.meta.url), "utf8");
const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/greeny-animal.css", import.meta.url), "utf8");
const workflow = readFileSync(new URL("../.github/workflows/deploy-pages.yml", import.meta.url), "utf8");

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const extractQuotedList = (name) => {
  const match = source.match(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\] as const;`));
  if (!match) return [];
  return [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
};

const emotions = extractQuotedList("EMOTIONS");
const idleActions = extractQuotedList("IDLE_ACTIONS");

check(emotions.length === 26, `expected 26 emotions, found ${emotions.length}`);
check(new Set(emotions).size === emotions.length, "emotion names must be unique");
check(emotions.includes("smug"), "smug emotion is missing");
check(!emotions.includes("hunting"), "legacy hunting emotion must be removed");
check(idleActions.length === 7, `expected 7 idle actions, found ${idleActions.length}`);
check(new Set(idleActions).size === idleActions.length, "idle action names must be unique");

check(source.includes("BLINK_DELAY_RANGE_MS = [3000, 6000]"), "blink delay must be 3–6 seconds");
check(source.includes("LISTENING_EAR_DELAY_RANGE_MS = [2000, 5000]"), "listening ear delay must be 2–5 seconds");
check(source.includes("window.crypto?.getRandomValues"), "motion scheduler must prefer cryptographic randomness");
check(source.includes("BLINK_HOLD_MS = 230"), "blink must remain closed long enough to read");
check(source.includes('className="blink-eyelids"'), "blink must render dedicated curved eyelids");
check(source.includes("BLINKABLE_EMOTIONS"), "blink eligibility must be explicit");
const blinkableBlock = source.match(/BLINKABLE_EMOTIONS[\s\S]*?\]\);/)?.[0] ?? "";
for (const emotion of ["love", "wink", "laughing", "angry", "tired", "crying"]) {
  check(!blinkableBlock.includes(`"${emotion}"`), `${emotion} must not use the round-eye blink`);
}
check(app.includes('searchParams.get("blink") === "1"'), "static blink capture route is missing");
check(source.includes("C99.2 130.4 106.8 130.4 110 127.2"), "left closed eyelid curve is missing");
check(source.includes("C133.2 130.4 140.8 130.4 144 127.2"), "right closed eyelid curve is missing");
check(source.includes('data-testid="head-pet-hitbox"'), "head petting hitbox is missing");
check(source.includes("PETTING_HOVER_DELAY_MS = 360"), "petting hover intent must slow accidental entry");
check(source.includes('data-petting-transition={pettingTransition'), "petting release must keep the gentle transition active");
check(source.includes('onContextMenu={(event) => event.preventDefault()}'), "mobile context-menu suppression is missing");
check(source.includes('onDragStart={(event) => event.preventDefault()}'), "native image drag suppression is missing");
check(source.includes("event.currentTarget.setPointerCapture"), "touch petting must capture the active pointer");
check(source.includes('className="canvas-effects"'), "canvas-anchored emotion effects are missing");
check(source.includes('fill={handFill}'), "coat-aware flat hand fill is missing");
check(source.includes("data-idle-action={activeIdleAction}"), "idle action state must be observable on the SVG");
check(source.includes("data-face-bridge={faceBridging"), "incompatible eye silhouettes must use a visible bridge pose");
check(source.includes("cubicBezierEase(EASING_BEZIER[easing]"), "face morph must share the selected easing preset");
check(source.includes("onEmotionChangeComplete"), "emotion transitions need a completion callback");
check(source.includes('if (autoIdleActionRef.current === "none") scheduleAction'), "incidental activity must not cut off an active idle action");
check(source.includes('className="ear-shell ear-shell-left"'), "left ear needs a deep shell overlap behind the head");
check(source.includes('className="ear-inner-fill ear-inner-left"'), "ear inner color needs a named fill that reaches the head seam");
check(!source.includes('className="ear-inner ear-inner-left"'), "inner ears must not own a transform separate from the shell");
check(source.includes('data-microphone-active={microphoneActive'), "microphone state must be observable on the SVG");
check(source.includes("MICROPHONE_EAR_SAMPLE_RANGE_MS = [1000, 3000]"), "microphone sampling must use random 1–3 second intervals");
check(source.includes("MICROPHONE_TRIGGER_THRESHOLD = .18"), "microphone ear twitch needs a voice threshold");
check(source.includes("microphoneLevelRef.current >= MICROPHONE_TRIGGER_THRESHOLD"), "microphone sampling must gate ear twitches by voice level");
check(source.includes('data-microphone-threshold={MICROPHONE_TRIGGER_THRESHOLD'), "microphone threshold must be observable on the SVG");
check(source.includes('id={speakingMouthClipId}'), "speaking mouth needs a lower-lip clip path");
check(source.includes('M109 139.35 L111.5 139.35 C114 140.7 117 141.15 120 139.35 C123 141.15 126 140.7 128.5 139.35'), "speaking mouth clip must follow the original omega lip contour");
check(!source.includes('<rect x="109" y="139.2" width="22" height="19"'), "speaking mouth must not use a rectangular clip that exposes the inner fill above the omega lip");
check(source.includes('clipPath={isSpeaking && activeIdleAction !== "yawn" ? `url(#${speakingMouthClipId})`'), "speaking mouth clip must activate only while talking outside yawn");
check(source.includes('"--cat-mouth-soft-y"'), "speech openness must control the soft mouth position");
check(source.includes('data-heart-kind="chubby"'), "emotion hearts need the rounded cute-heart artwork");
check(source.includes('className="face-detail face-detail-proud"'), "proud star-eye highlights are missing");
check(source.includes("smugEyeLineShape"), "smug eyes must use clean stroked lids without pupil remnants");
check(source.includes("FACE_BRIDGE_RELEASE_RATIO = .72"), "eye-family bridge must cover the tiny-pupil phase");
check(source.includes("stagedEyeSignature"), "per-eye silhouette changes must use the natural eyelid bridge");
check(source.includes('data-left-eye-line={hasVisibleEyeLine'), "collapsed left eye lines must be explicitly hidden");
check(source.includes('data-right-eye-line={hasVisibleEyeLine'), "collapsed right eye lines must be explicitly hidden");
check(source.includes('className="stretch-paw-print stretch-paw-print-left"'), "stretch needs a left paw-pad mark");
check(source.includes('className="stretch-paw-print stretch-paw-print-right"'), "stretch needs a right paw-pad mark");
check(!source.includes('className="stretch-puff'), "legacy stretch smoke puffs must be removed");
check(source.includes('className="effect effect-playful-star"'), "playful reference star is missing");
check(source.includes('className="face-detail face-detail-sad"'), "sad tear must be anchored to the face");
check(source.includes('className="tail-motion"'), "tail needs a nested motion layer for smooth state transitions");
check(source.includes('className="butterfly-flight"'), "butterfly needs an independent flight layer");
check(source.includes('className="butterfly-body"'), "butterfly body is missing");
check(source.includes('emotion === "love" || emotion === "proud"'), "love and proud must preserve their eyes while petting");
check(source.includes('className="foreground-paw foreground-paw-groom"'), "groom needs a foreground paw layer");
check(!source.includes("clipPath={usesOmegaMask"), "mouth opening must not keep the transition-time clipping mask");

check(!css.includes("cat-listen-left"), "fixed left-ear listening loop must be removed");
check(!css.includes("cat-listen-right"), "fixed right-ear listening loop must be removed");
check(!css.includes("cat-ear-inner-listen"), "fixed inner-ear listening loop must be removed");
check(!css.includes(".ear-inner {"), "inner ear must inherit the outer ear transform as one rigid group");
check(!css.includes('[data-microphone-active="true"] .rig-ear-left'), "microphone input must not continuously deform the left ear");
check(!css.includes('[data-microphone-active="true"] .rig-ear-right'), "microphone input must not continuously deform the right ear");
check(css.includes('[data-ear-twitch="left"] .rig-ear-left'), "left microphone/passive ear twitch routing is missing");
check(css.includes('[data-ear-twitch="right"] .rig-ear-right'), "right microphone/passive ear twitch routing is missing");
check(!css.includes("scaleY(.08)"), "blink must not collapse eyes into dot-like slivers");
check(css.includes('[data-blinking="true"] .blink-eyelids { opacity: 1; }'), "curved eyelids must appear during a blink");
check(css.includes("-webkit-touch-callout: none"), "mobile touch callout must be disabled");
check(css.includes("touch-action: pan-y"), "page-safe touch behavior is missing");
check(css.includes(".canvas-effects > .effect:not(.idle-effect)"), "petting must replace, not stack, canvas emotion effects");
check(css.includes('[data-face-bridge="true"] .blink-eyelids'), "face bridge must render natural curved eyelids");
check(css.includes('translateY(var(--cat-mouth-soft-y))'), "talk cycle must not use a fixed opening at zero speech level");
check(css.includes('scaleY(var(--cat-mouth-lip-open))'), "talking lip compression must follow speech openness");
check(css.includes('[data-speaking="true"]:not([data-idle-action="yawn"]) .morph-mouth-opening'), "yawn must not inherit the speech mouth cycle");
check(css.includes('[data-left-eye-line="true"] .morph-eye-line-left'), "visible left eye line routing is missing");
check(css.includes('[data-right-eye-line="true"] .morph-eye-line-right'), "visible right eye line routing is missing");
check(css.includes('transition-delay: calc(var(--cat-duration) * .78)'), "proud eye stars must wait until round eyes have opened");
check(css.includes("cat-action-stretch-paws"), "stretch paw-pad reveal animation is missing");
check(css.includes('[data-emotion="thinking"] :is(.effect-thinking, .effect-thinking-hand)'), "thinking cloud and chin paw must be visible");
check(css.includes('[data-emotion="affectionate"] .effect-affectionate'), "affectionate must have a distinct subtle heart cue");
check(css.includes('[data-emotion="playful"] .effect-playful-star'), "playful star must animate outside the body rig");
check(css.includes("cat-action-butterfly-eye-track"), "butterfly action must move the pupils with the target");
check(css.includes("translate(224px, 78px)"), "butterfly flight must start to the right of the head");
check(css.includes("translate(20px, 71px)"), "butterfly flight must end to the left of the head");
check(!css.includes("cat-laugh-drop"), "laughing must not use side water drops");
check(!css.includes('data-emotion="hunting"'), "hunting CSS must be removed");
check(css.includes("transform-origin: 84px 98px"), "left ear pivot must stay buried inside the head");
check(css.includes("transform-origin: 156px 98px"), "right ear pivot must stay buried inside the head");
check(!/rig-ear-(?:left|right)[^\n]*translateY\(-/.test(css), "emotion ear poses must not pull the ears away from the head");
check(!css.includes("calc(var(--cat-ear-rest-y) -"), "ear twitch must use rotation/squash instead of upward detachment");
for (const emotion of ["alert", "listening", "startled"]) {
  check(css.includes(`[data-emotion="${emotion}"] .morph-eye`), `${emotion} must target the live morph eyes`);
}
for (const action of idleActions) {
  check(css.includes(`[data-idle-action="${action}"]`), `missing CSS routing for ${action}`);
  check(app.includes(`${action}: {` ) || app.includes(`"${action}": {`), `missing QA label for ${action}`);
}

check(app.includes("04 · IDLE ACTIONS"), "idle-action preview controls are missing");
check(app.includes("navigator.mediaDevices?.getUserMedia"), "microphone capture must use the browser media API");
check(app.includes("마이크 입력 시작"), "microphone start/stop control is missing");
check(app.includes('searchParams.get("mic") === "1"'), "microphone QA capture route is missing");
check(workflow.includes("feat/natural-petting-listening-mic-20260901"), "Pages workflow must deploy the microphone QA branch");
check(workflow.includes("feat/emotion-idle-motion-polish-20260902"), "Pages workflow must deploy the current emotion polish branch");
check(workflow.includes("feat/character-motion-clarity-polish-20260902"), "Pages workflow must deploy the character motion clarity branch");
check(workflow.includes("feat/eye-transition-paw-polish-20260902"), "Pages workflow must deploy the eye transition and paw polish branch");
check(!app.includes("둥근 몸 하나. 스물여섯 가지 신호."), "obsolete lower marketing section must be removed");
check(workflow.includes("feat/svg-motion-guide-implementation-20260901"), "Pages workflow must deploy the current QA branch");
check(workflow.includes("github-pages-motion-qa"), "Pages feature branch must target the allowed motion QA environment");

if (failures.length) {
  console.error(`Motion verification failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Motion verification passed: ${emotions.length} emotions, ${idleActions.length} idle actions, round-eye-only blinking, stable petting, mobile touch protection, and Pages branch routing.`);
}
