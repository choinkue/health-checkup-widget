/*
 * 「국가건강검진 수치 쉬운 판독기」 위젯 스크립트 — 4060 초심플 UI (2026-12-21 개편)
 * - 외부 API·라이브러리 의존 없음. 모든 판정은 클라이언트에서 즉시(0ms) 수행.
 * - 판정 핵심(judgeAll)과 추천 글 매칭(buildRecs)은 원래 로직 그대로 유지하고
 *   화면 안내 문구만 어려운 말을 뺀 쉬운 말로 바꿨습니다.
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
  var STORE_KEY = 'health-checkup-widget:v2';
  var STEP_INC = { hgb: 0.1, glucose: 5, ldl: 5, ast: 5, alt: 5, egfr: 5 };

  var FALLBACK_ASOF = '보건복지부 「건강검진 실시기준」(보건복지부 고시 제2026-6호, 2026.1.1 시행) 별표 4의 별첨 · 2026-12-19 확인';
  var FALLBACK_DISCLAIMER = '국가건강검진 일반 기준 참고용이며 최종 진단은 의사 상담이 필요합니다.';

  var FALLBACK_DEFAULTS = { gender: 'male', preset: 'male40' };

  var FALLBACK_PRESETS = {
    male40:   { label: '40대 직장인 검진표', gender: 'male',   hgb: 12.4, glucose: 128, ldl: 142, ast: 44, alt: 38, egfr: 72 },
    female30: { label: '30대 여성 검진표', gender: 'female',   hgb: 11.4, glucose: 92,  ldl: 118, ast: 26, alt: 22, egfr: 95 },
    male50:   { label: '50대 남성 검진표', gender: 'male',   hgb: 13.6, glucose: 128, ldl: 164, ast: 52, alt: 48, egfr: 54 },
    male60:   { label: '60대 부모님 검진표', gender: 'male',   hgb: 11.8, glucose: 142, ldl: 155, ast: 38, alt: 34, egfr: 58 }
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
    title: '내과 건강노트에서 검진표 수치 해석 더 보기',
    description: '혈색소·공복혈당·LDL·간수치·사구체여과율과 검진표의 다른 숫자를 공개 자료로 정리했어요.',
    url: '',
    openInNewTab: true
  };

  var STATUS_LABEL = { normal: '정상', borderline: '경계', suspect: '질환의심', none: '미입력' };
  var STATUS_RANK = { none: -1, normal: 0, borderline: 1, suspect: 2 };

  var ITEM_ORDER = ['hgb', 'glucose', 'ldl', 'liver', 'egfr'];
  var ITEM_LABEL = {
    hgb: '혈색소',
    glucose: '공복혈당',
    ldl: 'LDL 콜레스테롤',
    liver: '간수치(AST·ALT)',
    egfr: '콩팥 기능(사구체여과율)'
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

  function fmtVal(v, forceDecimal) {
    var r = Math.round(v * 100) / 100;
    var s = String(r);
    if (forceDecimal && s.indexOf('.') === -1) s += '.0';
    return s;
  }

  function fmt1(v) { return (Math.round(v * 10) / 10).toString(); }
  function fmtDec(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  /* ---------- 판정 핵심 (원래 로직 그대로) ---------- */

  function maxNormal(t) { return (typeof t.normalMax === 'number') ? t.normalMax : t.borderlineMin - 1; }

  function classifyHigh(v, t) {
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

  /* ---------- 쉬운 말 안내 ---------- */

  var PLAIN_LINE = {
    hgb: {
      suspect: '혈색소가 많이 낮아요. 빈혈인지 확인하는 검사가 필요해요.',
      borderlineLow: '혈색소가 조금 낮아요(경계). 식습관을 챙기고 다음 검진 때 다시 확인하세요.',
      borderlineHigh: '혈색소가 높게 나왔어요. 결과지를 들고 진료 때 확인해 보세요.',
      normal: '혈색소는 정상이에요.'
    },
    glucose: {
      suspect: '공복혈당이 높아요(126 이상). 당화혈색소 검사와 진료를 받아보세요.',
      borderline: '공복혈당이 조금 높아요(100~125). 6개월~1년 뒤 다시 검사해 보세요.',
      normal: '공복혈당은 정상이에요.'
    },
    ldl: {
      suspect: 'LDL(나쁜 콜레스테롤)이 높아요(160 이상). 진료를 받아보세요.',
      borderline: 'LDL이 조금 높아요(130~159). 3개월 뒤 다시 검사해 보세요.',
      normal: 'LDL은 정상이에요.'
    },
    liver: {
      suspect: '간수치가 높아요. 원인을 찾는 검사와 진료가 필요해요.',
      borderline: '간수치가 조금 높아요(경계). 술·지방간·약 복용을 점검하고 다시 검사하세요.',
      normal: '간수치는 정상이에요.'
    },
    egfr: {
      suspect: '콩팥 기능이 떨어져 있어요(60 미만). 진료와 추적검사가 필요해요.',
      normal: '콩팥 기능은 정상이에요.'
    }
  };

  var ACTION = {
    hgb: { suspect: '병원에서 빈혈 원인 검사(철결핍·출혈)를 상담해 보세요.', borderline: '6개월~1년 뒤 혈색소를 다시 검사하세요.' },
    glucose: { suspect: '병원에서 당화혈색소 검사와 진료를 받아보세요.', borderline: '6개월~1년 뒤 공복혈당·당화혈색소를 다시 검사하세요.' },
    ldl: { suspect: '병원에서 심혈관 위험도를 확인하고 진료를 받아보세요.', borderline: '3개월 뒤 LDL을 다시 검사하세요.' },
    liver: { suspect: '병원에서 간 검사와 진료를 받아보세요.', borderline: '술을 줄이고 3개월 뒤 간수치를 다시 검사하세요.' },
    egfr: { suspect: '신장내과 진료와 추적검사를 받아보세요.', normal: '다음 검진 때 크레아티닌·요단백을 함께 확인하세요.' }
  };

  function plainLineOf(item) {
    var map = PLAIN_LINE[item.id] || {};
    if (item.status === 'borderline' && item.high) return map.borderlineHigh || map.borderline || '';
    return map[item.status] || '';
  }

  /* ---------- 화면 렌더링 ---------- */

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  /* ---------- 항목별 기준 범위 게이지 ---------- */

  function posPct(v, min, max) {
    if (!(max > min)) return 0;
    var r = (v - min) / (max - min) * 100;
    return Math.max(0, Math.min(100, r));
  }

  function buildGaugeElement(item, C, gender) {
    var tracks = [];
    function addTrack(tag, min, max, zones, pin, leftCap, rightCap) {
      tracks.push({ tag: tag, min: min, max: max, zones: zones, pin: pin, leftCap: leftCap, rightCap: rightCap });
    }
    if (item.id === 'hgb' && isNum(item.value)) {
      var th = (C.hgb && C.hgb[gender]) || C.hgb.male;
      addTrack('', 5, 18, [
        { from: 5, to: th.suspectBelow, cls: 'z-suspect' },
        { from: th.suspectBelow, to: th.normalMin, cls: 'z-border' },
        { from: th.normalMin, to: th.normalMax, cls: 'z-ok' },
        { from: th.normalMax, to: 18, cls: 'z-border' }
      ], item.value, fmtDec(th.suspectBelow) + ' 미만 의심', fmtDec(th.normalMin) + '~' + fmtDec(th.normalMax) + ' 정상');
    } else if (item.id === 'glucose' && isNum(item.value)) {
      var tg = C.glucose;
      var maxG = Math.max(200, Math.ceil(item.value * 1.1 / 10) * 10);
      addTrack('', 50, maxG, [
        { from: 50, to: tg.borderlineMin, cls: 'z-ok' },
        { from: tg.borderlineMin, to: tg.suspectMin, cls: 'z-border' },
        { from: tg.suspectMin, to: maxG, cls: 'z-suspect' }
      ], item.value, fmt1(tg.borderlineMin) + ' 미만 정상', fmt1(tg.suspectMin) + ' 이상 의심');
    } else if (item.id === 'ldl' && isNum(item.value)) {
      var tl = C.ldl;
      var maxL = Math.max(200, Math.ceil(item.value * 1.1 / 10) * 10);
      addTrack('', 0, maxL, [
        { from: 0, to: tl.borderlineMin, cls: 'z-ok' },
        { from: tl.borderlineMin, to: tl.suspectMin, cls: 'z-border' },
        { from: tl.suspectMin, to: maxL, cls: 'z-suspect' }
      ], item.value, fmt1(tl.borderlineMin) + ' 미만 정상', fmt1(tl.suspectMin) + ' 이상 의심');
    } else if (item.id === 'liver') {
      if (item.ast && isNum(item.ast.value)) {
        var ta = C.ast;
        var maxA = Math.max(100, Math.ceil(item.ast.value * 1.1 / 10) * 10);
        addTrack('AST', 0, maxA, [
          { from: 0, to: ta.borderlineMin, cls: 'z-ok' },
          { from: ta.borderlineMin, to: ta.suspectMin, cls: 'z-border' },
          { from: ta.suspectMin, to: maxA, cls: 'z-suspect' }
        ], item.ast.value, fmt1(maxNormal(ta)) + ' 이하 정상', fmt1(ta.suspectMin) + ' 이상 의심');
      }
      if (item.alt && isNum(item.alt.value)) {
        var tb = C.alt;
        var maxB = Math.max(100, Math.ceil(item.alt.value * 1.1 / 10) * 10);
        addTrack('ALT', 0, maxB, [
          { from: 0, to: tb.borderlineMin, cls: 'z-ok' },
          { from: tb.borderlineMin, to: tb.suspectMin, cls: 'z-border' },
          { from: tb.suspectMin, to: maxB, cls: 'z-suspect' }
        ], item.alt.value, fmt1(maxNormal(tb)) + ' 이하 정상', fmt1(tb.suspectMin) + ' 이상 의심');
      }
    } else if (item.id === 'egfr' && isNum(item.value)) {
      var te = C.egfr;
      addTrack('', 0, 120, [
        { from: 0, to: te.suspectBelow, cls: 'z-suspect' },
        { from: te.suspectBelow, to: 120, cls: 'z-ok' }
      ], item.value, fmt1(te.suspectBelow) + ' 미만 의심', fmt1(te.suspectBelow) + ' 이상 정상');
    }
    if (!tracks.length) return null;

    var fig = document.createElement('div');
    fig.className = 'w-gauge';
    fig.setAttribute('role', 'img');
    fig.setAttribute('aria-label', item.label + ' 기준 범위 안에서 내 수치 위치');
    tracks.forEach(function (tr) {
      var row = document.createElement('div');
      row.className = 'w-gauge-row';
      if (tr.tag) {
        var tag = document.createElement('span');
        tag.className = 'w-gauge-tag';
        tag.textContent = tr.tag;
        row.appendChild(tag);
      }
      var bar = document.createElement('div');
      bar.className = 'w-gauge-bar';
      tr.zones.forEach(function (z) {
        var a = posPct(z.from, tr.min, tr.max);
        var b = posPct(z.to, tr.min, tr.max);
        if (b <= a) return;
        var s = document.createElement('span');
        s.className = 'w-zone ' + z.cls;
        s.style.left = a.toFixed(2) + '%';
        s.style.width = (b - a).toFixed(2) + '%';
        bar.appendChild(s);
      });
      var pin = document.createElement('span');
      pin.className = 'w-pin';
      pin.style.left = posPct(tr.pin, tr.min, tr.max).toFixed(2) + '%';
      bar.appendChild(pin);
      row.appendChild(bar);
      fig.appendChild(row);

      var caps = document.createElement('div');
      caps.className = 'w-gauge-caps';
      if (tr.tag) caps.style.paddingLeft = '42px';
      var l = document.createElement('span');
      l.textContent = tr.leftCap;
      var r = document.createElement('span');
      r.textContent = tr.rightCap;
      caps.appendChild(l);
      caps.appendChild(r);
      fig.appendChild(caps);
    });
    return fig;
  }

  function paint(res, cfg) {
    var counts = res.counts;
    var verdictEl = document.getElementById('hcw-verdict');
    var lineEl = document.getElementById('hcw-line');

    if (counts.none === ITEM_ORDER.length) {
      verdictEl.className = 'w-hero-value';
      verdictEl.textContent = '숫자를 넣어 주세요';
      lineEl.textContent = '검진표에서 혈색소·공복혈당·LDL을 찾아 넣으면 바로 알려드려요.';
    } else if (counts.suspect > 0) {
      verdictEl.className = 'w-hero-value';
      verdictEl.textContent = '병원에서 확인할 항목 ' + counts.suspect + '개';
      var p = res.items[res.priorityId];
      lineEl.textContent = p.label + ' ' + p.valueText + ' — ' + plainLineOf(p);
    } else if (counts.borderline > 0) {
      verdictEl.className = 'w-hero-value';
      verdictEl.textContent = '다시 봐야 할 항목 ' + counts.borderline + '개';
      var b = res.items[res.priorityId];
      lineEl.textContent = b.label + ' ' + b.valueText + ' — ' + plainLineOf(b);
    } else {
      verdictEl.className = 'w-hero-value is-ok';
      verdictEl.textContent = '모두 정상이에요';
      lineEl.textContent = '넣은 항목이 모두 정상 범위예요. 다음 검진 때 다시 확인하세요.';
    }

    /* 구성 비율 막대 (정상·경계·의심) */
    var entered = counts.normal + counts.borderline + counts.suspect;
    var sumEl = document.getElementById('hcw-sum');
    var sumLegend = document.getElementById('hcw-sum-legend');
    if (sumEl) {
      sumEl.innerHTML = '';
      if (entered > 0) {
        [['normal', 'sum-ok'], ['borderline', 'sum-border'], ['suspect', 'sum-suspect']].forEach(function (pair) {
          if (!counts[pair[0]]) return;
          var seg = document.createElement('span');
          seg.className = 'w-sum-seg ' + pair[1];
          seg.style.width = (counts[pair[0]] / entered * 100).toFixed(2) + '%';
          sumEl.appendChild(seg);
        });
      }
      sumEl.hidden = entered === 0;
    }
    if (sumLegend) {
      sumLegend.hidden = entered === 0;
      sumLegend.textContent = entered > 0
        ? '정상 ' + counts.normal + ' · 경계 ' + counts.borderline + ' · 의심 ' + counts.suspect
        : '';
    }

    /* 항목 카드 — 의심 → 경계 → 정상 순서 */
    var wrap = document.getElementById('hcw-items');
    if (wrap) {
      wrap.innerHTML = '';
      var ids = ITEM_ORDER.filter(function (id) { return res.items[id].status !== 'none'; });
      ids.sort(function (a, b) {
        var d = STATUS_RANK[res.items[b].status] - STATUS_RANK[res.items[a].status];
        return d !== 0 ? d : ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b);
      });
      for (var i = 0; i < ids.length; i++) {
        var item = res.items[ids[i]];
        var card = document.createElement('div');
        card.className = 'w-item is-' + item.status;

        var head = document.createElement('div');
        head.className = 'w-item-head';

        var name = document.createElement('span');
        name.className = 'w-item-name';
        name.textContent = item.label;

        var val = document.createElement('span');
        val.className = 'w-item-val';
        val.textContent = item.valueText;

        var pill = document.createElement('span');
        pill.className = 'w-pill ' + item.status;
        pill.textContent = STATUS_LABEL[item.status];

        head.appendChild(name);
        head.appendChild(val);
        head.appendChild(pill);

        card.appendChild(head);
        var gauge = buildGaugeElement(item, res.criteria, res.input.gender);
        if (gauge) card.appendChild(gauge);
        if (item.status !== 'normal') {
          var line = document.createElement('p');
          line.className = 'w-item-line';
          line.textContent = plainLineOf(item);
          card.appendChild(line);
        }
        wrap.appendChild(card);
      }
      wrap.hidden = ids.length === 0;
    }

    /* 그래서 지금 뭐 하면 되나요? */
    var msgEl = document.getElementById('hcw-msg');
    var nowEl = document.getElementById('hcw-now');
    if (msgEl) {
      var cls = 'tip';
      var txt;
      if (counts.none === ITEM_ORDER.length) {
        txt = '검진표에서 혈색소·공복혈당·LDL 숫자를 찾아 넣어 보세요.';
      } else if (counts.suspect > 0) {
        cls = 'warn';
        var sp = res.items[res.priorityId];
        txt = (ACTION[sp.id] && ACTION[sp.id].suspect ? ACTION[sp.id].suspect : '병원 진료를 받아보세요.');
      } else if (counts.borderline > 0) {
        var bp = res.items[res.priorityId];
        txt = (ACTION[bp.id] && ACTION[bp.id].borderline ? ACTION[bp.id].borderline : '다음 검진 때 다시 확인하세요.');
      } else {
        cls = 'ok';
        txt = '특별히 할 일은 없어요. 내년 검진 때 다시 확인하세요.';
      }
      msgEl.className = 'w-msg ' + cls;
      msgEl.textContent = txt;
      if (nowEl) nowEl.className = 'w-now ' + cls;
    }

    renderLinks(res, cfg);
  }

  function renderLinks(res, cfg) {
    var list = document.getElementById('hcw-links');
    var titleEl = document.getElementById('hcw-links-title');
    if (!list) return;
    list.innerHTML = '';
    var recs = (res.recs || []).slice(0, 3);
    if (titleEl) titleEl.hidden = recs.length === 0;
    for (var i = 0; i < recs.length; i++) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = recs[i].url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = recs[i].title;
      li.appendChild(a);
      list.appendChild(li);
    }
    list.hidden = recs.length === 0;
  }

  function renderCta(cfg) {
    var box = document.getElementById('hcw-cta');
    if (!box) return;
    var c = cfg.cta;
    if (c.enabled === false) { box.hidden = true; return; }
    box.hidden = false;
    setText('hcw-cta-title', c.title || '');
    setText('hcw-cta-desc', c.description || '');
    var url = String(c.url || '').trim();
    if (url && url !== '#') {
      box.href = url;
      if (c.openInNewTab !== false) box.target = '_blank'; else box.removeAttribute('target');
      box.rel = 'noopener noreferrer';
    } else {
      box.hidden = true;
    }
  }

  /* ---------- iframe 높이 자동 조절(postMessage) ---------- */

  function contentHeight() {
    var root = document.getElementById('hcw-root');
    if (root && typeof root.getBoundingClientRect === 'function') {
      return Math.max(1, Math.ceil(root.getBoundingClientRect().bottom + (window.scrollY || 0) + 2));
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

  var state = { cfg: null, lastResult: null, bound: false, gender: 'male', activePreset: 'male40', hydrated: false };

  /* ---------- 저장/복원 (이 기기 브라우저에만) ---------- */
  function persist() {
    if (!state.hydrated) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        gender: state.gender,
        preset: state.activePreset,
        hgb: inputVal('hcw-hgb'),
        glucose: inputVal('hcw-glucose'),
        ldl: inputVal('hcw-ldl'),
        ast: inputVal('hcw-ast'),
        alt: inputVal('hcw-alt'),
        egfr: inputVal('hcw-egfr')
      }));
    } catch (e) { /* ignore */ }
  }

  function restore() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { saved = null; }
    if (!saved || typeof saved !== 'object') return false;
    state.gender = saved.gender === 'female' ? 'female' : 'male';
    state.activePreset = (saved.preset && state.cfg.presets[saved.preset]) ? saved.preset : null;
    var ids = ['hgb', 'glucose', 'ldl', 'ast', 'alt', 'egfr'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById('hcw-' + ids[i]);
      if (!el) continue;
      var v = saved[ids[i]];
      if (v === null || v === undefined) { el.value = ''; continue; }
      var s = String(v).trim();
      el.value = (s === '' || !isFinite(Number(s))) ? '' : s;
    }
    renderDom();
    return true;
  }

  /* ---------- 가족 공유용 3줄 요약 ---------- */
  function summaryText(res) {
    if (!res) return '';
    var counts = res.counts;
    var parts = [];
    ['suspect', 'borderline'].forEach(function (st) {
      for (var i = 0; i < ITEM_ORDER.length; i++) {
        var it = res.items[ITEM_ORDER[i]];
        if (it.status === st) parts.push(it.label + ' ' + it.valueText + ' ' + STATUS_LABEL[st]);
      }
    });
    var line2;
    if (counts.none === ITEM_ORDER.length) line2 = '아직 숫자를 넣지 않았어요';
    else if (counts.suspect > 0) line2 = '병원에서 확인할 항목 ' + counts.suspect + '개' + (parts.length ? ' — ' + parts.slice(0, 3).join(', ') : '');
    else if (counts.borderline > 0) line2 = '다시 봐야 할 항목 ' + counts.borderline + '개' + (parts.length ? ' — ' + parts.slice(0, 3).join(', ') : '');
    else line2 = '넣은 항목 모두 정상 범위예요';
    return ['국가건강검진 수치 간이 판독 결과', line2, '(국가건강검진 기준 · 내과 건강노트)'].join('\n');
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  var copyTimer = null;
  function copySummary() {
    var text = summaryText(state.lastResult);
    var fb = document.getElementById('hcw-copy-feedback');
    if (!fb) return;
    var done = function (ok) {
      fb.textContent = ok
        ? '복사됐어요! 카카오톡·문자에 붙여넣어 가족에게 보내세요.'
        : '복사가 안 됐어요. 결과를 길게 눌러 직접 복사해 주세요.';
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { fb.textContent = ''; }, 3500);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  }

  function inputVal(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }

  function readInputs() {
    return {
      gender: state.gender,
      hgb: inputVal('hcw-hgb'),
      glucose: inputVal('hcw-glucose'),
      ldl: inputVal('hcw-ldl'),
      ast: inputVal('hcw-ast'),
      alt: inputVal('hcw-alt'),
      egfr: inputVal('hcw-egfr')
    };
  }

  function syncChips() {
    var gchips = document.querySelectorAll('[data-gender]');
    for (var i = 0; i < gchips.length; i++) gchips[i].classList.toggle('is-on', gchips[i].getAttribute('data-gender') === state.gender);
    var pchips = document.querySelectorAll('[data-preset]');
    for (var j = 0; j < pchips.length; j++) pchips[j].classList.toggle('is-on', pchips[j].getAttribute('data-preset') === state.activePreset);
  }

  function renderDom() {
    state.cfg = getConfig();
    var res = judgeAll(readInputs(), state.cfg.criteria, state.cfg);
    state.lastResult = res;
    syncChips();
    paint(res, state.cfg);
    renderCta(state.cfg);
    persist();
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

  function applyPreset(key) {
    var cfg = state.cfg || getConfig();
    var p = cfg.presets[key];
    if (!p) return null;
    state.gender = p.gender === 'female' ? 'female' : 'male';
    state.activePreset = key;
    applyValues(p);
    return renderDom();
  }

  function applyDefaults() {
    var d = state.cfg.defaults;
    if (d.preset && state.cfg.presets[d.preset]) {
      applyPreset(d.preset);
    } else {
      state.gender = d.gender === 'female' ? 'female' : 'male';
      state.activePreset = null;
      renderDom();
    }
  }

  function markManual() {
    state.activePreset = null;
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;

    var ids = ['hcw-hgb', 'hcw-glucose', 'hcw-ldl', 'hcw-ast', 'hcw-alt', 'hcw-egfr'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        el.addEventListener('input', function () { markManual(); renderDom(); });
        el.addEventListener('change', function () { markManual(); renderDom(); });
      }
    }
    var gchips = document.querySelectorAll('[data-gender]');
    for (var g = 0; g < gchips.length; g++) {
      gchips[g].addEventListener('click', function () {
        state.gender = this.getAttribute('data-gender') === 'female' ? 'female' : 'male';
        markManual();
        renderDom();
      });
    }
    var pchips = document.querySelectorAll('[data-preset]');
    for (var p = 0; p < pchips.length; p++) {
      pchips[p].addEventListener('click', function () { applyPreset(this.getAttribute('data-preset')); });
    }

    /* 수치 한 칸씩 늘리고 줄이는 스텝 버튼 */
    var steps = document.querySelectorAll('[data-step]');
    for (var s = 0; s < steps.length; s++) {
      steps[s].addEventListener('click', function () {
        var id = this.getAttribute('data-step');
        var dir = Number(this.getAttribute('data-dir')) < 0 ? -1 : 1;
        var key = id.replace('hcw-', '');
        var inc = STEP_INC[key] || 1;
        var el = document.getElementById(id);
        if (!el) return;
        var cur = Number(el.value);
        if (el.value === '' || !isFinite(cur)) cur = 0;
        var next = cur + dir * inc;
        if (next < 0) next = 0;
        var max = Number(el.getAttribute('max'));
        if (isFinite(max) && max > 0 && next > max) next = max;
        next = Math.round(next * 10) / 10;
        el.value = String(next);
        markManual();
        renderDom();
      });
    }

    /* 새로 입력: 수치를 비우고 저장된 값도 지움 */
    var resetBtn = document.getElementById('hcw-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var ids = ['hcw-hgb', 'hcw-glucose', 'hcw-ldl', 'hcw-ast', 'hcw-alt', 'hcw-egfr'];
        for (var i = 0; i < ids.length; i++) {
          var el = document.getElementById(ids[i]);
          if (el) el.value = '';
        }
        state.gender = 'male';
        state.activePreset = null;
        try { localStorage.removeItem(STORE_KEY); } catch (err) { /* ignore */ }
        var fb = document.getElementById('hcw-copy-feedback');
        if (fb) fb.textContent = '';
        renderDom();
      });
    }

    var copyBtn = document.getElementById('hcw-copy');
    if (copyBtn) copyBtn.addEventListener('click', copySummary);

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', postHeight);
      window.addEventListener('load', postHeight);
    }
    if (typeof ResizeObserver === 'function') {
      try {
        var root = document.getElementById('hcw-root') || document.body;
        new ResizeObserver(function () { postHeight(); }).observe(root);
      } catch (e) { /* ignore */ }
    }
  }

  function init() {
    if (typeof document === 'undefined') return null;
    state.cfg = getConfig();
    if (!document.getElementById('hcw-root')) return null;
    bind();
    if (!restore()) applyDefaults();
    state.hydrated = true;
    return state.lastResult;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  return {
    judgeAll: judgeAll,
    init: init,
    render: renderDom,
    getLastResult: function () { return state.lastResult; },
    HEIGHT_MSG: HEIGHT_MSG,
    FALLBACK_CRITERIA: FALLBACK_CRITERIA,
    FALLBACK_DEFAULTS: FALLBACK_DEFAULTS
  };
});
