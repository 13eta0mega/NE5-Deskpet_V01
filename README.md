# Greus Cat Animator

고양이 한 종만 남긴 SVG/React 캐릭터 컴포넌트입니다. 둥근 삼각형 속귀, 한 톤 어두운 굵은 꼬리와 발, 실제 고양이를 단순화한 코트 프리셋, 호흡과 립싱크 모션을 포함합니다.

## 모바일 테스트

GitHub Pages: https://13eta0mega.github.io/NE5-Deskpet_V01/

감정 27종과 상호작용별 검수 결과: [EMOTION_QA.md](./EMOTION_QA.md)

2026-08-31 상호작용·표정 개선 내역: [MOTION_POLISH_QA.md](./MOTION_POLISH_QA.md)

`main` 또는 모션 QA 브랜치에 변경 사항이 올라오면 GitHub Actions가 타입 검사와 Vite 빌드를 실행한 뒤 위 주소에 자동 배포합니다.

기준이 되는 16개 표정은 Mochi 레퍼런스의 몸통 비율과 얼굴 문법을 따릅니다. 별도 삼각형 코를 제거하고 W형 입의 중심을 코처럼 사용하며, 각 상태마다 눈·입·상징 효과 레이어를 독립적으로 구성했습니다.

## 포함 항목

- 고양이 코트: `greeny`, `cheese`, `calico`, `black`, `custom`
- 실제 고양이 몸짓 기반 기존 상태 17종은 그대로 유지하고, 레퍼런스 기반 10종(`laughing`, `love`, `wink`, `proud`, `smug`, `thinking`, `confused`, `disappointed`, `tired`, `crying`)을 더한 총 27종
- 공통 리깅 파트: `root`, `body`, `ear-left/right`, `tail`, `leg-left/right`, `hand-left/right`, `coat-pattern`, `face`, `eye-left/right`, `whiskers`, `mouth`, `emotion-accent`
- 5초 호흡, 양쪽 눈이 둥근 상태에서만 나오는 자연스러운 곡선 눈꺼풀의 3–6초 보안 난수 기반 눈 깜빡임, 듣기 상태의 2–5초 랜덤 좌/우/양쪽 귀 움직임과 상태별 수염·꼬리 모션
- 0.36초 hover-intent와 동일 얼굴 경로 보간을 적용한 머리 쓰다듬기 모션, 자연스러운 진입/복귀, 모바일 길게 누르기 메뉴 방지
- 브라우저 마이크 시작/중지 토글과 음성 임계값 기반 1–3초 무작위 왼쪽·오른쪽·양쪽 귀 쫑긋 반응(속귀 포함 단일 강체 이동)
- 12초 이상 입력이 없을 때 중복 없이 섞여 나오는 `air-punch`, `sleep`, `stretch`, `groom`, `yawn`, `knead`, `butterfly` 7종 행동
- 몸체와 독립된 캔버스 좌표에서 떠오르는 하트·폭소 물방울, 장난 별, 뿌듯 눈동자/다이아 반짝임, 느낌표, 물음표, 생각 구름, 실망선, 피곤선, `Zzz`, 분노 기호, 눈망울에 고이는 눈물 효과
- 화면에서 즉시 재생·반복할 수 있는 7종 유휴 애니메이션 QA 버튼
- 닫힌 W형 → 중간 → 혀가 보이는 열린 입의 3단계 `isSpeaking` 립싱크
- `bodyRatio`(0.78–1.08)와 `speechLevel`(0–1) 실시간 조절
- `customColor`를 통한 자유 색상 지정과 자동 음영 계산
- 삼색냥 전용 앞발 색, 짙은 치즈냥 수염과 유기적인 태비 무늬, 배 무늬를 제거한 검은냥
- 놀람·공포 상태의 꼬리 팽창은 동일한 SVG 경로의 `stroke-width`를 보간해 갑작스러운 파츠 등장을 방지
- `prefers-reduced-motion` 대응

## 실행

```bash
npm install
npm run generate:svg
npm run dev
```

프로덕션 빌드는 `npm run build`입니다.

## React 사용

```tsx
import { GreusCat } from "./src/GreusCat";

<GreusCat
  coat="calico"
  emotion="angry"
  bodyRatio={0.86}
  isSpeaking={playing}
  speechLevel={0.72}
  microphoneActive={isMicOn}
  microphoneLevel={normalizedMicLevel}
  size={320}
/>;

<GreusCat coat="custom" customColor="#8fd6ff" emotion="idle" />;
```

자동 유휴 행동은 기본으로 켜져 있습니다. 여러 캐릭터를 한 화면에 렌더링할 때 보조 인스턴스에는 `enableIdleActions={false}`를 전달할 수 있고, 시작 지연은 `idleActionDelayMs`로 조정할 수 있습니다. 특정 행동을 제어하려면 `idleAction="knead"`처럼 전달합니다.

`forwardRef`로 노출되는 `transitionTo(state)`도 사용할 수 있습니다. 표정 변화는 동일 SVG 파트를 유지한 채 transform, scale, opacity로 처리하므로 경로 폴리곤 샘플링이 없습니다.

## SVG / Figma

`references/`의 SVG는 그룹 ID와 `data-rig-part`가 유지된 편집 가능한 벡터입니다. Figma로 드래그하거나 **File → Place image**로 가져오면 레이어 구조를 유지한 채 편집할 수 있습니다.

이 구현은 모든 상태를 topology-stable한 transform/fade로 구성해 별도 morph 라이브러리를 사용하지 않습니다. 실제 오디오 립싱크는 재생 여부나 음성 감지 결과를 `isSpeaking` prop에 연결하면 됩니다.
