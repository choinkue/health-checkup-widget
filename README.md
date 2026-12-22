# 🩺 국가건강검진 5대 핵심 수치 자가판독기 (health-checkup-widget)

> **2026-12-22 · 친근·실용·재방문 UX 리뉴얼**: 생활 예시 칩(40대 직장인·50대 남성·30대 여성·60대 부모님 검진표), 수치 −/+ 스텝 버튼, 결과 영역 정상·경계·의심 비율 막대와 항목별 기준 범위 게이지, "그래서 지금 뭐 하면 되나요?" 행동 가이드, 직전 입력 `localStorage` 자동 저장 + "새로 입력", 가족 공유용 3줄 요약 복사 버튼, 관련 건강 위젯 2개 연결을 넣었습니다. 판정 로직(`judgeAll`)·config·iframe 높이 postMessage 계약은 그대로입니다.
>
> **2026-12-21 · 4060 초심플 UI 개편**: 글씨를 크게(본문 18px·입력 52px·결론 30~40px), 입력은 꼭 필요한 2~3개만 남기고 원터치 프리셋·쉬운 말·한 줄 결론을 넣었습니다. 계산 로직(`calcAll` 등)과 config·iframe 높이 postMessage 계약은 그대로입니다.

「내과 건강노트」(https://health-liver.tistory.com) 본문에 iframe 3줄로 임베드하는 인터랙티브 자가판독 위젯.
혈색소 · 공복혈당 · LDL 콜레스테롤 · 간수치(AST/ALT) · 사구체여과율(eGFR)을 입력하면 **국가건강검진 판정 기준(정상A · 정상B(경계) · 질환의심)** 으로 즉시 판정하고, 결과에 맞는 **내과 건강노트 공개 글**을 연결합니다.
외부 API·외부 라이브러리·외부 폰트 요청 없이 클라이언트 JS만으로 즉시(1회 평균 0.0ms) 판정합니다.

- **판정 기준**: 보건복지부 「건강검진 실시기준」(보건복지부 고시 제2026-6호, 2026.1.1 시행) 별표 4의 별첨 '검사항목별 판정기준'
- **기준·링크 확인일**: 2026-12-19 (sitemap.xml + 라이브 HTTP 200) · **테스트**: `260/260 PASS`
- **티스토리·네이버 로그인 0회** — 제작·검증 중 어떤 로그인도 하지 않았습니다. (공개 페이지 GET 조회만 사용)
- **GitHub Pages 배포**: 2026-12-19 완료 — https://choinkue.github.io/health-checkup-widget/widget.html (HTTP 200)

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `widget.html` | 위젯 화면(마크업+CSS 내장). `config.js` → `widget.js` 순으로 로드 |
| `index.html` | `widget.html`과 동일한 진입점 |
| `widget.js` | 판정 핵심 `judgeAll(input, criteria, config)` + 화면 렌더 + iframe 높이 `postMessage`. UMD라 Node에서도 `require` 가능 |
| `config.js` | **설정 파일** — 판정 기준(`criteria`) · 예시 프리셋(`presets`) · 추천 글(`articles`/`recommendations`) · CTA(`cta`) |
| `embed_snippet.html` | 티스토리 HTML 블록에 붙여넣을 **3줄** iframe 임베드 코드(높이 자동 조절 스크립트 포함) |
| `llms.txt` | GEO(AI 검색 인용)용 요약 — 판정 기준표·FAQ·연결 글 목록 |
| `test_widget.py` | 자동 검증(로컬 HTTP 서버 + Playwright Chromium): 단위 116 · UI 107 · 레이아웃 20 · 임베드 9 · 네트워크·속도 4 · 폴백 4 = **260개 체크** |
| `test_report.txt` | 최종 테스트 실행 기록 (**260/260 PASS**) |
| `link_check.json` | 연결한 내과 건강노트 글 10개 URL의 sitemap 등재 여부·HTTP 200 기록 (2026-12-19) |
| `shots/` | 미리보기 스크린샷 |

> 이 폴더에서 GitHub Pages로 올릴 파일은 `widget.html` · `index.html` · `widget.js` · `config.js` · `embed_snippet.html` · `llms.txt` · `README.md` 입니다. `test_widget.py`·`test_report.txt`·`shots/`·`link_check.json`은 로컬 작업 폴더에만 둡니다.

## 미리보기

- 320px 최소 폭(기본 상태): `shots/widget_320px.png`
- 360px 기본 상태: `shots/widget_360px.png`
- 360px · 30대 여성 예시: `shots/preview_360_female30.png`
- 360px · 50대 남성 예시: `shots/preview_360_male50.png`
- 데스크톱 760px: `shots/widget_desktop_760px.png`
- iframe 임베드 하네스(360px): `shots/embed_harness_360px.png`

로컬에서 바로 열어 보려면 `python3 -m http.server 8000` 후 `http://localhost:8000/widget.html`을 열면 됩니다(서버·인터넷 없이 `widget.html` 파일 직접 열기도 가능).

## 기능

- **입력**: 성별(남성/여성) + 5대 수치 — 혈색소(g/dL) · 공복혈당(mg/dL) · LDL 콜레스테롤(mg/dL) · AST(U/L) · ALT(U/L) · 사구체여과율 eGFR(mL/min/1.73㎡)
- **예시 프리셋 3종 + 초기화**: `40대 남성 예시`(기본) / `30대 여성 예시` / `50대 남성 예시` — 버튼 한 번으로 성별과 6개 입력값을 채우고, `초기화`는 기본 프리셋으로 되돌립니다. 개별 숫자는 직접 입력·수정·삭제할 수 있습니다(빈 값·음수는 `미입력`으로 처리해 판정에서 제외).
- **즉시 판정**: 입력할 때마다(`input` 이벤트) 다시 계산합니다. 입력 칸 테두리·배경과 입력 칸 옆 미니 태그(`정상`/`경계`/`의심`/`미입력`)가 바로 바뀝니다.
- **항목별 판정 카드 5장**: 신호등 배지(`정상` / `경계·추적` / `질환의심` / `미입력`) + 값 + 한 줄 해석 + 국가검진 기준 문구. 간수치 카드는 AST·ALT를 각각 배지로 보여주고, 합산 판정은 둘 중 더 높은(나쁜) 판정을 따릅니다.
- **종합 요약 타일 4개**: `가장 먼저 확인할 항목`(가장 나쁜 항목 이름·값·판정), `질환의심 N개`, `경계·추적 N개`, `정상 N개`(각 항목 이름 나열). 모두 정상이면 "5개 모두 정상 범위"로 표시합니다.
- **맞춤 추천 읽을거리**: 질환의심 → 경계·추적 → 정상 → 함께 보기 순서로 최대 6개. 상태별로 다른 글이 연결되고(예: 공복혈당 질환의심 → 공복혈당 110 글 + 당화혈색소 6.4 글), 중복 글은 한 번만 보여줍니다. 모든 링크는 새 창(`target="_blank" rel="noopener noreferrer"`).
- **판정 기준·주의 박스**: `config.js`의 기준값으로 자동 생성 — 실시기준 고시·시행일, 항목별 기준표, 검진기관별 차이, WHO 빈혈 기준 차이, 당뇨병 동반 LDL 100 기준, 검진 마감 글 링크.
- **하단 CTA 박스**: "내과 건강노트에서 검진표 수치 해석 더 보기" → `config.js`의 `cta.url`(현재 https://health-liver.tistory.com ).
- **하단 면책 문구**: "국가건강검진 일반 기준 참고용이며 최종 진단은 의사 상담이 필요합니다."
- **iframe 높이 자동 조절**: 렌더 직후 `postMessage({type:'health-checkup-widget:height', height})` 전송. 내용이 **늘어날 때뿐 아니라 줄어들 때도**(입력 비움·프리셋 변경) iframe이 따라 줄어듭니다(루트 요소 실제 높이로 측정, ResizeObserver 감지).

## 판정 기준표 (2026-12-19 확인)

출처: **보건복지부 「건강검진 실시기준」(보건복지부 고시 제2026-6호, 2026.1.1 시행) 별표 4의 별첨 '검사항목별 판정기준'**

| 목표질환 | 검사항목 | 단위 | 정상A | 정상B(경계) | 질환의심 |
| --- | --- | --- | --- | --- | --- |
| 빈혈 | 혈색소(남) | g/dL | 13.0~16.5 | 12.0~12.9 | 12.0 미만 |
| 빈혈 | 혈색소(여) | g/dL | 12.0~15.5 | 10.0~11.9 | 10.0 미만 |
| 당뇨병 | 공복혈당 | mg/dL | 100 미만 | 100~125 | 126 이상 |
| 이상지질혈증 | LDL 콜레스테롤 | mg/dL | 130 미만 | 130~159 | 160 이상 |
| 간장질환 | AST(SGOT) | U/L | 40 이하 | 41~50 | 51 이상 |
| 간장질환 | ALT(SGPT) | U/L | 35 이하 | 36~45 | 46 이상 |
| 신장질환 | 사구체여과율(eGFR) | mL/min/1.73㎡ | 60 이상 | (없음) | 60 미만 |

위젯 구현 규칙(공식 판정표를 그대로 따르고, 판정표에 없는 구간만 아래처럼 명시):
- **혈색소 상한 초과**: 남 16.5 초과 · 여 15.5 초과는 정상A 참고범위 밖입니다. 공식 판정표에 별도 구간이 없어 위젯은 `경계·추적`으로 표시하고 "정상A 참고 상한을 넘었습니다 — 높은 원인을 결과 상담에서 확인하세요"라고 안내합니다.
- **LDL**: 당뇨병이 동반되면 100 미만을 기준으로 볼 수 있습니다(의사 판단 시 수정) — 기준 문구·해석에 포함. 2026년부터 이상지질혈증 질환의심(LDL 160 이상)은 확진검사 진찰료 1회 면제 대상, 기한은 검진 다음 해 3월 31일.
- **간수치**: AST·ALT 중 더 높은(나쁜) 판정을 항목 판정으로 사용. 경계 수치도 음주·지방간·약 복용 등 원인 확인·재검 안내.
- **eGFR**: 정상B 없음. 크레아티닌 1.5 초과도 질환의심(기준 박스에 안내).
- 공식 결과통보서에도 적히는 문구 — "혈액검사 결과는 검진기관별로 검사방법 등에 따라 정상A, 정상B, 질환의심 기준 수치가 다를 수 있습니다" — 를 기준 박스에 넣었습니다.
- WHO 빈혈 기준(남 13, 비임신 여 12, 임신부 11 미만)은 국가검진 기준과 다르므로 기준 박스에 함께 적었습니다.

### 기존 브리프 수치와 달라진 부분 (공식 기준 채택)

| 항목 | 브리프 초안 | 적용값(공식 고시 + 내과 건강노트 #18) |
| --- | --- | --- |
| 여성 혈색소 경계 | 11.0~11.9 | **10.0~11.9** |
| 여성 혈색소 질환의심 | <11.0 | **<10.0** |
| ALT 경계/질환의심 | 36~45 / "≥51" 등 혼재 | **36~45 / ≥46** (AST 41~50 / ≥51) |

내과 건강노트 #18 「혈색소 11, 여성은 정상B·남성은 질환의심」도 "국가검진은 여성 10.0 g/dL 미만, 남성 12.0 g/dL 미만을 질환의심으로 보고, 11은 여성에게 정상B(경계) 구간"이라고 적고 있어 공식 고시와 일치합니다. 위젯 문구·테스트·`llms.txt` 모두 공식 기준으로 통일했습니다.

## 예시 프리셋과 판정 결과

| 프리셋 | 성별 | 혈색소 | 공복혈당 | LDL | AST/ALT | eGFR | 결과 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `40대 남성 예시`(기본) | 남 | 12.4 (경계) | 128 (질환의심) | 142 (경계) | 44/38 (경계) | 72 (정상) | 질환의심 1 · 경계 3 · 정상 1 |
| `30대 여성 예시` | 여 | 11.4 (경계) | 92 (정상) | 118 (정상) | 26/22 (정상) | 95 (정상) | 경계 1 · 정상 4 |
| `50대 남성 예시` | 남 | 13.6 (정상) | 128 (질환의심) | 164 (질환의심) | 52/48 (질환의심) | 54 (질환의심) | 질환의심 4 · 정상 1 |

`30대 여성 예시`의 혈색소 11.4 g/dL는 남성 기준이면 질환의심이지만 여성 기준으로는 정상B(경계)입니다 — 성별 분기를 보여 주는 예시입니다.

## 맞춤 추천 읽을거리 (내과 건강노트 라이브 확인)

모든 URL은 2026-12-19 `https://health-liver.tistory.com/sitemap.xml`(50개 URL) 등재를 확인하고, 라이브 요청 **HTTP 200**을 직접 확인했습니다(`link_check.json`).

| 글 번호 | 제목 | URL | 연결 상태 |
| --- | --- | --- | --- |
| #18 | 혈색소 11, 여성은 정상B·남성은 질환의심 — 원인 확인 3단계 | https://health-liver.tistory.com/entry/hemoglobin-11-anemia-checkup | 혈색소 정상/경계/질환의심 |
| #14 | "당뇨는 아니래서 안심했더니..." 검진표 공복혈당 110 나왔을 때 5년 뒤 벌어지는 일 | https://health-liver.tistory.com/entry/fasting-blood-sugar-110-prediabetes-5-years | 공복혈당 정상/경계/질환의심 |
| #39 | 당화혈색소 6.4, 당뇨 전단계입니다 — 6.5와 갈리는 이유와 재검 시점 | https://health-liver.tistory.com/entry/hba1c-64-prediabetes-recheck | 공복혈당 질환의심일 때 추가 |
| #31 | LDL 콜레스테롤 130, 약은 아직입니다 — 160과 기준이 갈리는 이유 | https://health-liver.tistory.com/entry/ldl-130-statin-risk-group-2026 | LDL 정상/경계/질환의심 |
| #26 | 지방간인데 간수치 정상? FIB-4 1.3과 2.67이 위험을 가릅니다 | https://health-liver.tistory.com/entry/fatty-liver-normal-alt-fib4-platelet | 간수치 정상/경계/질환의심 |
| #46 | 빌리루빈 1.8, 간수치 정상이면 먼저 볼 것 | https://health-liver.tistory.com/entry/bilirubin-18-normal-liver-gilbert | 간수치 질환의심일 때 추가 |
| #22 | 사구체여과율 60 미만, 크레아티닌 정상이어도 만성콩팥병 의심 | https://health-liver.tistory.com/entry/egfr-60-kidney-checkup | eGFR 정상/질환의심 |
| #17 | 검진 요단백 1+ 나왔는데 콩팥병일까? 약양성과 다른 점, 재검 기준 | https://health-liver.tistory.com/entry/urine-protein-positive-recheck | eGFR 질환의심일 때 추가 |
| #34 | 국가건강검진 12월 31일 마감, 미루면 생기는 불이익과 예약 팁 | https://health-liver.tistory.com/entry/national-checkup-deadline-dec31-2026 | 항상 함께 보기(상한 6개) + 기준 박스 링크 |
| — | 내과 건강노트 홈(CTA) | https://health-liver.tistory.com | 하단 CTA 버튼 |

- 브리프에 예시로 적힌 **실손·의료비 안내** 글은 `sitemap.xml` 50개 URL에 없어 연결하지 않았습니다(없는 URL을 추측해 넣지 않음). 나중에 글이 발행되면 `config.js`의 `articles`에 추가하고 `recommendations.map`에 연결하면 됩니다.
- 추천 순서: `질환의심`(항목 순서 혈색소→공복혈당→LDL→간수치→eGFR) → `경계·추적` → `정상` → `함께 보기`(checkup) 후 상위 `maxItems`(기본 6)개.

## 티스토리 임베드 방법

1. `embed_snippet.html`의 `src`는 GitHub Pages 배포 주소(`https://choinkue.github.io/health-checkup-widget/widget.html`)로 연결돼 있습니다(2026-12-19 공개 배포, HTTP 200 확인). 로컬에서 테스트할 때만 `src`를 로컬 주소(`http://localhost:8000/widget.html`)로 바꿔 확인하세요.
2. 티스토리 글 편집기 **HTML 모드**에서 위젯을 넣을 위치에 3줄을 통째로 붙여넣습니다.
3. 위젯이 렌더링 후 `postMessage({type:'health-checkup-widget:height', height})`를 보내면 스니펫이 iframe 높이를 맞춥니다(기본 세로 2,200~3,100px, 최소 320 / 최대 6,000px, 모바일·데스크톱·입력 변경 모두 재조절).

> 티스토리 로그인·본문 수정은 하지 않았습니다. 기존 발행 글 수정은 발행 후 수정 금지 원칙에 따라 새 글/예약 글에 넣거나, 조인규 측 승인 뒤 다음 1회 로그인 묶음에서 처리하세요.

## 배포(GitHub Pages) — 완료 (2026-12-19)

- 공개 저장소 https://github.com/choinkue/health-checkup-widget · Pages `main` / `(root)`(legacy, HTTPS 강제) · 상태 `built`
- 라이브: `https://choinkue.github.io/health-checkup-widget/widget.html` → **HTTP 200** · 진입점 `https://choinkue.github.io/health-checkup-widget/` → **HTTP 200** (`index.html` = `widget.html`과 동일 내용)
- 저장소에는 `widget.html`·`index.html`·`widget.js`·`config.js`·`embed_snippet.html`·`llms.txt`·`README.md` 7개 파일만 있으며 서빙 파일이 로컬과 바이트 동일함을 확인. `test_widget.py`·`test_report.txt`·`shots/`·`link_check.json`은 로컬 전용.
- 참고: `gh` CLI(연결된 GitHub App 토큰)로는 저장소 생성·Pages 활성화가 403 `Resource not accessible by integration`으로 막혀, 저장소 생성과 Pages 설정만 브라우저로 처리했고 푸시는 `git push`로 했습니다.
- `embed_snippet.html`이 그대로 동작합니다. 테스트 실행은 `python3 test_widget.py` 하나면 됩니다.

## 설정 (`config.js`) 교체 가이드

```js
window.HEALTH_CHECKUP_CONFIG = {
  defaults: { gender: "male", preset: "male40" },
  presets: { /* 예시 3종 — label · gender · hgb · glucose · ldl · ast · alt · egfr */ },
  criteria: {
    hgb: { male: { normalMin: 13.0, normalMax: 16.5, suspectBelow: 12.0 },
           female: { normalMin: 12.0, normalMax: 15.5, suspectBelow: 10.0 } },
    glucose: { borderlineMin: 100, suspectMin: 126 },
    ldl:     { borderlineMin: 130, suspectMin: 160 },
    ast:     { normalMax: 40, borderlineMin: 41, suspectMin: 51 },
    alt:     { normalMax: 35, borderlineMin: 36, suspectMin: 46 },
    egfr:    { suspectBelow: 60 }
  },
  articles: { /* id: { n, title, desc, url } */ },
  recommendations: { maxItems: 6, order: [...], map: { hgb: {normal:[...], borderline:[...], suspect:[...]}, ... }, always: ["checkup"] },
  cta: { enabled: true, eyebrow, title, description, buttonText, url, openInNewTab: true, sponsored: false, sponsorNote }
};
```

- `criteria`의 수치를 바꾸면 판정·해석 문구·기준 박스에 즉시 반영됩니다. 헬스 기준이 개정되면 이 값만 고치고 `asOf`·`version`을 갱신하세요.
- `cta.url`을 비우면 버튼이 비활성(링크 준비 중) 상태가 되고, `cta.enabled=false`면 CTA 박스가 숨습니다. `cta.sponsored=true`면 '제휴 링크' 라벨과 고지가 붙습니다(현재는 제휴 아님).
- `config.js`를 못 읽어도 `widget.js` 내장 기본값으로 동작합니다(테스트 F1에서 확인).

## 테스트 (`test_widget.py`)

```bash
python3 test_widget.py
```

- 로컬 HTTP 테스트 서버(`127.0.0.1` 임시 포트)로 `widget.html`·`index.html`·`config.js`·`widget.js`를 서빙하고 Playwright Chromium으로 검증합니다.
- **결과: 260/260 PASS** (`test_report.txt`, 2026-12-19 실행)

| 구역 | 주요 내용 |
| --- | --- |
| 1. 판정 로직 단위 테스트 (116) | 혈색소 남·여 경계값(11.9/12.0/12.9/13.0/16.5/16.6, 9.9/10.0/11.0/11.9/12.0/15.5/15.6), 성별 분기 5쌍, 공복혈당(99/100/125/126), LDL(129/130/159/160), AST(40/41/50/51), ALT(35/36/45/46), 간수치 합산 8조합·한쪽 미입력, eGFR(59/60), 빈 값·공백·문자·음수, 종합 요약·최우선 항목, 추천 순서·중복 제거·상한, 기준값 주입 |
| 2. 브라우저 UI (107) | 기본 프리셋·배지 7개·미니 태그·값·해석·기준 문구·요약 타일·추천 6개, 성별 전환, 프리셋 2종, 초기화, 개별 입력(99/126/125, AST 51, ALT 45, eGFR 60/59), 빈 값·음수, 모두 정상, CTA 런타임 설정, 기준 박스·면책 문구, 콘솔 오류 0, index.html 동일성 |
| 3. 레이아웃 (20) | 320·360·390·720px × 5상태(기본·여성·남성50·모두정상·비움) = 20회 검사: 문서/요소 가로 넘침 0건, 텍스트 넘침 0건. 스크린샷 7장 저장(임베드 하네스 1장 별도) |
| 4. 임베드 (9) | `embed_snippet.html` 3줄·iframe 1개·메시지 타입, 하네스에서 iframe 높이 자동 조절 일치, 프리셋 변경 반영, 입력 비움 시 내용 높이 감소(3,024→2,202px)에 iframe 재적응, 부모 페이지 가로 넘침 없음 |
| 5. 네트워크·속도 (4) | 외부 요청 0건, `config.js`·`widget.js` 로드, 판정 1회 평균 1ms 미만, 입력→화면 갱신 20ms 내 |
| 6. 폴백 (4) | `config.js` 차단 시 기본 프리셋·추천·기준 박스 유지, CTA 비활성 |

## 메모

- 2026-12-19 01:26 기준 실제 확인: `sitemap.xml` 50개 URL, 연결 글 9개 + CTA 홈 모두 HTTP 200 (`link_check.json`).
- 이 위젯은 참고용 계산기이며 검진 결과표의 공식 판정을 대신하지 않습니다. 판정 기준이 바뀌면 `config.js`의 `criteria`·`asOf`·`llms.txt` 기준표를 함께 갱신하세요.
