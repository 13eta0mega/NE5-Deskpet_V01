import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import "./greeny-animal.css";

export const EMOTIONS = [
  "idle",
  "listening",
  "happy",
  "sleepy",
  "curious",
  "alert",
  "playful",
  "excited",
  "affectionate",
  "relaxed",
  "hunting",
  "startled",
  "anxious",
  "annoyed",
  "angry",
  "sad",
  "scared",
  "laughing",
  "love",
  "wink",
  "proud",
  "thinking",
  "confused",
  "disappointed",
  "tired",
  "crying",
] as const;
export const COATS = ["greeny", "cheese", "calico", "black", "custom"] as const;
export const IDLE_ACTIONS = [
  "air-punch",
  "sleep",
  "stretch",
  "groom",
  "yawn",
  "knead",
  "butterfly",
] as const;

export type Emotion = (typeof EMOTIONS)[number];
export type CoatPreset = (typeof COATS)[number];
export type IdleAction = "none" | (typeof IDLE_ACTIONS)[number];
export type EasingPreset = "ease-in-out" | "snappy" | "bouncy" | "dreamy";
export type IdleAnchor = "bottom-center" | "center" | "top-center";
export type GreusCatHandle = { transitionTo: (emotion: Emotion) => void };

export const BLINK_DELAY_RANGE_MS = [3000, 6000] as const;
export const LISTENING_EAR_DELAY_RANGE_MS = [2000, 5000] as const;
export const BLINK_HOLD_MS = 230;

const IDLE_EAR_DELAY_RANGE_MS = [9000, 18000] as const;
const EAR_TWITCH_DURATION_MS = 780;
const DEFAULT_IDLE_ACTION_DELAY_MS = 12000;
const IDLE_ACTION_DURATION_MS: Record<(typeof IDLE_ACTIONS)[number], number> = {
  "air-punch": 2800,
  sleep: 9000,
  stretch: 3300,
  groom: 4400,
  yawn: 3400,
  knead: 4600,
  butterfly: 5400,
};

const BLINKABLE_EMOTIONS = new Set<Emotion>([
  "idle",
  "listening",
  "happy",
  "curious",
  "alert",
  "startled",
  "thinking",
]);

function randomUnit() {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const sample = new Uint32Array(1);
    window.crypto.getRandomValues(sample);
    return sample[0] / 0x1_0000_0000;
  }
  return Math.random();
}

function randomBetween([minimum, maximum]: readonly [number, number]) {
  return minimum + (maximum - minimum) * randomUnit();
}

