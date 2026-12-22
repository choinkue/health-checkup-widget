/*
 * 「국가건강검진 5대 핵심 수치 자가판독기」 설정 파일
 * ------------------------------------------------------------------
 * 판정 기준(criteria) · 예시 프리셋(presets) · 맞춤 추천 읽을거리(articles/recommendations) ·
 * 하단 CTA(cta)를 이 파일 하나에서 바꿉니다.
 *
 * 기준 출처: 보건복지부 「건강검진 실시기준」(보건복지부 고시 제2026-6호, 2026.1.1 시행)
 *            별표 4의 별첨 '검사항목별 판정기준' — 2026-12-19 확인
 * 링크: 내과 건강노트(https://health-liver.tistory.com) sitemap.xml + LIVE HTTP 200 확인 (2026-12-19)
 */
window.HEALTH_CHECKUP_CONFIG = {
  version: "2026-12-19",
  asOf: "보건복지부 「건강검진 실시기준」(보건복지부 고시 제2026-6호, 2026.1.1 시행) 별표 4의 별첨 · 2026-12-19 확인",
  disclaimer: "국가건강검진 일반 기준 참고용이며 최종 진단은 의사 상담이 필요합니다.",

  /* 초기 상태 — 첫 화면에는 이 프리셋 예시가 채워집니다 */
  defaults: { gender: "male", preset: "male40" },

  /* 예시 프리셋 — 버튼 한 번으로 성별 + 5대 수치를 채웁니다 */
  presets: {
    male40:   { label: "40대 직장인 검진표", gender: "male",   hgb: 12.4, glucose: 128, ldl: 142, ast: 44, alt: 38, egfr: 72 },
    female30: { label: "30대 여성 검진표", gender: "female",   hgb: 11.4, glucose: 92,  ldl: 118, ast: 26, alt: 22, egfr: 95 },
    male50:   { label: "50대 남성 검진표", gender: "male",   hgb: 13.6, glucose: 128, ldl: 164, ast: 52, alt: 48, egfr: 54 },
    male60:   { label: "60대 부모님 검진표", gender: "male",   hgb: 11.8, glucose: 142, ldl: 155, ast: 38, alt: 34, egfr: 58 }
  },

  /* 판정 기준
   * - hgb(혈색소, g/dL): 성별 구분. suspectBelow 미만 질환의심 / normalMin 미만 정상B(경계) /
   *   normalMin~normalMax 정상A / normalMax 초과는 '상한 참고'(경계·상담 권장)로 표시
   * - glucose(공복혈당, mg/dL): borderlineMin 이상 경계(공복혈당장애) / suspectMin 이상 질환의심(당뇨병)
   * - ldl(LDL 콜레스테롤, mg/dL): 130 이상 경계 / 160 이상 질환의심
   * - ast(U/L): 41 이상 경계 / 51 이상 질환의심
   * - alt(U/L): 36 이상 경계 / 46 이상 질환의심
   * - egfr(mL/min/1.73㎡): 60 미만 질환의심 (정상B 없음)
   */
  criteria: {
    hgb: {
      male:   { normalMin: 13.0, normalMax: 16.5, suspectBelow: 12.0 },
      female: { normalMin: 12.0, normalMax: 15.5, suspectBelow: 10.0 }
    },
    glucose: { borderlineMin: 100, suspectMin: 126 },
    ldl:     { borderlineMin: 130, suspectMin: 160 },
    ast:     { normalMax: 40, borderlineMin: 41,  suspectMin: 51 },
    alt:     { normalMax: 35, borderlineMin: 36,  suspectMin: 46 },
    egfr:    { suspectBelow: 60 }
  },

  /* 맞춤 추천에 연결하는 내과 건강노트 글 — 전부 sitemap.xml 등재 + 라이브 HTTP 200 확인 (2026-12-19) */
  articles: {
    hgb: {
      n: 18,
      title: "혈색소 11, 여성은 정상B·남성은 질환의심 — 원인 확인 3단계",
      desc: "국가검진 혈색소 구간과 빈혈 원인 확인 3단계",
      url: "https://health-liver.tistory.com/entry/hemoglobin-11-anemia-checkup"
    },
    glucose: {
      n: 14,
      title: "\"당뇨는 아니래서 안심했더니...\" 검진표 공복혈당 110 나왔을 때 5년 뒤 벌어지는 일",
      desc: "공복혈당 100~125 전단계, 5년 위험과 재검 시점",
      url: "https://health-liver.tistory.com/entry/fasting-blood-sugar-110-prediabetes-5-years"
    },
    hba1c: {
      n: 39,
      title: "당화혈색소 6.4, 당뇨 전단계입니다 — 6.5와 갈리는 이유와 재검 시점",
      desc: "공복혈당이 126 이상일 때 함께 확인하는 당화혈색소 기준",
      url: "https://health-liver.tistory.com/entry/hba1c-64-prediabetes-recheck"
    },
    ldl: {
      n: 31,
      title: "LDL 콜레스테롤 130, 약은 아직입니다 — 160과 기준이 갈리는 이유",
      desc: "130·160 기준, 위험군별 목표와 160 이상 확진검사 진찰료 면제",
      url: "https://health-liver.tistory.com/entry/ldl-130-statin-risk-group-2026"
    },
    liver: {
      n: 26,
      title: "지방간인데 간수치 정상? FIB-4 1.3과 2.67이 위험을 가릅니다",
      desc: "AST 40·ALT 35 기준과 간수치가 정상일 때 확인할 FIB-4",
      url: "https://health-liver.tistory.com/entry/fatty-liver-normal-alt-fib4-platelet"
    },
    bilirubin: {
      n: 46,
      title: "빌리루빈 1.8, 간수치 정상이면 먼저 볼 것",
      desc: "간수치와 함께 보는 빌리루빈 해석",
      url: "https://health-liver.tistory.com/entry/bilirubin-18-normal-liver-gilbert"
    },
    egfr: {
      n: 22,
      title: "사구체여과율 60 미만, 크레아티닌 정상이어도 만성콩팥병 의심",
      desc: "eGFR 60 미만의 의미와 다음 검사에서 확인할 것",
      url: "https://health-liver.tistory.com/entry/egfr-60-kidney-checkup"
    },
    urineProtein: {
      n: 17,
      title: "검진 요단백 1+ 나왔는데 콩팥병일까? 약양성과 다른 점, 재검 기준",
      desc: "신장 칸에서 사구체여과율과 함께 확인하는 요단백",
      url: "https://health-liver.tistory.com/entry/urine-protein-positive-recheck"
    },
    checkup: {
      n: 34,
      title: "국가건강검진 12월 31일 마감, 미루면 생기는 불이익과 예약 팁",
      desc: "검진·재검 기한과 일정 확인",
      url: "https://health-liver.tistory.com/entry/national-checkup-deadline-dec31-2026"
    }
  },

  /* 항목(상태별) → 추천 글 ID 매핑. order 순서로 우선순위(질환의심 → 경계 → 정상)를 매기고 중복은 한 번만 보여줍니다 */
  recommendations: {
    maxItems: 6,
    order: ["hgb", "glucose", "ldl", "liver", "egfr"],
    map: {
      hgb:     { normal: ["hgb"],     borderline: ["hgb"],     suspect: ["hgb"] },
      glucose: { normal: ["glucose"], borderline: ["glucose"], suspect: ["glucose", "hba1c"] },
      ldl:     { normal: ["ldl"],     borderline: ["ldl"],     suspect: ["ldl"] },
      liver:   { normal: ["liver"],   borderline: ["liver"],   suspect: ["liver", "bilirubin"] },
      egfr:    { normal: ["egfr"],    borderline: ["egfr"],    suspect: ["egfr", "urineProtein"] }
    },
    always: ["checkup"]
  },

  /* 결과 하단 전환 CTA 박스 */
  cta: {
    enabled: true,
    eyebrow: "다음 단계",
    title: "내과 건강노트에서 검진표 수치 해석 더 보기",
    description: "혈색소·공복혈당·LDL·간수치·사구체여과율과 검진표의 다른 숫자를 공개 자료로 정리했습니다.",
    buttonText: "내과 건강노트 글 보기",
    url: "https://health-liver.tistory.com",
    openInNewTab: true,
    sponsored: false, // true로 바꾸면 '제휴 링크' 라벨과 고지 문구가 붙습니다
    sponsorNote: "이 링크에는 제휴 관계가 있으며, 이를 통해 일정 수수료를 받을 수 있습니다."
  }
};
