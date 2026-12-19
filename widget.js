/*
 * 「국가건강검진 5대 핵심 수치 자가판독기」 위젯 스크립트
 * - 외부 API·라이브러리 의존 없음. 모든 판정은 클라이언트에서 즉시(0ms) 수행.
 * - 판정 핵심(judgeAll)은 Node/브라우저 어디서든 쓸 수 있게 UMD로 내보냅니다.
 * - 기준·추천 글·CTA 설정은 config.js(window.HEALTH_CHECKUP_CONFIG)에서 읽습니다.
 * - 판정 기준 출처: 보건복지부 「건강검진 실시기준」(고시 제2026-6호, 2026.1.1 시행) 별표 4의 별첨
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HealthCheckupWidget = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var HEIGHT_MSG = 'health-checkup-widget:height';

  var FALLBACK_ASOF = '보건복지부 「건강검진 실시기준」(보건복지부 고시 제2026-6호, 2026.1.1 시행) 별표 4의 별첨 · 2026-12-19 확인';
  var FALLBACK_DISCLAIMER = '국가건강검진 일반 기준 참고용이며 최종 진단은 의사 상담이 필요합니다.';

  /* config.js를 못 읽었을 때 쓰는 안전한 기본값 (config.js와 같은 값 유지) */
  var FALLBACK_DEFAULTS = { gender: 'male', preset: 'male40' };

  var FALLBACK_PRESETS = {
    male40:   { label: '40대 남성 예시', gender: 'male',   hgb: 12.4, glucose: 128, ldl: 142, ast: 44, alt: 38, egfr: 72 },
    female30: { label: '30대 여성 예시', gender: 'female', hgb: 11.4, glucose: 92,  ldl: 118, ast: 26, alt: 22, egfr: 95 },
    male50:   { label: '50대 남성 예시', gender: 'male',   hgb: 13.6, glucose: 128, ldl: 164, ast: 52, alt: 48, egfr: 54 }
  };

  var FALLBACK_CRITERIA = {
    hgb: {
      male:   { normalMin: 13.0, normalMax: 16.5, suspectBelow: 12.0 },
      female: { normalMin: 12.0, normalMax: 15.5, suspectBelow: 10.0 }
    },
    glucose: { borderlineMin: 100, suspectMin: 126 },
    ldl:     { borderlineMin: 130, suspectMin: 160 },
    ast:     { normalMax: 40, borderlineMin: 41,  suspectMin: 51 },
    alt:     { normalMax: 35, borderlineMin: 36,  suspectMin: 46 },
    egfr:    { suspectBelow: 60 }
  };

  var FALLBACK_ARTICLES = {
    hgb: { n: 18, title: '혈색소 11, 여성은 정상B·남성은 질환의심 — 원인 확인 3단계', desc: '국가검진 혈색소 구간과 빈혈 원인 확인 3단계', url: 'https://health-liver.tistory.com/entry/hemoglobin-11-anemia-checkup' },
    glucose: { n: 14, title: '"당뇨는 아니래서 안심했더니..." 검진표 공복혈당 110 나왔을 때 5년 뒤 벌어지는 일', desc: '공복혈당 100~125 전단계, 5년 위험과 재검 시점', url: 'https://health-liver.tistory.com/entry/fasting-blood-sugar-110-prediabetes-5-years' },
    hba1c: { n: 39, title: '당화혈색소 6.4, 당뇨 전단계입니다 — 6.5와 갈리는 이유와 재검 시점', desc: '공복혈당이 126 이상일 때 함께 확인하는 당화혈색소 기준', url: 'https://health-liver.tistory.com/entry/hba1c-64-prediabetes-recheck' },
    ldl: { n: 31, title: 'LDL 콜레스테롤 130, 약은 아직입니다 — 160과 기준이 갈리는 이유', desc: '130·160 기준, 위험군별 목표와 160 이상 확진검사 진찰료 면제', url: 'https://health-liver.tistory.com/entry/ldl-130-statin-risk-group-2026' },
    liver: { n: 26, title: '지방간인데 간수치 정상? FIB-4 1.3과 2.67이 위험을 가릅니다', desc: 'AST 40·ALT 35 기준과 간수치가 정상일 때 확인할 FIB-4', url: 'https://health-liver.tistory.com/entry/fatty-liver-normal-alt-fib4-platelet' },
    bilirubin: { n: 46, title: '빌리루빈 1.8, 간수치 정상이면 먼저 볼 것', desc: '간수치와 함께 보는 빌리루빈 해석', url: 'https://health-liver.tistory.com/entry/bilirubin-18-normal-liver-gilbert' },
    egfr: { n: 22, title: '사구체여과율 60 미만, 크레아티닌 정상이어도 만성콩팥병 의심', desc: 'eGFR 60 미만의 의미와 다음 검사에서 확인할 것', url: 'https://health-liver.tistory.com/entry/egfr-60-kidney-checkup' },
    urineProtein: { n: 17, title: '검진 요단백 1+ 나왔는데 콩팥병일까? 약양성과 다른 점, 재검 기준', desc: '신장 칸에서 사구체여과율과 함께 확인하는 요단백', url: 'https://health-liver.tistory.com/entry/urine-protein-positive-recheck' },
    checkup: { n: 34, title: '국가건강검진 12월 31일 마감, 미루면 생기는 불이익과 예약 팁', desc: '검진·재검 기한과 일정 확인', url: 'https://health-liver.tistory.com/entry/national-checkup-deadline-dec31-2026' }
  };

  var FALLBACK_RECOMMENDATIONS = {
    maxItems: 6,
    order: ['hgb', 'glucose', 'ldl', 'liver', 'egfr'],
    map: {
      hgb:     { normal: ['hgb'],     borderline: ['hgb'],     suspect: ['hgb'] },
      glucose: { normal: ['glucose'], borderline: ['glucose'], suspect: ['glucose', 'hba1c'] },
      ldl:     { normal: ['ldl'],     borderline: ['ldl'],     suspect: ['ldl'] },
      liver:   { normal: ['liver'],   borderline: ['liver'],   suspect: ['liver', 'bilirubin'] },
      egfr:    { normal: ['egfr'],    borderline: ['egfr'],    suspect: ['egfr', 'urineProtein'] }
    },
    always: ['checkup']
  };

  var FALLBACK_CTA = {
    enabled: true,
    eyebrow: '다음 단계',
    title: '내과 건강노트에서 검진표 수치 해석 더 보기',
    description: '혈색소·공복혈당·LDL·간수치·사구체여과율과 검진표의 다른 숫자를 공개 자료로 정리했습니다.',
    buttonText: '내과 건강노트 글 보기',
    url: '',
    openInNewTab: true,
    sponsored: false,
    sponsorNote: ''
  };

  var STATUS_LABEL = { normal: '정상', borderline: '경계·추적', suspect: '질환의심', none: '미입력' };
  var STATUS_SHORT = { normal: '정상', borderline: '경계', suspect: '의심', none: '미입력' };
  var STATUS_RANK = { none: -1, normal: 0, borderline: 1, suspect: 2 };

  var ITEM_ORDER = ['hgb', 'glucose', 'ldl', 'liver', 'egfr'];
  var ITEM_LABEL = {
    hgb: '혈색소',
    glucose: '공복혈당',
    ldl: 'LDL 콜레스테롤',
    liver: '간수치(AST/ALT)',
    egfr: '사구체여과율(eGFR)'
  };
  var ITEM_UNIT = {
    hgb: 'g/dL',
    glucose: 'mg/dL',
    ldl: 'mg/dL',
    liver: 'U/L',
    egfr: 'mL/min/1.73㎡'
  };

  /* ---------- 유틸 ---------- */

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  function numOrNull(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'string') { v = v.trim(); if (v === '') return null; }
    var n = Number(v);
    if (!isFinite(n) || n < 0) return null;
    return n;
  }

  function mergeNumeric(base, extra) {
    var out = {}, k;
    for (k in base) if (has(base, k)) out[k] = base[k];
    if (extra && typeof extra === 'object') {
      for (k in extra) if (has(extra, k) && isNum(extra[k])) out[k] = extra[k];
    }
    return out;
  }

  function mergeCriteria(base, extra) {
    var out = {}, k;
    extra = extra || {};
    for (k in base) {
      if (!has(base, k)) continue;
      if (k === 'hgb') {
        out.hgb = {
          male: mergeNumeric(base.hgb.male, extra.hgb && extra.hgb.male),
          female: mergeNumeric(base.hgb.female, extra.hgb && extra.hgb.female)
        };
      } else {
        out[k] = mergeNumeric(base[k], extra[k]);
      }
    }
    return out;
  }

  function mergeScalar(base, extra) {
    var out = {}, k;
    for (k in base) if (has(base, k)) out[k] = base[k];
    if (extra && typeof extra === 'object') {
      for (k in extra) if (has(extra, k) && extra[k] !== undefined && extra[k] !== null) out[k] = extra[k];
    }
    return out;
  }

  function mergeRecs(base, extra) {
    if (!extra || typeof extra !== 'object') return base;
    return {
      maxItems: isNum(extra.maxItems) ? extra.maxItems : base.maxItems,
      order: (extra.order && extra.order.length) ? extra.order : base.order,
      map: (extra.map && typeof extra.map === 'object') ? extra.map : base.map,
      always: (extra.always && extra.always.length) ? extra.always : base.always
    };
  }

  /* 숫자 표시: 소수 둘째 자리까지 반올림, 정수는 그대로 */
  function fmtVal(v, forceDecimal) {
    var r = Math.round(v * 100) / 100;
    var s = String(r);
    if (forceDecimal && s.indexOf('.') === -1) s += '.0';
    return s;
  }

  function fmt1(v) { return (Math.round(v * 10) / 10).toString(); }

  /* 혈색소처럼 소수 첫째 자리까지 보여야 하는 기준값 ('13.0') */
  function fmtDec(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 판정 핵심 ---------- */

  /* '높을수록 나쁜' 항목의 정상 상한 — config에 normalMax가 있으면 그 값, 없으면 borderlineMin - 1 (정수 단위) */
  function maxNormal(t) { return (typeof t.normalMax === 'number') ? t.normalMax : t.borderlineMin - 1; }

  function classifyHigh(v, t) {
    // 수치가 높을수록 나쁜 항목(공복혈당·LDL·AST·ALT)
    if (v >= t.suspectMin) return 'suspect';
    if (v >= t.borderlineMin) return 'borderline';
    return 'normal';
  }

  function classifyHgb(v, gender, c) {
    var t = (c.hgb && c.hgb[gender]) || c.hgb.male;
    if (v < t.suspectBelow) return { status: 'suspect', high: false };
    if (v < t.normalMin) return { status: 'borderline', high: false };
    if (v > t.normalMax) return { status: 'borderline', high: true };
    return { status: 'normal', high: false };
  }

  function classifyEgfr(v, c) {
    return v < c.egfr.suspectBelow ? 'suspect' : 'normal';
  }

  /**
   * @param {Object} input    { gender, hgb, glucose, ldl, ast, alt, egfr }  (빈 값·음수는 null 처리)
   * @param {Object} criteria config.js의 criteria (일부만 넘겨도 기본값과 합쳐짐)
   * @param {Object} [cfg]    전체 설정(추천 글 매핑용). 없으면 기본 articles/recommendations 사용
   */
  function judgeAll(input, criteria, cfg) {
    var C = mergeCriteria(FALLBACK_CRITERIA, criteria);
    input = input || {};
    var gender = input.gender === 'female' ? 'female' : 'male';
    var v = {
      hgb: numOrNull(input.hgb),
      glucose: numOrNull(input.glucose),
      ldl: numOrNull(input.ldl),
      ast: numOrNull(input.ast),
      alt: numOrNull(input.alt),
      egfr: numOrNull(input.egfr)
    };

    var items = {};

    /* 1) 혈색소 — 성별 구분 */
    (function () {
      var t = C.hgb[gender] || C.hgb.male;
      var sexTxt = gender === 'male' ? '남성' : '여성';
      var status = 'none', high = false, line;
      if (v.hgb !== null) {
        var r = classifyHgb(v.hgb, gender, C);
        status = r.status; high = r.high;
      }
      if (status === 'none') {
        line = '혈색소를 입력하면 바로 판정합니다.';
      } else if (status === 'suspect') {
        line = sexTxt + ' ' + fmtDec(t.suspectBelow) + ' 미만은 질환의심 — 빈혈 원인 확인(철결핍·출혈 등)을 위한 추적검사가 필요합니다.';
      } else if (status === 'borderline' && high) {
        line = '정상A 참고 상한(' + fmtDec(t.normalMax) + ')을 넘었습니다 — 높은 원인을 결과 상담에서 확인하세요.';
      } else if (status === 'borderline') {
        line = sexTxt + ' ' + fmtDec(t.suspectBelow) + '~' + fmtDec(t.normalMin - 0.1) +
          '는 정상B(경계) — ' + (gender === 'female' ? '11.0은 여성에게 정상B 구간입니다. ' : '') + '식습관을 점검하고 다음 검진에서 다시 확인하세요.';
      } else {
        line = sexTxt + ' ' + fmtDec(t.normalMin) + '~' + fmtDec(t.normalMax) + '로 정상A 범위입니다.';
      }
      items.hgb = {
        id: 'hgb', label: ITEM_LABEL.hgb, recLabel: '혈색소', unit: ITEM_UNIT.hgb,
        value: v.hgb, status: status, high: high,
        valueText: v.hgb === null ? '미입력' : fmtVal(v.hgb, true) + ' g/dL',
        line: line,
        ref: '국가검진 기준(' + sexTxt + '): 정상A ' + fmtDec(t.normalMin) + '~' + fmtDec(t.normalMax) +
          ' · 정상B(경계) ' + fmtDec(t.suspectBelow) + '~' + fmtDec(t.normalMin - 0.1) +
          ' · 질환의심 ' + fmtDec(t.suspectBelow) + ' 미만'
      };
    })();

    /* 2) 공복혈당 */
    (function () {
      var t = C.glucose;
      var status = v.glucose === null ? 'none' : classifyHigh(v.glucose, t);
      var line;
      if (status === 'none') line = '공복혈당을 입력하면 바로 판정합니다.';
      else if (status === 'suspect') line = fmt1(t.suspectMin) + ' 이상은 당뇨병 질환의심 — 확진검사(당화혈색소·포도당부하검사)와 진료가 필요합니다.';
      else if (status === 'borderline') line = fmt1(t.borderlineMin) + '~' + fmt1(t.suspectMin - 1) + '는 공복혈당장애(정상B) — 6개월~1년 안에 공복혈당과 당화혈색소를 함께 재검하세요.';
      else line = fmt1(t.borderlineMin) + ' 미만으로 정상A 범위입니다.';
      items.glucose = {
        id: 'glucose', label: ITEM_LABEL.glucose, recLabel: '공복혈당', unit: ITEM_UNIT.glucose,
        value: v.glucose, status: status,
        valueText: v.glucose === null ? '미입력' : fmtVal(v.glucose) + ' mg/dL',
        line: line,
        ref: '국가검진 기준: 정상A ' + fmt1(t.borderlineMin) + ' 미만 · 정상B(공복혈당장애) ' +
          fmt1(t.borderlineMin) + '~' + fmt1(t.suspectMin - 1) + ' · 질환의심 ' + fmt1(t.suspectMin) + ' 이상'
      };
    })();

    /* 3) LDL 콜레스테롤 */
    (function () {
      var t = C.ldl;
      var status = v.ldl === null ? 'none' : classifyHigh(v.ldl, t);
      var line;
      if (status === 'none') line = 'LDL 콜레스테롤을 입력하면 바로 판정합니다.';
      else if (status === 'suspect') line = fmt1(t.suspectMin) + ' 이상은 질환의심 — 진료로 위험군을 확인하세요. 확진검사 진찰료 1회 면제 대상(검진 다음 해 3월 31일까지).';
      else if (status === 'borderline') line = fmt1(t.borderlineMin) + '~' + fmt1(t.suspectMin - 1) + '는 정상B(경계) — 위험인자 5개를 세어 보고 3개월 뒤 재검하세요.';
      else line = fmt1(t.borderlineMin) + ' 미만으로 정상A 범위입니다. 당뇨병이 있으면 목표가 100 미만일 수 있습니다.';
      items.ldl = {
        id: 'ldl', label: ITEM_LABEL.ldl, recLabel: 'LDL', unit: ITEM_UNIT.ldl,
        value: v.ldl, status: status,
        valueText: v.ldl === null ? '미입력' : fmtVal(v.ldl) + ' mg/dL',
        line: line,
        ref: '국가검진 기준: 정상A ' + fmt1(t.borderlineMin) + ' 미만 · 정상B(경계) ' +
          fmt1(t.borderlineMin) + '~' + fmt1(t.suspectMin - 1) + ' · 질환의심 ' + fmt1(t.suspectMin) + ' 이상 · 당뇨병 동반 시 100 미만 기준(의사 판단)'
      };
    })();

    /* 4) 간수치 AST / ALT */
    (function () {
      var ta = C.ast, tl = C.alt;
      var astStatus = v.ast === null ? 'none' : classifyHigh(v.ast, ta);
      var altStatus = v.alt === null ? 'none' : classifyHigh(v.alt, tl);
      var status = STATUS_RANK[astStatus] >= STATUS_RANK[altStatus] ? astStatus : altStatus;
      var line;
      if (status === 'none') line = 'AST·ALT를 입력하면 바로 판정합니다.';
      else if (status === 'suspect') line = 'AST ' + fmt1(ta.suspectMin) + ' 이상 또는 ALT ' + fmt1(tl.suspectMin) + ' 이상은 간장질환 질환의심 — 원인 검사와 진료가 필요합니다.';
      else if (status === 'borderline') line = 'AST ' + fmt1(ta.borderlineMin) + '~' + fmt1(ta.suspectMin - 1) + ' 또는 ALT ' + fmt1(tl.borderlineMin) + '~' + fmt1(tl.suspectMin - 1) + '는 경계(정상B) — 음주·지방간·약 복용을 점검하고 재검하세요.';
      else line = 'AST ' + fmt1(maxNormal(ta)) + ' 이하·ALT ' + fmt1(maxNormal(tl)) + ' 이하로 정상 범위입니다. 간수치 정상이 섬유화 없음을 뜻하지는 않습니다.';

      var vtAst = v.ast === null ? '—' : fmtVal(v.ast);
      var vtAlt = v.alt === null ? '—' : fmtVal(v.alt);
      items.liver = {
        id: 'liver', label: ITEM_LABEL.liver, recLabel: '간수치', unit: ITEM_UNIT.liver,
        value: (v.ast === null && v.alt === null) ? null : true,
        status: status,
        valueText: 'AST ' + vtAst + ' · ALT ' + vtAlt + ' U/L',
        line: line,
        ref: '국가검진 기준: AST ' + fmt1(maxNormal(ta)) + ' 이하 정상 · ' + fmt1(ta.borderlineMin) + '~' + fmt1(ta.suspectMin - 1) + ' 경계 · ' + fmt1(ta.suspectMin) +
          ' 이상 질환의심 / ALT ' + fmt1(maxNormal(tl)) + ' 이하 정상 · ' + fmt1(tl.borderlineMin) + '~' + fmt1(tl.suspectMin - 1) + ' 경계 · ' + fmt1(tl.suspectMin) + ' 이상 질환의심',
        ast: { value: v.ast, status: astStatus, valueText: v.ast === null ? '미입력' : fmtVal(v.ast) + ' U/L' },
        alt: { value: v.alt, status: altStatus, valueText: v.alt === null ? '미입력' : fmtVal(v.alt) + ' U/L' }
      };
    })();

    /* 5) 사구체여과율 eGFR */
    (function () {
      var t = C.egfr;
      var status = v.egfr === null ? 'none' : classifyEgfr(v.egfr, C);
      var line;
      if (status === 'none') line = '사구체여과율(eGFR)을 입력하면 바로 판정합니다.';
      else if (status === 'suspect') line = fmt1(t.suspectBelow) + ' 미만은 질환의심 — 크레아티닌이 정상이어도 만성콩팥병 의심으로 추적검사가 필요합니다.';
      else line = fmt1(t.suspectBelow) + ' 이상으로 정상 — 크레아티닌·요단백과 함께 다음 검진에서 확인하세요.';
      items.egfr = {
        id: 'egfr', label: ITEM_LABEL.egfr, recLabel: '사구체여과율', unit: ITEM_UNIT.egfr,
        value: v.egfr, status: status,
        valueText: v.egfr === null ? '미입력' : fmtVal(v.egfr) + ' mL/min/1.73㎡',
        line: line,
        ref: '국가검진 기준: 정상 ' + fmt1(t.suspectBelow) + ' 이상 · 질환의심 ' + fmt1(t.suspectBelow) + ' 미만 (정상B 없음)'
      };
    })();

    /* 종합 요약 */
    var counts = { normal: 0, borderline: 0, suspect: 0, none: 0 };
    for (var i = 0; i < ITEM_ORDER.length; i++) counts[items[ITEM_ORDER[i]].status]++;
    var overall = counts.suspect > 0 ? 'suspect' :
      (counts.borderline > 0 ? 'borderline' : (counts.normal > 0 ? 'normal' : 'none'));
    var priorityId = null, j;
    for (j = 0; j < ITEM_ORDER.length; j++) {
      if (items[ITEM_ORDER[j]].status === 'suspect') { priorityId = ITEM_ORDER[j]; break; }
    }
    if (!priorityId) {
      for (j = 0; j < ITEM_ORDER.length; j++) {
        if (items[ITEM_ORDER[j]].status === 'borderline') { priorityId = ITEM_ORDER[j]; break; }
      }
    }

    var C2 = (cfg && cfg.criteria) ? mergeCriteria(FALLBACK_CRITERIA, cfg.criteria) : C;
    var articles = (cfg && cfg.articles) ? cfg.articles : FALLBACK_ARTICLES;
    var recCfg = (cfg && cfg.recommendations) ? cfg.recommendations : FALLBACK_RECOMMENDATIONS;
    var recs = buildRecs(items, articles, recCfg);

    return {
      input: { gender: gender, hgb: v.hgb, glucose: v.glucose, ldl: v.ldl, ast: v.ast, alt: v.alt, egfr: v.egfr },
      items: items,
      order: ITEM_ORDER.slice(),
      counts: counts,
      overall: overall,
      priorityId: priorityId,
      recs: recs,
      criteria: C2
    };
  }

  function buildRecs(items, articles, recCfg) {
    var order = recCfg.order || ITEM_ORDER;
    var map = recCfg.map || {};
    var out = [], seen = {}, max = isNum(recCfg.maxItems) ? recCfg.maxItems : 6;
    var levels = ['suspect', 'borderline', 'normal'];
    var li, ii, id, ids, aid, a, art, tag;
    for (li = 0; li < levels.length; li++) {
      for (ii = 0; ii < order.length; ii++) {
        id = order[ii];
        art = items[id];
        if (!art || art.status !== levels[li]) continue;
        ids = (map[id] && map[id][art.status]) || [];
        for (var k = 0; k < ids.length; k++) {
          aid = ids[k];
          if (seen[aid]) continue;
          a = articles[aid];
          if (!a || !a.url) continue;
          seen[aid] = true;
          tag = (art.recLabel || art.label) + ' · ' + STATUS_LABEL[art.status];
          out.push({ id: aid, n: a.n, tag: tag, title: a.title, desc: a.desc || '', url: a.url, status: art.status });
        }
      }
    }
    var always = recCfg.always || [];
    for (var m = 0; m < always.length; m++) {
      aid = always[m];
      if (seen[aid]) continue;
      a = articles[aid];
      if (!a || !a.url) continue;
      seen[aid] = true;
      out.push({ id: aid, n: a.n, tag: '함께 보기', title: a.title, desc: a.desc || '', url: a.url, status: 'info' });
    }
    return out.slice(0, max);
  }

  /* ---------- 설정 읽기 ---------- */

  function getConfig() {
    var cfg = (typeof window !== 'undefined' && window.HEALTH_CHECKUP_CONFIG) ? window.HEALTH_CHECKUP_CONFIG : {};
    var presets = (cfg.presets && typeof cfg.presets === 'object') ? cfg.presets : FALLBACK_PRESETS;
    var articles = (cfg.articles && typeof cfg.articles === 'object') ? cfg.articles : FALLBACK_ARTICLES;
    return {
      version: cfg.version || '2026-12-19',
      asOf: cfg.asOf || FALLBACK_ASOF,
      disclaimer: cfg.disclaimer || FALLBACK_DISCLAIMER,
      defaults: mergeScalar(FALLBACK_DEFAULTS, cfg.defaults),
      presets: presets,
      criteria: mergeCriteria(FALLBACK_CRITERIA, cfg.criteria),
      articles: articles,
      recommendations: mergeRecs(FALLBACK_RECOMMENDATIONS, cfg.recommendations),
      cta: mergeScalar(FALLBACK_CTA, cfg.cta)
    };
  }

  /* ---------- 화면 렌더링 ---------- */

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setBadge(el, status) {
    if (!el) return;
    el.className = 'hcw-badge is-' + status;
    el.textContent = STATUS_LABEL[status] || STATUS_LABEL.none;
  }

  function fieldStatusFor(res, key) {
    if (key === 'ast') return res.items.liver.ast.status;
    if (key === 'alt') return res.items.liver.alt.status;
    return res.items[key].status;
  }

  function renderFields(res) {
    var keys = ['hgb', 'glucose', 'ldl', 'ast', 'alt', 'egfr'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var st = fieldStatusFor(res, k);
      var wrap = document.getElementById('hcw-field-' + k);
      if (wrap) wrap.setAttribute('data-status', st);
      var tag = document.getElementById('hcw-tag-' + k);
      if (tag) {
        tag.className = 'hcw-field-tag is-' + st;
        tag.textContent = STATUS_SHORT[st];
      }
    }
  }

  function renderSummary(res) {
    var hero = document.getElementById('hcw-priority');
    var items = res.items;
    var counts = res.counts;
    var p;

    if (res.overall === 'suspect' || res.overall === 'borderline') {
      p = items[res.priorityId];
      setText('hcw-priority-label', '가장 먼저 확인할 항목');
      setText('hcw-priority-name', p.label);
      setText('hcw-priority-sub', p.valueText + ' · ' + STATUS_LABEL[p.status]);
    } else if (res.overall === 'normal') {
      setText('hcw-priority-label', '종합 판정');
      setText('hcw-priority-name', counts.normal === 5 ? '5개 모두 정상 범위' : '입력한 ' + counts.normal + '개 모두 정상 범위');
      setText('hcw-priority-sub', '국가건강검진 정상A 범위입니다');
    } else {
      setText('hcw-priority-label', '종합 판정');
      setText('hcw-priority-name', '수치를 입력해 주세요');
      setText('hcw-priority-sub', '입력하면 바로 판정합니다');
    }
    if (hero) {
      hero.className = 'hcw-stat is-hero status-' + res.overall;
      hero.setAttribute('data-status', res.overall);
    }

    setText('hcw-count-suspect', counts.suspect + '개');
    setText('hcw-count-suspect-sub', listLabels(res, 'suspect'));
    setText('hcw-count-borderline', counts.borderline + '개');
    setText('hcw-count-borderline-sub', listLabels(res, 'borderline'));
    setText('hcw-count-normal', counts.normal + '개');
    setText('hcw-count-normal-sub', listLabels(res, 'normal'));
  }

  function listLabels(res, status) {
    var names = [], i;
    for (i = 0; i < ITEM_ORDER.length; i++) {
      var it = res.items[ITEM_ORDER[i]];
      if (it.status === status) names.push(it.recLabel || it.label);
    }
    if (!names.length) return status === 'normal' ? '없음' : '없음';
    return names.join(' · ');
  }

  function renderCards(res) {
    var map = { hgb: 'hgb', glucose: 'glucose', ldl: 'ldl', liver: 'liver', egfr: 'egfr' };
    for (var id in map) {
      if (!has(map, id)) continue;
      var it = res.items[id];
      var card = document.getElementById('hcw-card-' + id);
      if (card) {
        card.setAttribute('data-status', it.status);
        card.className = 'hcw-card status-' + it.status;
      }
      setBadge(document.getElementById('hcw-badge-' + id), it.status);
      setText('hcw-val-' + id, it.valueText);
      setText('hcw-line-' + id, it.line);
      setText('hcw-ref-' + id, it.ref);
    }
    setText('hcw-val-ast', res.items.liver.ast.valueText);
    setText('hcw-val-alt', res.items.liver.alt.valueText);
    setBadge(document.getElementById('hcw-badge-ast'), res.items.liver.ast.status);
    setBadge(document.getElementById('hcw-badge-alt'), res.items.liver.alt.status);
    var ra = document.getElementById('hcw-subrow-ast');
    var rl = document.getElementById('hcw-subrow-alt');
    if (ra) ra.setAttribute('data-status', res.items.liver.ast.status);
    if (rl) rl.setAttribute('data-status', res.items.liver.alt.status);
  }

  function renderRecs(res, cfg) {
    var ul = document.getElementById('hcw-recs');
    if (!ul) return;
    var recs = res.recs || [];
    var html = '';
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      html += '<li class="hcw-rec status-' + esc(r.status) + '">' +
        '<a class="hcw-rec-link" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="hcw-rec-tag">' + esc(r.tag) + '</span>' +
        '<span class="hcw-rec-title">' + esc(r.title) + '</span>' +
        '<span class="hcw-rec-desc">' + esc(r.desc) + '</span>' +
        '<span class="hcw-rec-go">글 읽기 →</span>' +
        '</a></li>';
    }
    if (!html) {
      html = '<li class="hcw-rec-empty">수치를 입력하면 결과에 맞는 글을 연결해 드립니다.</li>';
    }
    ul.innerHTML = html;

    var sub = document.getElementById('hcw-recs-sub');
    if (sub) {
      var hasAbnormal = res.counts.suspect > 0 || res.counts.borderline > 0;
      sub.textContent = hasAbnormal
        ? '질환의심·경계로 나온 항목을 먼저 골라 연결했습니다. 내과 건강노트의 실제 공개 글입니다.'
        : '입력한 수치와 함께 읽으면 좋은 내과 건강노트 공개 글입니다.';
    }
  }

  function renderNotes(cfg) {
    var el = document.getElementById('hcw-notes');
    if (!el) return;
    var C = cfg.criteria;
    var a = cfg.articles || {};
    var hm = C.hgb.male, hf = C.hgb.female;
    var html = '';
    html += '<p><b>판정 기준</b> ' + esc(cfg.asOf) + '</p>';
    html += '<p><b>빈혈(혈색소)</b> 남 정상A ' + fmtDec(hm.normalMin) + '~' + fmtDec(hm.normalMax) +
      ' · 정상B ' + fmtDec(hm.suspectBelow) + '~' + fmtDec(hm.normalMin - 0.1) + ' · 질환의심 ' + fmtDec(hm.suspectBelow) + ' 미만 / 여 정상A ' +
      fmtDec(hf.normalMin) + '~' + fmtDec(hf.normalMax) + ' · 정상B ' + fmtDec(hf.suspectBelow) + '~' + fmtDec(hf.normalMin - 0.1) +
      ' · 질환의심 ' + fmtDec(hf.suspectBelow) + ' 미만. 상한을 넘으면 정상A 범위 밖으로 보고 경계·상담 권장으로 표시합니다.</p>';
    html += '<p><b>당뇨병(공복혈당)</b> 정상A ' + fmt1(C.glucose.borderlineMin) + ' 미만 · 정상B(공복혈당장애) ' +
      fmt1(C.glucose.borderlineMin) + '~' + fmt1(C.glucose.suspectMin - 1) + ' · 질환의심 ' + fmt1(C.glucose.suspectMin) + ' 이상.</p>';
    html += '<p><b>이상지질혈증(LDL)</b> 정상A ' + fmt1(C.ldl.borderlineMin) + ' 미만 · 정상B(경계) ' +
      fmt1(C.ldl.borderlineMin) + '~' + fmt1(C.ldl.suspectMin - 1) + ' · 질환의심 ' + fmt1(C.ldl.suspectMin) +
      ' 이상. 당뇨병이 동반되면 100 미만을 기준으로 볼 수 있습니다(의사 판단 시 수정).</p>';
    html += '<p><b>간장질환</b> AST ' + fmt1(maxNormal(C.ast)) + ' 이하 정상 · ' + fmt1(C.ast.borderlineMin) + '~' + fmt1(C.ast.suspectMin - 1) + ' 경계 · ' + fmt1(C.ast.suspectMin) +
      ' 이상 질환의심 / ALT ' + fmt1(maxNormal(C.alt)) + ' 이하 정상 · ' + fmt1(C.alt.borderlineMin) + '~' + fmt1(C.alt.suspectMin - 1) + ' 경계 · ' + fmt1(C.alt.suspectMin) +
      ' 이상 질환의심. 두 수치 중 더 높은 판정을 따릅니다.</p>';
    html += '<p><b>신장질환(사구체여과율)</b> ' + fmt1(C.egfr.suspectBelow) + ' 이상 정상 · ' + fmt1(C.egfr.suspectBelow) + ' 미만 질환의심(정상B 없음). 크레아티닌 1.5 초과도 질환의심입니다.</p>';
    html += '<p><b>참고</b> 혈액검사 기준 수치는 검진기관별로 다를 수 있습니다. 세계보건기구(WHO) 빈혈 기준(남 13, 비임신 여 12 미만)과 국가검진 기준은 다릅니다.</p>';
    if (a.checkup && a.checkup.url) {
      html += '<p class="hcw-notes-link"><b>검진 일정</b> <a href="' + esc(a.checkup.url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(a.checkup.title) + '</a></p>';
    }
    el.innerHTML = html;
  }

  function renderDisclaimer(cfg) {
    var el = document.getElementById('hcw-disclaimer');
    if (!el) return;
    el.textContent = cfg.disclaimer + ' 이 도구는 입력한 수치를 국가건강검진 판정 기준과 비교하는 참고용 계산기이며, 검진 결과표의 공식 판정을 대신하지 않습니다.';
  }

  function renderCta(cfg) {
    var box = document.getElementById('hcw-cta');
    if (!box) return;
    var c = cfg.cta;
    if (c.enabled === false) { box.hidden = true; return; }
    box.hidden = false;

    setText('hcw-cta-eyebrow', c.eyebrow || '');
    setText('hcw-cta-title-text', c.title || '');
    setText('hcw-cta-desc', c.description || '');

    var btn = document.getElementById('hcw-cta-btn');
    if (btn) {
      var url = String(c.url || '').trim();
      btn.textContent = c.buttonText || '보기';
      if (url && url !== '#') {
        btn.href = url;
        if (c.openInNewTab !== false) btn.target = '_blank'; else btn.removeAttribute('target');
        btn.rel = 'noopener noreferrer' + (c.sponsored ? ' sponsored' : '');
        btn.classList.remove('is-disabled');
        btn.removeAttribute('aria-disabled');
      } else {
        btn.removeAttribute('href');
        btn.removeAttribute('target');
        btn.setAttribute('aria-disabled', 'true');
        btn.classList.add('is-disabled');
      }
    }

    var sp = document.getElementById('hcw-cta-sponsored');
    if (sp) sp.hidden = !c.sponsored;

    var note = document.getElementById('hcw-cta-note');
    if (note) {
      if (c.sponsored && c.sponsorNote) { note.hidden = false; note.textContent = c.sponsorNote; }
      else { note.hidden = true; note.textContent = ''; }
    }
  }

  /* ---------- iframe 높이 자동 조절(postMessage) ---------- */

  /* iframe 높이는 '루트 요소의 실제 높이'로 잰다.
   * documentElement.scrollHeight는 iframe 뷰포트 높이보다 작아지지 않아서(내용이 줄어도 높이가 안 줄어듦)
   * 입력을 지우거나 프리셋을 바꿔 내용이 짧아질 때 iframe이 따라 줄어들지 않는 문제가 생긴다. */
  function contentHeight() {
    var root = document.getElementById('hcw-root');
    if (root && typeof root.getBoundingClientRect === 'function') {
      var rect = root.getBoundingClientRect();
      var padB = 0;
      if (typeof getComputedStyle === 'function' && document.body) padB = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
      return Math.max(1, Math.ceil(rect.bottom + (window.scrollY || 0) + padB + 1));
    }
    var h = Math.ceil(document.documentElement.scrollHeight);
    if (document.body && document.body.scrollHeight > h) h = Math.ceil(document.body.scrollHeight);
    return h;
  }

  function postHeight() {
    if (typeof window === 'undefined' || !window.parent || window.parent === window) return;
    try {
      window.parent.postMessage({ type: HEIGHT_MSG, height: contentHeight() }, '*');
    } catch (e) { /* ignore */ }
  }

  /* ---------- DOM 초기화 ---------- */

  var state = { cfg: null, lastResult: null, bound: false };

  function inputVal(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }

  function readInputs() {
    var g = document.querySelector('input[name="hcw-gender"]:checked');
    return {
      gender: g ? g.value : 'male',
      hgb: inputVal('hcw-hgb'),
      glucose: inputVal('hcw-glucose'),
      ldl: inputVal('hcw-ldl'),
      ast: inputVal('hcw-ast'),
      alt: inputVal('hcw-alt'),
      egfr: inputVal('hcw-egfr')
    };
  }

  function render() {
    // 매 렌더마다 config.js 값을 다시 읽어, 런타임 설정 변경(CTA 교체 등)도 바로 반영
    state.cfg = getConfig();
    var res = judgeAll(readInputs(), state.cfg.criteria, state.cfg);
    state.lastResult = res;
    renderFields(res);
    renderSummary(res);
    renderCards(res);
    renderRecs(res, state.cfg);
    renderNotes(state.cfg);
    renderDisclaimer(state.cfg);
    renderCta(state.cfg);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(postHeight);
    else postHeight();
    return res;
  }

  function applyValues(vals) {
    var ids = ['hgb', 'glucose', 'ldl', 'ast', 'alt', 'egfr'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById('hcw-' + ids[i]);
      if (el) el.value = (vals[ids[i]] === null || vals[ids[i]] === undefined) ? '' : vals[ids[i]];
    }
  }

  function setGender(gender) {
    var radios = document.querySelectorAll('input[name="hcw-gender"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = (radios[i].value === (gender === 'female' ? 'female' : 'male'));
  }

  function applyPreset(key) {
    var cfg = getConfig();
    var p = cfg.presets[key];
    if (!p) return null;
    state.cfg = cfg;
    applyValues(p);
    setGender(p.gender);
    return render();
  }

  function reset() {
    var cfg = getConfig();
    var key = cfg.defaults.preset;
    if (cfg.presets[key]) return applyPreset(key);
    applyValues(cfg.defaults);
    setGender(cfg.defaults.gender);
    return render();
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;

    var ids = ['hcw-hgb', 'hcw-glucose', 'hcw-ldl', 'hcw-ast', 'hcw-alt', 'hcw-egfr'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        el.addEventListener('input', render);
        el.addEventListener('change', render);
      }
    }
    var radios = document.querySelectorAll('input[name="hcw-gender"]');
    for (var j = 0; j < radios.length; j++) {
      radios[j].addEventListener('change', render);
      radios[j].addEventListener('input', render);
    }
    var chips = document.querySelectorAll('[data-preset]');
    for (var k = 0; k < chips.length; k++) {
      chips[k].addEventListener('click', function () { applyPreset(this.getAttribute('data-preset')); });
    }
    var rst = document.getElementById('hcw-reset');
    if (rst) rst.addEventListener('click', reset);

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', postHeight);
      window.addEventListener('load', postHeight);
    }
    if (typeof ResizeObserver === 'function') {
      try {
        var root = document.getElementById('hcw-root') || document.body;
        var ro = new ResizeObserver(function () { postHeight(); });
        ro.observe(root);
      } catch (e) { /* ignore */ }
    }
  }

  function init() {
    if (typeof document === 'undefined') return null;
    state.cfg = getConfig();
    if (!document.getElementById('hcw-root')) return null;
    var d = state.cfg.defaults;
    if (state.cfg.presets[d.preset]) {
      var p = state.cfg.presets[d.preset];
      applyValues(p);
      setGender(p.gender);
    } else {
      setGender(d.gender);
    }
    bind();
    return render();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return {
    HEIGHT_MSG: HEIGHT_MSG,
    judgeAll: judgeAll,
    classifyHgb: classifyHgb,
    classifyHigh: classifyHigh,
    init: init,
    render: render,
    applyPreset: applyPreset,
    reset: reset,
    getConfig: getConfig,
    getLastResult: function () { return state.lastResult; },
    FALLBACK_CRITERIA: FALLBACK_CRITERIA,
    FALLBACK_DEFAULTS: FALLBACK_DEFAULTS,
    FALLBACK_PRESETS: FALLBACK_PRESETS,
    FALLBACK_ARTICLES: FALLBACK_ARTICLES
  };
});