function shuffledIdleActions() {
  const result = [...IDLE_ACTIONS];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(randomUnit() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Shape = number[];
type FacePose = {
  leftEye: Shape;
  rightEye: Shape;
  leftEyeLine: Shape;
  rightEyeLine: Shape;
  leftBrow: Shape;
  rightBrow: Shape;
  mouthLine: Shape;
  mouthOuter: Shape;
  mouthInner: Shape;
};

const KAPPA = .5522848;
const ellipseShape = (cx: number, cy: number, rx: number, ry: number): Shape => [
  cx - rx, cy,
  cx - rx, cy - KAPPA * ry, cx - KAPPA * rx, cy - ry, cx, cy - ry,
  cx + KAPPA * rx, cy - ry, cx + rx, cy - KAPPA * ry, cx + rx, cy,
  cx + rx, cy + KAPPA * ry, cx + KAPPA * rx, cy + ry, cx, cy + ry,
  cx - KAPPA * rx, cy + ry, cx - rx, cy + KAPPA * ry, cx - rx, cy,
];

const crescentShape = (cx: number, cy: number, width: number, height: number, tilt = 0): Shape => {
  const leftX = cx - width / 2;
  const rightX = cx + width / 2;
  const leftY = cy + tilt / 2;
  const rightY = cy - tilt / 2;
  const middleY = (leftY + rightY) / 2;
  return [
    leftX, leftY,
    leftX + width * .16, leftY + tilt * -.08, cx - width * .16, middleY, cx, middleY,
    cx + width * .16, middleY, rightX - width * .16, rightY + tilt * .08, rightX, rightY,
    rightX, rightY + height * .58, cx + width * .22, cy + height, cx, cy + height,
    cx - width * .22, cy + height, leftX, leftY + height * .58, leftX, leftY,
  ];
};

const heartShape = (cx: number, cy: number, size: number): Shape => [
  cx, cy + size * .92,
  cx - size * .34, cy + size * .62, cx - size, cy + size * .22, cx - size, cy - size * .24,
  cx - size, cy - size * .76, cx - size * .36, cy - size, cx, cy - size * .43,
  cx + size * .36, cy - size, cx + size, cy - size * .76, cx + size, cy - size * .24,
  cx + size, cy + size * .22, cx + size * .34, cy + size * .62, cx, cy + size * .92,
];

const lineShape = (...values: number[]): Shape => values;
const EYE_LINE_HIDDEN_LEFT = lineShape(103, 127, 103, 127, 103, 127, 103, 127, 103, 127, 103, 127, 103, 127);
const EYE_LINE_HIDDEN_RIGHT = lineShape(137, 127, 137, 127, 137, 127, 137, 127, 137, 127, 137, 127, 137, 127);
const chevronLineShape = (cx: number, cy: number, direction: 1 | -1, scale = 1): Shape => [
  cx - direction * 7 * scale, cy - 5.5 * scale,
  cx - direction * 4.2 * scale, cy - 4.1 * scale, cx + direction * .8 * scale, cy - 1.2 * scale, cx + direction * 4 * scale, cy,
  cx + direction * .8 * scale, cy + 1.2 * scale, cx - direction * 4.2 * scale, cy + 4.1 * scale, cx - direction * 7 * scale, cy + 5.5 * scale,
];
const CAT_MOUTH = lineShape(111.5, 139, 114, 143.5, 117, 145, 120, 139, 123, 145, 126, 143.5, 128.5, 139);
const FROWN_MOUTH = lineShape(113, 147, 115, 143, 117, 139, 120, 139, 123, 139, 125, 143, 127, 147);
const HUNT_MOUTH = lineShape(115, 142, 117.5, 141, 122.5, 141, 125, 142);
const MOUTH_LINE_HIDDEN = lineShape(120, 141, 120, 141, 120, 141, 120, 141, 120, 141, 120, 141, 120, 141);
// Dormant brows fold into the black eye fill, so no opacity swap is needed.
const BROW_HIDDEN_LEFT = lineShape(103, 127, 103, 127, 103, 127, 103, 127);
const BROW_HIDDEN_RIGHT = lineShape(137, 127, 137, 127, 137, 127, 137, 127);
const CLOSED_MOUTH = ellipseShape(120, 140.5, 0, 0);
const HAPPY_MOUTH_OUTER = lineShape(
  111.7, 139.4,
  113.8, 140.9, 117.1, 141.5, 120, 139.4,
  122.9, 141.5, 126.2, 140.9, 128.3, 139.4,
  128.4, 147.8, 125.1, 154.7, 120, 154.7,
  114.9, 154.7, 111.6, 147.8, 111.7, 140,
);
const HAPPY_MOUTH_INNER = ellipseShape(120, 151.2, 4.25, 2.55);

const cubicPath = (shape: Shape) => `M${shape[0]} ${shape[1]} C${shape.slice(2, 8).join(" ")} C${shape.slice(8, 14).join(" ")} C${shape.slice(14, 20).join(" ")} C${shape.slice(20, 26).join(" ")} Z`;
const openPath = (shape: Shape) => `M${shape[0]} ${shape[1]} C${shape.slice(2, 8).join(" ")} C${shape.slice(8, 14).join(" ")}`;
const browPath = (shape: Shape) => `M${shape[0]} ${shape[1]} C${shape.slice(2, 8).join(" ")}`;
const mixShape = (from: Shape, to: Shape, amount: number) => from.map((value, index) => value + (to[index] - value) * amount);

function facePoseFor(emotion: Emotion): FacePose {
  let leftEye = ellipseShape(103, 127, 4.6, 5.2);
  let rightEye = ellipseShape(137, 127, 4.6, 5.2);
  let leftEyeLine = EYE_LINE_HIDDEN_LEFT;
  let rightEyeLine = EYE_LINE_HIDDEN_RIGHT;
  let leftBrow = BROW_HIDDEN_LEFT;
  let rightBrow = BROW_HIDDEN_RIGHT;
  let mouthLine = CAT_MOUTH;
  let mouthOuter = CLOSED_MOUTH;
  let mouthInner = CLOSED_MOUTH;

  if (emotion === "playful") {
    rightEye = ellipseShape(137, 127, 0, 0);
    rightEyeLine = chevronLineShape(137, 127, -1, .82);
  } else if (["excited", "laughing"].includes(emotion)) {
    leftEye = ellipseShape(103, 127, 0, 0);
    rightEye = ellipseShape(137, 127, 0, 0);
    leftEyeLine = chevronLineShape(103, 127, 1);
    rightEyeLine = chevronLineShape(137, 127, -1);
  } else if (emotion === "love") {
    leftEye = heartShape(103, 126.5, 5.25);
    rightEye = heartShape(137, 126.5, 5.25);
  } else if (emotion === "affectionate") {
    leftEye = crescentShape(103, 124, 14, 4.2, 0);
    rightEye = crescentShape(137, 124, 14, 4.2, 0);
  } else if (emotion === "wink") {
    rightEye = ellipseShape(137, 127, 0, 0);
    rightEyeLine = chevronLineShape(137, 127, -1, .76);
  } else if (["sleepy", "proud", "relaxed"].includes(emotion)) {
    leftEye = crescentShape(103, 124, 14, 4.2, 0);
    rightEye = crescentShape(137, 124, 14, 4.2, 0);
  } else if (emotion === "hunting") {
    leftEye = ellipseShape(106, 127, 3.1, 5.15);
    rightEye = ellipseShape(140, 127, 3.1, 5.15);
  } else if (["tired", "annoyed"].includes(emotion)) {
    leftEye = crescentShape(103, 125, 14, 4.8, .5);
    rightEye = crescentShape(137, 125, 14, 4.8, -.5);
  } else if (["sad", "disappointed", "crying"].includes(emotion)) {
    leftEye = crescentShape(103, 124, 14, 7.5, 2.3);
    rightEye = crescentShape(137, 124, 14, 7.5, -2.3);
  }

  if (emotion === "angry") {
    leftEye = ellipseShape(103, 131, 4, 4.8);
    rightEye = ellipseShape(137, 131, 4, 4.8);
    leftBrow = lineShape(94, 122, 98, 123, 103, 126, 107, 127);
    rightBrow = lineShape(133, 127, 137, 126, 142, 123, 146, 122);
    mouthLine = FROWN_MOUTH;
  } else if (["scared", "crying"].includes(emotion)) {
    leftBrow = lineShape(96, 123, 100, 124, 105, 121, 109, 118);
    rightBrow = lineShape(131, 118, 135, 121, 140, 124, 144, 123);
  } else if (["confused", "anxious"].includes(emotion)) {
    leftBrow = lineShape(96, 122, 100, 121, 103, 120, 106, 119);
    rightBrow = lineShape(134, 120, 138, 120, 141, 122, 144, 123);
  }

  if (["happy", "playful", "excited", "love", "laughing"].includes(emotion)) {
    mouthOuter = HAPPY_MOUTH_OUTER;
    mouthInner = HAPPY_MOUTH_INNER;
  } else if (emotion === "hunting") {
    mouthLine = HUNT_MOUTH;
  } else if (emotion === "sleepy") {
    mouthLine = MOUTH_LINE_HIDDEN;
    mouthOuter = ellipseShape(120, 144, 4, 5);
    mouthInner = ellipseShape(120, 146, 2.2, 2.6);
  } else if (emotion === "startled") {
    mouthLine = MOUTH_LINE_HIDDEN;
    mouthOuter = ellipseShape(120, 144, 5.1, 6.2);
    mouthInner = ellipseShape(120, 145.5, 2.8, 3.5);
  } else if (emotion === "scared") {
    mouthLine = MOUTH_LINE_HIDDEN;
    mouthOuter = ellipseShape(120, 147, 10, 5.5);
    mouthInner = ellipseShape(120, 148.5, 7, 3.4);
  } else if (emotion === "tired") {
    mouthLine = MOUTH_LINE_HIDDEN;
    mouthOuter = ellipseShape(120, 145, 8, 3.5);
    mouthInner = ellipseShape(120, 146, 4.5, 1.8);
  } else if (emotion === "crying") {
    mouthLine = MOUTH_LINE_HIDDEN;
    mouthOuter = ellipseShape(120, 145.5, 5.5, 3.5);
    mouthInner = ellipseShape(120, 146.4, 3.3, 1.8);
  } else if (["sad", "confused", "disappointed", "angry", "anxious", "annoyed", "thinking"].includes(emotion)) {
    mouthLine = FROWN_MOUTH;
  }

  return { leftEye, rightEye, leftEyeLine, rightEyeLine, leftBrow, rightBrow, mouthLine, mouthOuter, mouthInner };
}

type CatPalette = {
  base: string;
  shade: string;
  soft: string;
  hand: string;
  ear: string;
  face: string;
  accent: string;
  patchDark: string;
  patchOrange: string;
};

type GreusCatProps = {
  emotion?: Emotion;
  coat?: CoatPreset;
  customColor?: string;
  bodyRatio?: number;
  isSpeaking?: boolean;
  speechLevel?: number;
  size?: number;
  className?: string;
  label?: string;
  easing?: EasingPreset;
  durationMs?: number;
  idleAnchor?: IdleAnchor;
  idleAction?: IdleAction;
  enableIdleActions?: boolean;
  idleActionDelayMs?: number;
  forceBlink?: boolean;
  onEmotionChange?: (emotion: Emotion) => void;
  onEmotionChangeComplete?: (emotion: Emotion) => void;
  onIdleActionChange?: (action: IdleAction) => void;
};

export const CAT_PALETTES: Record<Exclude<CoatPreset, "custom">, CatPalette> = {
  greeny: { base: "#a8ff2f", shade: "#93e91f", soft: "#ceff78", hand: "#d8ff86", ear: "#ff5e70", face: "#17181b", accent: "#ff8f79", patchDark: "#252620", patchOrange: "#dc8b3e" },
  cheese: { base: "#f4c66a", shade: "#d89732", soft: "#ffe2a5", hand: "#ffe2a5", ear: "#e98e91", face: "#2a2118", accent: "#493421", patchDark: "#5b3a20", patchOrange: "#d98d37" },
  calico: { base: "#fbf4e7", shade: "#d8ccba", soft: "#ffffff", hand: "#d8ccba", ear: "#e89a9e", face: "#29231f", accent: "#6b5547", patchDark: "#2c2925", patchOrange: "#d9893f" },
  black: { base: "#292a25", shade: "#10110e", soft: "#3d3f37", hand: "#3d3f37", ear: "#c98993", face: "#f4d467", accent: "#9b998c", patchDark: "#11120f", patchOrange: "#b18455" },
};

const EASING: Record<EasingPreset, string> = {
  "ease-in-out": "cubic-bezier(.45, 0, .2, 1)",
  snappy: "cubic-bezier(.2, .8, .2, 1)",
  bouncy: "cubic-bezier(.2, 1.22, .35, 1)",
  dreamy: "cubic-bezier(.37, 0, .63, 1)",
};

const EASING_BEZIER: Record<EasingPreset, readonly [number, number, number, number]> = {
  "ease-in-out": [.45, 0, .2, 1],
  snappy: [.2, .8, .2, 1],
  bouncy: [.2, 1.22, .35, 1],
  dreamy: [.37, 0, .63, 1],
};

function cubicBezierEase([x1, y1, x2, y2]: readonly [number, number, number, number], x: number) {
  const sample = (a1: number, a2: number, t: number) => {
    const inverse = 1 - t;
    return 3 * inverse * inverse * t * a1 + 3 * inverse * t * t * a2 + t * t * t;
  };
  let lower = 0;
  let upper = 1;
  let t = x;
  for (let index = 0; index < 12; index += 1) {
    const estimate = sample(x1, x2, t);
    if (Math.abs(estimate - x) < .0001) break;
    if (estimate < x) lower = t;
    else upper = t;
    t = (lower + upper) / 2;
  }
  return sample(y1, y2, t);
}

type EyeFamily = "round" | "line" | "heart" | "crescent" | "focused";

function eyeFamily(emotion: Emotion): EyeFamily {
  if (emotion === "love") return "heart";
  if (["playful", "excited", "laughing", "wink"].includes(emotion)) return "line";
  if (["sleepy", "proud", "relaxed", "affectionate", "tired", "annoyed", "sad", "disappointed", "crying"].includes(emotion)) return "crescent";
  if (emotion === "hunting") return "focused";
  return "round";
}

const ANCHOR: Record<IdleAnchor, string> = {
  "bottom-center": "120px 211px",
  center: "120px 125px",
  "top-center": "120px 42px",
};

const BODY = "M120 62 C82 62 57 80 52 119 C47 158 59 190 84 203 C95 209 108 210 120 210 C132 210 145 209 156 203 C181 190 193 158 188 119 C183 80 158 62 120 62 Z";
const clampChannel = (value: number) => Math.max(0, Math.min(255, value));

function adjustHex(hex: string, amount: number) {
  const clean = hex.replace("#", "");
  const normalized = clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean;
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return hex;
  const value = Number.parseInt(normalized, 16);
  const channels = [
    clampChannel((value >> 16) + amount),
    clampChannel(((value >> 8) & 255) + amount),
    clampChannel((value & 255) + amount),
  ];
  return `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function readableFace(hex: string) {
  const clean = hex.replace("#", "");
  const normalized = clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean;
  const value = Number.parseInt(normalized, 16);
  const luminance = .299 * (value >> 16) + .587 * ((value >> 8) & 255) + .114 * (value & 255);
  return luminance < 95 ? "#f4d467" : "#17181b";
}

function customPalette(color: string): CatPalette {
  return {
    base: color,
    shade: adjustHex(color, -34),
    soft: adjustHex(color, 54),
    hand: adjustHex(color, 54),
    ear: "#e89199",
    face: readableFace(color),
    accent: adjustHex(color, -52),
    patchDark: adjustHex(color, -74),
    patchOrange: "#d9893f",
  };
}

export const GreusCat = forwardRef<GreusCatHandle, GreusCatProps>(
  function GreusCat(
    {
      emotion = "idle",
      coat = "greeny",
      customColor = "#8fd6ff",
      bodyRatio = .86,
      isSpeaking = false,
      speechLevel = .72,
      size = 360,
      className = "",
      label,
      easing = "ease-in-out",
      durationMs = 620,
      idleAnchor = "bottom-center",
      idleAction,
      enableIdleActions = true,
      idleActionDelayMs = DEFAULT_IDLE_ACTION_DELAY_MS,
      forceBlink,
      onEmotionChange,
      onEmotionChangeComplete,
      onIdleActionChange,
    },
    ref,
  ) {
    const [visualEmotion, setVisualEmotion] = useState<Emotion>(emotion);
    const [blinking, setBlinking] = useState(false);
    const [tailSlap, setTailSlap] = useState(false);
    const [earTwitch, setEarTwitch] = useState<"none" | "left" | "right" | "both">("none");
    const [petting, setPetting] = useState(false);
    const [faceBridging, setFaceBridging] = useState(false);
    const [autoIdleAction, setAutoIdleAction] = useState<IdleAction>("none");
    const [nextBlinkDelayMs, setNextBlinkDelayMs] = useState(0);
    const [lastBlinkDurationMs, setLastBlinkDurationMs] = useState(0);
    const [nextEarDelayMs, setNextEarDelayMs] = useState(0);
    const currentState = useRef<Emotion>(emotion);
    const currentTarget = useRef<Emotion>(emotion);
    const transitionToken = useRef(0);
    const transitionCompleteTimer = useRef(0);
    const bridgeReleaseTimer = useRef(0);
    const autoIdleActionRef = useRef<IdleAction>("none");
    const idleActionBagRef = useRef<(typeof IDLE_ACTIONS)[number][]>([]);
    const initialFace = useRef(facePoseFor(emotion));
    const liveFace = useRef<FacePose>(facePoseFor(emotion));
    const faceFrame = useRef(0);
    const idleAmplitudeFrame = useRef(0);
    const idleAmplitudeReturnTimer = useRef(0);
    const idleAmplitude = useRef(1);
    const hasMounted = useRef(false);
    const svgRef = useRef<SVGSVGElement>(null);
    const leftEyePathRef = useRef<SVGPathElement>(null);
    const rightEyePathRef = useRef<SVGPathElement>(null);
    const leftEyeLinePathRef = useRef<SVGPathElement>(null);
    const rightEyeLinePathRef = useRef<SVGPathElement>(null);
    const leftBrowPathRef = useRef<SVGPathElement>(null);
    const rightBrowPathRef = useRef<SVGPathElement>(null);
    const mouthLinePathRef = useRef<SVGPathElement>(null);
    const mouthOuterPathRef = useRef<SVGPathElement>(null);
    const mouthInnerPathRef = useRef<SVGPathElement>(null);
    const instanceId = useId().replace(/:/g, "");
    const clipId = `cat-body-${instanceId}`;
    const mouthClipId = `cat-mouth-clip-${instanceId}`;
    const baseGradientId = `cat-base-gradient-${instanceId}`;
    const handGradientId = `cat-hand-gradient-${instanceId}`;
    const shadeGradientId = `cat-shade-gradient-${instanceId}`;
    const palette = coat === "custom" ? customPalette(customColor) : CAT_PALETTES[coat];
    const ratio = Math.max(.78, Math.min(1.08, bodyRatio));
    const level = Math.max(0, Math.min(1, speechLevel));
    const activeIdleAction = idleAction ?? autoIdleAction;
    const canBlink = BLINKABLE_EMOTIONS.has(visualEmotion) && activeIdleAction === "none" && !petting;
    const renderedBlink = canBlink && (forceBlink ?? blinking);
    const usesOmegaMask = isSpeaking || ["happy", "playful", "excited", "love", "laughing"].includes(visualEmotion);
    const handFill = coat === "calico" ? "var(--cat-hand)" : `url(#${handGradientId})`;

    const setAutomaticIdleAction = (next: IdleAction) => {
      autoIdleActionRef.current = next;
      setAutoIdleAction(next);
      onIdleActionChange?.(next);
    };

    const transitionTo = (next: Emotion) => {
      if (autoIdleActionRef.current !== "none") setAutomaticIdleAction("none");
      const sourceFamily = eyeFamily(currentTarget.current);
      const targetFamily = eyeFamily(next);
      const shouldBridge = durationMs > 0 && sourceFamily !== targetFamily;
      const token = ++transitionToken.current;
      window.clearTimeout(transitionCompleteTimer.current);
      window.clearTimeout(bridgeReleaseTimer.current);
      setFaceBridging(shouldBridge);
      if (shouldBridge) {
        bridgeReleaseTimer.current = window.setTimeout(() => {
          if (transitionToken.current === token) setFaceBridging(false);
        }, durationMs * .55);
      }
      currentTarget.current = next;
      setVisualEmotion(next);
      onEmotionChange?.(next);
      if (durationMs <= 0 || prefersReducedMotion()) {
        currentState.current = next;
        setFaceBridging(false);
        onEmotionChangeComplete?.(next);
      } else {
        transitionCompleteTimer.current = window.setTimeout(() => {
          if (transitionToken.current !== token) return;
          currentState.current = next;
          setFaceBridging(false);
          onEmotionChangeComplete?.(next);
        }, durationMs);
      }
    };

    useImperativeHandle(ref, () => ({ transitionTo }), [durationMs, onEmotionChange, onEmotionChangeComplete, onIdleActionChange]);

    useEffect(() => () => {
      window.clearTimeout(transitionCompleteTimer.current);
      window.clearTimeout(bridgeReleaseTimer.current);
    }, []);

    useEffect(() => {
      if (emotion !== currentTarget.current) transitionTo(emotion);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [emotion]);

    useEffect(() => {
      const svg = svgRef.current;
      if (!svg) return;

      const applyAmplitude = (value: number) => {
        idleAmplitude.current = value;
        svg.style.setProperty("--cat-breathe-scale", String(1 + .02 * value));
        svg.style.setProperty("--cat-breathe-y", `${-value}px`);
      };

      if (!hasMounted.current || durationMs <= 0 || prefersReducedMotion()) {
        hasMounted.current = true;
        applyAmplitude(1);
        return;
      }

      window.cancelAnimationFrame(idleAmplitudeFrame.current);
      window.clearTimeout(idleAmplitudeReturnTimer.current);

      const tweenAmplitude = (target: number, tweenDuration: number) => {
        const from = idleAmplitude.current;
        const startedAt = performance.now();
        const tick = (now: number) => {
          const progress = Math.min(1, (now - startedAt) / Math.max(1, tweenDuration));
          const eased = .5 - Math.cos(Math.PI * progress) / 2;
          applyAmplitude(from + (target - from) * eased);
          if (progress < 1) idleAmplitudeFrame.current = window.requestAnimationFrame(tick);
        };
        idleAmplitudeFrame.current = window.requestAnimationFrame(tick);
      };

      const blendDuration = Math.max(80, durationMs * .4);
      tweenAmplitude(.1, blendDuration);
      idleAmplitudeReturnTimer.current = window.setTimeout(() => tweenAmplitude(1, blendDuration), durationMs);

      return () => {
        window.cancelAnimationFrame(idleAmplitudeFrame.current);
        window.clearTimeout(idleAmplitudeReturnTimer.current);
      };
      // The persistent idle phase stays alive; only an actual state transition blends its amplitude.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visualEmotion]);

    useEffect(() => {
      const emotionFace = facePoseFor(visualEmotion);
      const speakingFace = facePoseFor("happy");
      const target: FacePose = isSpeaking ? {
        ...emotionFace,
        mouthLine: speakingFace.mouthLine,
        mouthOuter: speakingFace.mouthOuter,
        mouthInner: speakingFace.mouthInner,
      } : emotionFace;
      const start = liveFace.current;
      const startedAt = performance.now();
      window.cancelAnimationFrame(faceFrame.current);

      const applyFace = (pose: FacePose) => {
        leftEyePathRef.current?.setAttribute("d", cubicPath(pose.leftEye));
        rightEyePathRef.current?.setAttribute("d", cubicPath(pose.rightEye));
        leftEyeLinePathRef.current?.setAttribute("d", openPath(pose.leftEyeLine));
        rightEyeLinePathRef.current?.setAttribute("d", openPath(pose.rightEyeLine));
        leftBrowPathRef.current?.setAttribute("d", browPath(pose.leftBrow));
        rightBrowPathRef.current?.setAttribute("d", browPath(pose.rightBrow));
        mouthLinePathRef.current?.setAttribute("d", openPath(pose.mouthLine));
        mouthOuterPathRef.current?.setAttribute("d", cubicPath(pose.mouthOuter));
        mouthInnerPathRef.current?.setAttribute("d", cubicPath(pose.mouthInner));
      };

      if (durationMs <= 0 || prefersReducedMotion()) {
        liveFace.current = target;
        applyFace(target);
        return;
      }

      const animateFace = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / durationMs);
        const eased = Math.max(0, Math.min(1, cubicBezierEase(EASING_BEZIER[easing], progress)));
        const next: FacePose = {
          leftEye: mixShape(start.leftEye, target.leftEye, eased),
          rightEye: mixShape(start.rightEye, target.rightEye, eased),
          leftEyeLine: mixShape(start.leftEyeLine, target.leftEyeLine, eased),
          rightEyeLine: mixShape(start.rightEyeLine, target.rightEyeLine, eased),
          leftBrow: mixShape(start.leftBrow, target.leftBrow, eased),
          rightBrow: mixShape(start.rightBrow, target.rightBrow, eased),
          mouthLine: mixShape(start.mouthLine, target.mouthLine, eased),
          mouthOuter: mixShape(start.mouthOuter, target.mouthOuter, eased),
          mouthInner: mixShape(start.mouthInner, target.mouthInner, eased),
        };
        liveFace.current = next;
        applyFace(next);
        if (progress < 1) faceFrame.current = window.requestAnimationFrame(animateFace);
      };

      faceFrame.current = window.requestAnimationFrame(animateFace);
      return () => window.cancelAnimationFrame(faceFrame.current);
    }, [visualEmotion, durationMs, easing, isSpeaking]);

    useEffect(() => {
      if (
        !BLINKABLE_EMOTIONS.has(visualEmotion)
        || visualEmotion === "sleepy"
        || activeIdleAction === "sleep"
        || activeIdleAction === "yawn"
        || petting
        || prefersReducedMotion()
      ) {
        setBlinking(false);
        setNextBlinkDelayMs(0);
        return;
      }
      let timer = 0;
      let closeTimer = 0;
      let gapTimer = 0;

      const schedule = () => {
        const delay = randomBetween(BLINK_DELAY_RANGE_MS);
        setNextBlinkDelayMs(Math.round(delay));
        timer = window.setTimeout(() => blinkOnce(randomUnit() < .16 ? 2 : 1), delay);
      };

      const blinkOnce = (remaining: number) => {
          const blinkStartedAt = performance.now();
          setBlinking(true);
          closeTimer = window.setTimeout(() => {
            setLastBlinkDurationMs(Math.round(performance.now() - blinkStartedAt));
            setBlinking(false);
            if (remaining > 1) {
              gapTimer = window.setTimeout(() => blinkOnce(remaining - 1), 145);
            } else {
              schedule();
            }
          }, BLINK_HOLD_MS);
      };

      schedule();
      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(closeTimer);
        window.clearTimeout(gapTimer);
      };
    }, [visualEmotion, activeIdleAction, petting]);

    useEffect(() => {
      if (visualEmotion !== "angry") {
        setTailSlap(false);
        return;
      }
      let strikeTimer = 0;
      let resetTimer = 0;
      const scheduleStrike = () => {
        strikeTimer = window.setTimeout(() => {
          setTailSlap(true);
          resetTimer = window.setTimeout(() => {
            setTailSlap(false);
            scheduleStrike();
          }, 1120);
        }, randomBetween([2800, 6000]));
      };
      scheduleStrike();
      return () => {
        window.clearTimeout(strikeTimer);
        window.clearTimeout(resetTimer);
      };
    }, [visualEmotion]);

    useEffect(() => {
      if (
        !["idle", "listening"].includes(visualEmotion)
        || activeIdleAction !== "none"
        || petting
        || prefersReducedMotion()
      ) {
        setEarTwitch("none");
        setNextEarDelayMs(0);
        return;
      }
      let twitchTimer = 0;
      let resetTimer = 0;
      const scheduleTwitch = () => {
        const range = visualEmotion === "listening" ? LISTENING_EAR_DELAY_RANGE_MS : IDLE_EAR_DELAY_RANGE_MS;
        const delay = randomBetween(range);
        setNextEarDelayMs(Math.round(delay));
        twitchTimer = window.setTimeout(() => {
          const options = ["left", "right", "both"] as const;
          setEarTwitch(options[Math.floor(randomUnit() * options.length)]);
          resetTimer = window.setTimeout(() => {
            setEarTwitch("none");
            scheduleTwitch();
          }, EAR_TWITCH_DURATION_MS);
        }, delay);
      };
      scheduleTwitch();
      return () => {
        window.clearTimeout(twitchTimer);
        window.clearTimeout(resetTimer);
      };
    }, [visualEmotion, activeIdleAction, petting]);

    useEffect(() => {
      const shouldRun = enableIdleActions
        && idleAction === undefined
        && visualEmotion === "idle"
        && !isSpeaking
        && !petting
        && !prefersReducedMotion();

      if (!shouldRun) {
        if (autoIdleActionRef.current !== "none") setAutomaticIdleAction("none");
        return;
      }

      let scheduleTimer = 0;
      let actionTimer = 0;
      let disposed = false;

      const clearTimers = () => {
        window.clearTimeout(scheduleTimer);
        window.clearTimeout(actionTimer);
      };

      const scheduleAction = (delay: number) => {
        window.clearTimeout(scheduleTimer);
        scheduleTimer = window.setTimeout(startAction, Math.max(500, delay));
      };

      const startAction = () => {
        if (disposed) return;
        if (idleActionBagRef.current.length === 0) idleActionBagRef.current = shuffledIdleActions();
        const next = idleActionBagRef.current.shift();
        if (!next) return;
        setAutomaticIdleAction(next);
        actionTimer = window.setTimeout(() => {
          setAutomaticIdleAction("none");
          scheduleAction(randomBetween([7000, 14000]));
        }, IDLE_ACTION_DURATION_MS[next]);
      };

      const handleActivity = () => {
        window.clearTimeout(scheduleTimer);
        if (autoIdleActionRef.current === "none") scheduleAction(idleActionDelayMs);
      };

      const passive = { passive: true } as const;
      window.addEventListener("pointermove", handleActivity, passive);
      window.addEventListener("pointerdown", handleActivity, passive);
      window.addEventListener("keydown", handleActivity);
      window.addEventListener("wheel", handleActivity, passive);
      window.addEventListener("touchstart", handleActivity, passive);
      scheduleAction(idleActionDelayMs);

      return () => {
        disposed = true;
        clearTimers();
        window.removeEventListener("pointermove", handleActivity);
        window.removeEventListener("pointerdown", handleActivity);
        window.removeEventListener("keydown", handleActivity);
        window.removeEventListener("wheel", handleActivity);
        window.removeEventListener("touchstart", handleActivity);
      };
      // The callback is deliberately sampled with the scheduler lifecycle.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enableIdleActions, idleAction, visualEmotion, isSpeaking, petting, idleActionDelayMs]);

    const beginPetting = () => {
      if (autoIdleActionRef.current !== "none") setAutomaticIdleAction("none");
      setPetting(true);
    };

    const endPetting = () => setPetting(false);

    const style = {
      "--cat-duration": `${durationMs}ms`,
      "--cat-ease": EASING[easing],
      "--cat-anchor": ANCHOR[idleAnchor],
      "--cat-breathe-scale": 1.02,
      "--cat-breathe-y": "-1px",
      "--cat-body-ratio": ratio,
      "--cat-tail-y": `${(1 - ratio) * 42}px`,
      "--cat-mouth-mid": .5 + level * .45,
      "--cat-mouth-open": .64 + level * .62,
      "--cat-mouth-mid-y": `${-16 + level * 10}px`,
      "--cat-mouth-open-y": `${-16 + level * 16}px`,
      "--cat-base": palette.base,
      "--cat-shade": palette.shade,
      "--cat-soft": palette.soft,
      "--cat-hand": palette.hand,
      "--cat-ear": palette.ear,
      "--cat-face": palette.face,
      "--cat-accent": palette.accent,
      "--cat-patch-dark": palette.patchDark,
      "--cat-patch-orange": palette.patchOrange,
    } as CSSProperties;

    return (
      <svg
        ref={svgRef}
        className={`greus-cat ${className}`}
        style={style}
        viewBox="0 0 240 240"
        width={size}
        height={size}
        role="img"
        aria-label={label ?? `Greus cat — ${coat} — ${visualEmotion}`}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        data-emotion={visualEmotion}
        data-coat={coat}
        data-speaking={isSpeaking ? "true" : "false"}
        data-blinking={renderedBlink ? "true" : "false"}
        data-face-bridge={faceBridging ? "true" : "false"}
        data-blink-hold-ms={BLINK_HOLD_MS}
        data-last-blink-duration-ms={lastBlinkDurationMs || undefined}
        data-next-blink-ms={nextBlinkDelayMs || undefined}
        data-tail-slap={tailSlap ? "true" : "false"}
        data-ear-twitch={earTwitch}
        data-next-ear-ms={nextEarDelayMs || undefined}
        data-petting={petting ? "true" : "false"}
        data-idle-action={activeIdleAction}
        data-body-ratio={ratio.toFixed(2)}
        data-speech-level={level.toFixed(2)}
      >
        <defs>
          <clipPath id={clipId}><path d={BODY} /></clipPath>
                  <clipPath id={mouthClipId}>
                    {/* Keep the opening inside the ω silhouette; the lip stroke is rendered on top. */}
                    <path d="M109 139.35 L111.5 139.35 C114 140.7 117 141.15 120 139.35 C123 141.15 126 140.7 128.5 139.35 L131 139.35 L131 160 L109 160 Z" />
                  </clipPath>
          <linearGradient id={baseGradientId} x1="120" y1="46" x2="120" y2="211" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--cat-base)" />
            <stop offset=".58" stopColor="var(--cat-base)" />
            <stop offset="1" stopColor="var(--cat-soft)" />
          </linearGradient>
          <radialGradient id={handGradientId} cx="38%" cy="30%" r="75%">
            <stop offset="0" stopColor="var(--cat-soft)" />
            <stop offset="1" stopColor="var(--cat-hand)" />
          </radialGradient>
          <linearGradient id={shadeGradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--cat-base)" />
            <stop offset="1" stopColor="var(--cat-shade)" />
          </linearGradient>
        </defs>
        <ellipse className="ground-shadow" cx="120" cy="222" rx="48" ry="6" fill="#000" opacity=".16" />

        <g id="rig-root" data-rig-part="root" className="rig-root">
          <g id="rig-tail" data-rig-part="tail" className="rig-part rig-tail">
            <path className="tail-base" d="M171 172 C186 179 202 175 211 162" fill="none" stroke={`url(#${shadeGradientId})`} strokeWidth="14" strokeLinecap="round" />
          </g>

          <g id="rig-leg-left" data-rig-part="leg-left" className="rig-part rig-leg rig-leg-left">
            <rect x="86" y="187" width="22" height="31" rx="11" fill={`url(#${shadeGradientId})`} />
          </g>
          <g id="rig-leg-right" data-rig-part="leg-right" className="rig-part rig-leg rig-leg-right">
            <rect x="132" y="187" width="22" height="31" rx="11" fill={`url(#${shadeGradientId})`} />
          </g>

          <g id="rig-body-ratio" data-rig-part="body-ratio" className="rig-part rig-body-ratio">
            <g id="rig-body-pose" data-rig-part="body-pose" className="rig-part rig-body-pose">
              <g id="rig-ear-left" data-rig-part="ear-left" className="rig-part rig-ear rig-ear-left">
                <path d="M69 92 C68 76 70 52 79 40 C82 36 87 38 91 44 L111 71 C96 67 82 75 69 92 Z" fill={`url(#${baseGradientId})`} />
                <g className="ear-inner ear-inner-left"><path d="M76 65 C78 57 81 49 85 45 C89 49 93 55 96 62 C89 60 82 61 76 65 Z" fill="var(--cat-ear)" /></g>
              </g>
              <g id="rig-ear-right" data-rig-part="ear-right" className="rig-part rig-ear rig-ear-right">
                <path d="M129 71 L149 44 C153 38 158 36 161 40 C170 52 172 76 171 92 C158 75 144 67 129 71 Z" fill={`url(#${baseGradientId})`} />
                <g className="ear-inner ear-inner-right"><path d="M144 62 C147 55 151 49 155 45 C159 49 162 57 164 65 C158 61 151 60 144 62 Z" fill="var(--cat-ear)" /></g>
              </g>

              <g id="rig-body" data-rig-part="body" className="rig-part rig-body">
                <path d={BODY} fill={`url(#${baseGradientId})`} />
              </g>

              <g id="rig-coat-pattern" data-rig-part="coat-pattern" clipPath={`url(#${clipId})`} className="rig-part rig-coat-pattern">
                <g className="pattern pattern-cheese" fill="none" stroke="var(--cat-shade)" strokeWidth="4" strokeLinecap="round" opacity=".46">
                  <path d="M104 64 Q109 73 107 82 M120 61 Q120 72 120 81 M136 64 Q131 73 133 82" />
                  <path d="M58 108 Q70 112 81 121 M56 128 Q69 130 79 138 M58 148 Q69 150 77 157" />
                  <path d="M182 108 Q170 112 159 121 M184 128 Q171 130 161 138 M182 148 Q171 150 163 157" />
                </g>
                <g className="pattern pattern-calico">
                  <path d="M53 91 C66 64 91 59 109 69 C114 83 106 98 91 104 C74 110 59 104 53 91 Z" fill="var(--cat-patch-dark)" />
                  <path d="M146 63 C166 65 181 79 185 100 C174 111 159 108 151 96 C143 85 141 73 146 63 Z" fill="var(--cat-patch-orange)" />
                  <path d="M142 156 C158 143 180 149 186 166 C183 188 168 203 145 208 C133 196 132 171 142 156 Z" fill="var(--cat-patch-dark)" />
                  <path d="M57 159 C69 148 85 151 94 163 C98 180 89 196 72 201 C58 191 53 176 57 159 Z" fill="var(--cat-patch-orange)" />
                </g>
              </g>

              <g id="rig-hand-left" data-rig-part="hand-left" className="rig-part rig-hand rig-hand-left">
                <circle cx="56" cy="143" r="12.5" fill={handFill} />
              </g>
              <g id="rig-hand-right" data-rig-part="hand-right" className="rig-part rig-hand rig-hand-right">
                <circle cx="184" cy="143" r="12.5" fill={handFill} />
              </g>

              <g id="rig-face" data-rig-part="face" className="rig-part rig-face">
                <g className="face-art" transform="translate(0 -18)">
                <g className="expression expression-open">
                  <g id="rig-eye-left" data-rig-part="eye-left" className="eye eye-left"><ellipse cx="103" cy="127" rx="4.6" ry="5.2" fill="var(--cat-face)" /></g>
                  <g id="rig-eye-right" data-rig-part="eye-right" className="eye eye-right"><ellipse cx="137" cy="127" rx="4.6" ry="5.2" fill="var(--cat-face)" /></g>
                </g>
                <g className="expression expression-excited">
                  <path d="M95 123 L103 128 L96 133 M145 123 L137 128 L144 133" fill="none" stroke="var(--cat-face)" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <g className="expression expression-laughing">
                  <path d="M95 129 Q103 121 111 129 M129 129 Q137 121 145 129" fill="none" stroke="var(--cat-face)" strokeWidth="3" strokeLinecap="round" />
                </g>
                <g className="expression expression-proud">
                  <path d="M96 125 Q103 132 110 125 M130 125 Q137 132 144 125" fill="none" stroke="var(--cat-face)" strokeWidth="2.8" strokeLinecap="round" />
                </g>
                <g className="expression expression-confused">
                  <path d="M96 122 L106 119 M134 120 L144 123" fill="none" stroke="var(--cat-face)" strokeWidth="2.5" strokeLinecap="round" />
                  <ellipse cx="103" cy="130" rx="4.3" ry="4.8" fill="var(--cat-face)" />
                  <ellipse cx="137" cy="130" rx="4.3" ry="4.8" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-sad">
                  <path d="M96 124 L110 124 Q103 133 96 124 Z M130 124 L144 124 Q137 133 130 124 Z" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-disappointed">
                  <path d="M96 125 C100 127 105 127 110 123 C110 129 106 133 102 132 C98 132 96 129 96 125 Z M130 123 C135 127 140 127 144 125 C144 129 142 132 138 132 C134 133 130 129 130 123 Z" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-tired">
                  <path d="M95 125 Q102 128 109 125 L108 129 Q102 132 96 129 Z M131 125 Q138 128 145 125 L144 129 Q138 132 132 129 Z" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-sleepy">
                  <path d="M96 125 Q103 132 110 125 M130 125 Q137 132 144 125" fill="none" stroke="var(--cat-face)" strokeWidth="2.8" strokeLinecap="round" />
                </g>
                <g className="expression expression-angry">
                  <path d="M94 122 L107 127 M133 127 L146 122" fill="none" stroke="var(--cat-face)" strokeWidth="3" strokeLinecap="round" />
                  <ellipse cx="103" cy="131" rx="4" ry="4.8" fill="var(--cat-face)" />
                  <ellipse cx="137" cy="131" rx="4" ry="4.8" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-crying">
                  <path d="M96 122 Q103 118 110 123 M130 123 Q137 118 144 122" fill="none" stroke="var(--cat-face)" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="103" cy="130" r="4.2" fill="var(--cat-face)" />
                  <circle cx="137" cy="130" r="4.2" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-scared">
                  <path d="M96 123 Q102 124 109 118 M131 118 Q138 124 144 123" fill="none" stroke="var(--cat-face)" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="103" cy="130" r="4.1" fill="var(--cat-face)" />
                  <circle cx="137" cy="130" r="4.1" fill="var(--cat-face)" />
                </g>
                <g className="expression expression-love" fill="#ff3f73">
                  <path d="M103 134 C93 127 95 119 103 123 C111 119 113 127 103 134 Z" />
                  <path d="M137 134 C127 127 129 119 137 123 C145 119 147 127 137 134 Z" />
                </g>
                <g className="expression expression-wink">
                  <ellipse cx="103" cy="127" rx="4.6" ry="5.2" fill="var(--cat-face)" />
                  <path d="M135 123 L129.5 128 L135 133" fill="none" stroke="var(--cat-face)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </g>

                <g id="rig-whiskers-left" data-rig-part="whiskers-left" className="rig-part rig-whiskers rig-whiskers-left" fill="none" stroke="var(--cat-accent)" strokeWidth="2.2" strokeLinecap="round" opacity=".72">
                  <path d="M94 137 L81 134 M94 142 L80 144" />
                </g>
                <g id="rig-whiskers-right" data-rig-part="whiskers-right" className="rig-part rig-whiskers rig-whiskers-right" fill="none" stroke="var(--cat-accent)" strokeWidth="2.2" strokeLinecap="round" opacity=".72">
                  <path d="M146 137 L159 134 M146 142 L160 144" />
                </g>

                <g id="rig-mouth" data-rig-part="mouth" className="rig-part rig-mouth">
                  <path className="mouth mouth-idle" d="M113 138 Q116.5 145 120 139 Q123.5 145 127 138" fill="none" stroke="var(--cat-face)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  <g className="mouth mouth-happy"><path className="mouth-cat-line" d="M112 139 Q116 145 120 139 Q124 145 128 139" fill="none" stroke="var(--cat-face)" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" /><g className="mouth-opening"><path d="M116 142 C117 144 123 144 124 142 C124 149 123 153 120 153 C117 153 116 149 116 142 Z" fill="var(--cat-face)" /><path d="M117.5 148 C117.5 145 122.5 145 122.5 148 C122.5 151 121.5 152.5 120 152.5 C118.5 152.5 117.5 151 117.5 148 Z" fill="var(--cat-ear)" /></g></g>
                  <g className="mouth mouth-sleepy"><ellipse cx="120" cy="144" rx="4" ry="5" fill="var(--cat-face)" /><ellipse cx="120" cy="146" rx="2.2" ry="2.6" fill="var(--cat-ear)" /></g>
                  <g className="mouth mouth-surprised"><ellipse cx="120" cy="144" rx="5.1" ry="6.2" fill="var(--cat-face)" /><ellipse cx="120" cy="145" rx="2.8" ry="3.5" fill="var(--cat-ear)" /></g>
                  <path className="mouth mouth-annoyed" d="M114 146 Q120 137 126 146" fill="none" stroke="var(--cat-face)" strokeWidth="2.7" strokeLinecap="round" />
                  <path className="mouth mouth-sad" d="M113 147 Q120 137 127 147" fill="none" stroke="var(--cat-face)" strokeWidth="2.8" strokeLinecap="round" />
                  <g className="mouth mouth-tired"><path d="M112 145 Q120 137 128 145 Q120 151 112 145 Z" fill="var(--cat-face)" /></g>
                  <g className="mouth mouth-laugh"><path d="M112 139 Q116 145 120 139 Q124 145 128 139" fill="none" stroke="var(--cat-face)" strokeWidth="2.7" strokeLinecap="round" /><g className="mouth-opening"><path d="M116 142 C117 144 123 144 124 142 C124 149 123 153 120 153 C117 153 116 149 116 142 Z" fill="var(--cat-face)" /><path d="M117.5 148 C117.5 145 122.5 145 122.5 148 C122.5 151 121.5 152.5 120 152.5 C118.5 152.5 117.5 151 117.5 148 Z" fill="var(--cat-ear)" /></g></g>
                  <path className="mouth mouth-cry" d="M113 147 Q120 138 127 147" fill="none" stroke="var(--cat-face)" strokeWidth="2.8" strokeLinecap="round" />
                  <g className="mouth mouth-hiss">
                    <path d="M111 139 Q120 157 129 139 Q120 144 111 139 Z" fill="var(--cat-face)" />
                    <path d="M114 142 L117 147 L119 142 M121 142 L123 147 L126 142" fill="var(--cat-soft)" />
                    <path d="M116 151 Q120 154 124 151" fill="var(--cat-ear)" />
                  </g>
                  <g className="mouth mouth-scared">
                    <path d="M109 144 C112 138 116 140 120 143 C124 139 129 141 131 146 C130 152 126 154 120 151 C115 154 111 152 109 147 Z" fill="var(--cat-face)" />
                    <path d="M112 147 C116 144 119 147 121 148 C124 145 128 147 129 149 C127 153 124 153 120 151 C116 154 113 152 112 147 Z" fill="var(--cat-ear)" />
                  </g>
                </g>

                <g className="morph-face">
                  <g className="morph-eye morph-eye-left eye eye-left">
                    <path ref={leftEyePathRef} d={cubicPath(initialFace.current.leftEye)} />
                  </g>
                  <g className="morph-eye morph-eye-right eye eye-right">
                    <path ref={rightEyePathRef} d={cubicPath(initialFace.current.rightEye)} />
                  </g>
                  <path ref={leftEyeLinePathRef} className="morph-eye-line morph-eye-line-left" d={openPath(initialFace.current.leftEyeLine)} fill="none" stroke="var(--cat-face)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                  <path ref={rightEyeLinePathRef} className="morph-eye-line morph-eye-line-right" d={openPath(initialFace.current.rightEyeLine)} fill="none" stroke="var(--cat-face)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                  <g
                    className="blink-eyelids"
                    data-testid="blink-eyelids"
                    fill="none"
                    stroke="var(--cat-face)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  >
                    <path className="blink-eyelid blink-eyelid-left" d="M96 127.2 C99.2 130.4 106.8 130.4 110 127.2" />
                    <path className="blink-eyelid blink-eyelid-right" d="M130 127.2 C133.2 130.4 140.8 130.4 144 127.2" />
                  </g>
                  <path ref={leftBrowPathRef} className="morph-brow morph-brow-left" d={browPath(initialFace.current.leftBrow)} fill="none" stroke="var(--cat-face)" strokeWidth="2.8" strokeLinecap="round" />
                  <path ref={rightBrowPathRef} className="morph-brow morph-brow-right" d={browPath(initialFace.current.rightBrow)} fill="none" stroke="var(--cat-face)" strokeWidth="2.8" strokeLinecap="round" />
                  <g className="morph-mouth-clip" clipPath={usesOmegaMask ? `url(#${mouthClipId})` : undefined}>
                    <g className="morph-mouth-opening">
                      <path ref={mouthOuterPathRef} className="morph-mouth-outer" d={cubicPath(initialFace.current.mouthOuter)} fill="var(--cat-face)" />
                      <path ref={mouthInnerPathRef} className="morph-mouth-inner" d={cubicPath(initialFace.current.mouthInner)} fill="var(--cat-ear)" />
                    </g>
                  </g>
                  <path ref={mouthLinePathRef} className="morph-mouth-line" d={openPath(initialFace.current.mouthLine)} fill="none" stroke="var(--cat-face)" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </g>

                <g className="interaction-face interaction-face-petting" fill="none" stroke="var(--cat-face)" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M96 126 Q103 132 110 126 M130 126 Q137 132 144 126" strokeWidth="2.9" />
                  <path d="M112 139 Q116 145 120 139 Q124 145 128 139" strokeWidth="2.7" />
                </g>
                <g className="interaction-face interaction-face-sleep" fill="none" stroke="var(--cat-face)" strokeLinecap="round">
                  <path d="M96 126 Q103 132 110 126 M130 126 Q137 132 144 126" strokeWidth="2.8" />
                  <ellipse cx="120" cy="144" rx="3.7" ry="4.8" fill="var(--cat-face)" stroke="none" />
                  <ellipse cx="120" cy="146" rx="1.9" ry="2.4" fill="var(--cat-ear)" stroke="none" />
                </g>
                <g className="interaction-face interaction-face-yawn" fill="none" stroke="var(--cat-face)" strokeLinecap="round">
                  <path d="M96 126 Q103 132 110 126 M130 126 Q137 132 144 126" strokeWidth="2.8" />
                  <ellipse cx="120" cy="145" rx="7.2" ry="8.5" fill="var(--cat-face)" stroke="none" />
                  <ellipse cx="120" cy="149" rx="4.3" ry="2.7" fill="var(--cat-ear)" stroke="none" />
                </g>
                </g>
              </g>

              <g id="rig-effects" data-rig-part="effects" className="rig-part rig-effects">
                <g className="effect effect-excited" fill="#ffad00"><path d="M179 56 L184 38 L190 41 L184 59 Z M189 62 L202 48 L207 53 L192 66 Z M192 70 L209 68 L209 75 L192 75 Z" /></g>
                <g className="effect effect-proud" fill="none" stroke="#ffac00" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M189 58 C191 69 195 74 206 77 C195 80 191 85 189 96 C187 85 183 80 172 77 C183 74 187 69 189 58 Z" /></g>
                <g className="effect effect-proud-hands"><circle cx="87" cy="159" r="12.5" fill={handFill} /><circle cx="153" cy="159" r="12.5" fill={handFill} /></g>
                <g className="effect effect-thinking" fill="#fff" stroke="#8290aa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M177 78 C173 73 176 67 181 66 C183 59 191 57 196 61 C202 59 207 63 207 69 C213 72 211 80 205 82 C202 88 194 89 190 85 C184 89 177 85 177 78 Z" /><circle cx="171" cy="96" r="3.5" /><circle cx="162" cy="106" r="2.1" /></g>
                <g className="effect effect-thinking-hand"><circle cx="137" cy="158" r="11.5" fill={handFill} /></g>
                <g className="effect effect-startled" fill="#ee252a"><path d="M190 43 C192 40 198 42 197 46 L193 67 C192 71 187 70 187 66 Z" /><circle cx="189" cy="78" r="4.6" /></g>
                <g className="effect effect-confused" fill="#258ed8"><path d="M178 55 C178 45 187 39 197 42 C207 45 211 54 207 62 C204 68 197 70 196 77 L188 77 C188 67 195 64 198 59 C201 54 198 50 194 49 C189 48 186 52 186 56 Z" /><circle cx="192" cy="88" r="4" /></g>
                <g className="effect effect-disappointed" fill="#4b78c6"><rect x="183" y="48" width="3.5" height="25" rx="1.75" /><rect x="193" y="43" width="3.5" height="31" rx="1.75" /><rect x="203" y="50" width="3.5" height="22" rx="1.75" /></g>
                <g className="effect effect-tired" fill="none" stroke="#7891bd" strokeWidth="2.5" strokeLinecap="round"><path d="M192 64 L192 76 M201 59 L201 76 M210 65 L210 76" /></g>
                <g className="effect effect-sleepy" fill="#258ed8"><text x="169" y="91" fontSize="21" fontWeight="800">z</text><text x="183" y="76" fontSize="17" fontWeight="800">z</text><text x="195" y="64" fontSize="13" fontWeight="800">z</text></g>
                <g className="effect effect-angry" fill="none" stroke="#ee2c32" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M188 42 L188 47 Q188 51 184 51 L180 51" />
                  <path d="M195 42 L195 47 Q195 51 199 51 L203 51" />
                  <path d="M188 68 L188 63 Q188 59 184 59 L180 59" />
                  <path d="M195 68 L195 63 Q195 59 199 59 L203 59" />
                </g>
                <g className="effect effect-sad-tear" fill="none" stroke="#2f94df" strokeLinecap="round"><path className="sad-tear-well" d="M104 123 Q108 126 112 123" strokeWidth="1.8" /><path className="sad-tear-drop" d="M108 125 C105.5 129 106 132 108 133 C110 132 110.5 129 108 125 Z" fill="#64c3ff" strokeWidth=".8" /></g>
                <g className="effect effect-scared-tremble" fill="none" stroke="#438fd2" strokeWidth="2" strokeLinecap="round">
                  <path className="tremble tremble-left-top" d="M54 91 Q48 95 51 101 Q45 105 49 111" />
                  <path className="tremble tremble-left-bottom" d="M47 139 Q41 144 45 150 Q40 155 44 162" />
                  <path className="tremble tremble-right-top" d="M186 86 Q192 91 189 97 Q195 102 191 108" />
                  <path className="tremble tremble-right-bottom" d="M193 133 Q199 139 195 145 Q201 151 197 158" />
                </g>
                <g className="effect effect-crying" fill="#70c7ff" stroke="#2f94df" strokeWidth=".8">
                  <path className="cry-tear cry-tear-left" d="M109 132 C106.6 135.8 107 140.2 109 141.3 C111 140.2 111.4 135.8 109 132 Z" />
                  <path className="cry-tear cry-tear-right" d="M131 132 C128.6 135.8 129 140.2 131 141.3 C133 140.2 133.4 135.8 131 132 Z" />
                </g>
                <g className="effect idle-effect idle-effect-punch" fill="#ffc83d">
                  <path className="punch-impact punch-impact-left" d="M45 119 L50 127 L60 124 L55 133 L62 141 L51 138 L46 147 L43 137 L33 138 L40 130 L34 122 Z" />
                  <path className="punch-impact punch-impact-right" d="M195 119 L190 127 L180 124 L185 133 L178 141 L189 138 L194 147 L197 137 L207 138 L200 130 L206 122 Z" />
                </g>
                <g className="effect idle-effect idle-effect-stretch" fill="none" stroke="#ffb94d" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M50 177 L40 184 M55 183 L48 193 M190 177 L200 184 M185 183 L192 193" />
                </g>
                <g className="effect idle-effect idle-effect-groom" fill="#7fd5ff">
                  <path d="M75 112 C70 118 71 123 75 124 C79 122 79 117 75 112 Z" />
                  <path d="M84 104 C80 109 81 113 84 114 C87 112 87 108 84 104 Z" />
                </g>
                <g className="effect idle-effect idle-effect-yawn" fill="#d8edff" stroke="#8db9da" strokeWidth="1.5">
                  <path d="M165 130 C169 125 176 127 176 132 C182 131 186 135 184 140 C181 144 174 144 171 141 C166 143 161 139 163 135 C159 133 161 130 165 130 Z" />
                </g>
                <g className="effect idle-effect idle-effect-butterfly" stroke="#40364f" strokeWidth="1.2" strokeLinejoin="round">
                  <path className="butterfly-wing butterfly-wing-left" d="M181 98 C169 91 169 105 180 108 C175 118 187 117 188 107 Z" fill="#ff75a7" />
                  <path className="butterfly-wing butterfly-wing-right" d="M189 99 C200 91 202 104 190 108 C197 116 185 118 183 107 Z" fill="#8cdcff" />
                  <path d="M184 98 Q187 104 185 112" fill="none" strokeLinecap="round" />
                </g>
              </g>

            </g>
          </g>
        </g>

        <g className="canvas-effects" pointerEvents="none">
          <g className="effect effect-laughing" fill="#64c3ff" stroke="#2f94df" strokeWidth=".8">
            <path className="laugh-drop laugh-drop-left" d="M41 104 C37 110 38 116 41 118 C45 116 45 110 41 104 Z" />
            <path className="laugh-drop laugh-drop-right" d="M199 104 C195 110 196 116 199 118 C203 116 203 110 199 104 Z" />
          </g>
          <g className="effect effect-love" fill="#ff4778">
            <path className="heart heart-one" d="M197 100 C188 94 190 84 198 87 C203 78 216 83 214 93 C213 99 205 105 199 109 Z" />
            <path className="heart heart-two" d="M211 78 C204 73 206 65 212 68 C216 61 226 65 224 73 C223 78 217 83 212 86 Z" />
            <path className="heart heart-three" d="M184 81 C178 77 179 70 185 72 C188 66 197 69 196 76 C195 80 189 84 185 87 Z" />
          </g>
          <g className="effect effect-affectionate" fill="#ff6f91">
            <path d="M199 104 C191 99 193 90 200 93 C204 85 215 89 213 98 C212 103 205 108 200 112 Z" />
          </g>
          <g className="effect idle-effect idle-effect-petting" fill="#ff5a86">
            <path className="pet-heart pet-heart-one" d="M196 103 C188 98 190 89 197 91 C201 83 212 87 211 96 C210 101 203 106 198 110 Z" />
            <path className="pet-heart pet-heart-two" d="M211 82 C205 78 206 70 212 72 C216 66 225 69 224 76 C223 81 217 85 212 88 Z" />
            <path className="pet-heart pet-heart-three" d="M184 84 C179 81 180 74 185 76 C188 71 196 74 195 80 C194 84 189 87 185 90 Z" />
          </g>
        </g>

        <ellipse
          className="head-pet-hitbox"
          data-testid="head-pet-hitbox"
          cx="120"
          cy="103"
          rx="61"
          ry="57"
          fill="transparent"
          pointerEvents="all"
          onPointerEnter={beginPetting}
          onPointerLeave={endPetting}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture?.(event.pointerId);
            beginPetting();
          }}
          onPointerUp={(event) => {
            event.currentTarget.releasePointerCapture?.(event.pointerId);
            endPetting();
          }}
          onPointerCancel={endPetting}
        />
      </svg>
    );
  },
);

GreusCat.displayName = "GreusCat";
