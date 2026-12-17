(function () {
  "use strict";
  const r = globalThis.Tongshu;
  let count = 0;
  function equal(actual, expected, message) {
    count++;
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }
  function fails(fn, message) {
    count++;
    try { fn(); } catch (_) { return; }
    throw new Error(message);
  }

  for (const [date, pillar, star, mansion, branch, officer] of [
    ["2027-12-01", "甲寅", "1白", "參", "亥", "平"],
    ["2027-12-06", "己未", "5黃", "張", "亥", "成"],
    ["2027-12-11", "甲子", "6白", "氐", "子", "建"],
    ["2027-12-15", "戊辰", "2黑", "箕", "子", "定"]
  ]) {
    const day = r.dayInfo(date);
    equal([day.pillar, day.dailyStar, day.mansion, day.sections[0].monthBranch, day.sections[0].officer],
      [pillar, star, mansion, branch, officer], date);
  }
  const transition = r.dayInfo("2027-12-07");
  equal([transition.pillar, transition.dailyStar, transition.mansion], ["庚申", "4綠", "翼"], "solar term date");
  equal(transition.sections.map((s) => [s.monthBranch, s.officer]), [["亥", "收"], ["子", "成"]], "both solar term sections");
  equal(r.dayInfo("2027-12-04").sections[0].monthBreak, true, "month break");
  equal([r.dayInfo("2027-11-30").dailyStar, r.dayInfo("2027-12-16").sections.length], [null, 0], "no extrapolation of unverified daily rules");
  equal(r.dayInfo("2027-12-01").weekday, "三", "weekday anchor");
  equal([r.dayInfo("2027-12-01").clash, r.dayInfo("2027-12-01").clashAnimal], ["申", "猴"], "clash animal");
  fails(() => r.dayInfo("2027-02-29"), "reject invalid date");
  fails(() => r.dayInfo("2027-1-01"), "reject malformed date");

  const annual = r.annualChart(2027);
  equal([annual.pillar, annual.center, annual.direction, annual.axis], ["丁未", 9, "西", "南北"], "annual heading");
  equal(Object.values(annual.stars), [9, 1, 2, 3, 4, 5, 6, 7, 8], "annual flight");
  const mountain = (name) => annual.mountains.find((m) => m.mountain === name);
  equal([mountain("丁").degree, mountain("丁").palace, mountain("丁").symbol], [195, "離", "●"], "Ding mountain");
  equal([mountain("癸").degree, mountain("癸").palace, mountain("癸").symbol], [15, "坎", "○"], "Gui mountain");
  for (const [name, flag] of [["未", "太歲"], ["丑", "歲破"], ["申", "劫煞"], ["酉", "災煞"],
    ["戌", "歲煞"], ["申", "戊都天"], ["酉", "己都天"], ["壬", "歲德"], ["丁", "歲德合"],
    ["午", "歲祿"], ["午", "灸退"], ["卯", "年白虎"], ["巽", "奏書"], ["乾", "博士"],
    ["坤", "力士"], ["艮", "蠶室"]]) {
    equal(mountain(name).flags.includes(flag), true, `${name} ${flag}`);
  }
  equal([r.annualChart(1967).pillar, r.annualChart(1967).center], ["丁未", 6], "same pillar different star");
  equal([r.annualChart(2026).pillar, r.annualChart(2026).center, r.annualChart(2026).direction], ["丙午", 1, "北"], "2026");
  equal([r.annualChart(2028).pillar, r.annualChart(2028).center, r.annualChart(2028).direction], ["戊申", 8, "南"], "2028");
  equal(r.annualChart(2028).unplaced, [{ target: "戊", name: "歲德" }], "unplaced center stem");
  for (let year = 1900; year <= 2200; year++) {
    equal(r.annualChart(year).mountains.length, 24, `annual mountains ${year}`);
  }
  fails(() => r.annualChart(2027.5), "reject fractional year");

  equal(r.solarWindows("丁").map((w) => [w.mountain, w.start, w.end]),
    [["丁", 707, 722], ["癸", 106, 120], ["甲", 1107, 1122], ["乾", 306, 320]], "Ding solar windows");
  equal(r.solarMatches("丑", "2027-12-22")[0].kind, "到山", "wrapped range start");
  equal(r.solarMatches("丑", "2028-01-05")[0].kind, "到山", "wrapped range end");
  equal(r.solarMatches("丑", "2028-01-06").some((w) => w.kind === "到山"), false, "wrapped range outside");
  equal(r.solarMatches("亥", "2028-02-29")[0].kind, "到山", "leap day window");
  for (const name of r.MOUNTAINS) {
    for (const window of r.solarWindows(name)) {
      const date = (v) => `2028-${String(Math.floor(v / 100)).padStart(2, "0")}-${String(v % 100).padStart(2, "0")}`;
      equal(r.solarMatches(name, date(window.start)).some((w) => w.kind === window.kind), true, `${name} ${window.kind} start`);
      equal(r.solarMatches(name, date(window.end)).some((w) => w.kind === window.kind), true, `${name} ${window.kind} end`);
    }
  }
  fails(() => r.solarWindows("不存在"), "invalid mountain");

  const natal = r.natalProfile("己未");
  equal([natal.nayin, natal.triad, natal.combination, natal.noble, natal.incomingNoble],
    ["天上火", "亥卯", "午", "子申", "甲戊庚"], "Ji Wei natal");
  equal([natal.growth, natal.prosperity, natal.salary, natal.horse], ["酉", "巳", "午", "巳"], "Ji Wei benefits");
  equal([natal.clash, natal.killing, natal.trueKilling, natal.returnKilling, natal.punishment, natal.blades],
    ["丑", "戌", "甲戌", "申子辰", "戌", "丑未"], "Ji Wei cautions");
  equal(r.compareNatal(natal, "甲戌").cautions, ["真三殺", "本命三刑"], "true three killings");
  equal(r.compareNatal(natal, "甲戌", "hour").cautions, ["真三殺"], "punishment checked on day only");
  equal(r.compareNatal(natal, "丙戌").cautions, ["本命三殺", "本命三刑"], "ordinary three killings");
  equal(r.compareNatal(natal, "乙丑").cautions, ["本命相沖"], "clash");
  equal(r.combinedNatal(natal, ["", "", "乙丑", "己未"]).blades, "命中", "partial course can establish a match");
  equal(r.combinedNatal(natal, ["", "", "甲子", ""]).returnKilling, "待定（四柱未齊）", "incomplete course remains pending");
  equal(r.combinedNatal(natal, ["甲申", "甲子", "壬辰", "乙丑"]).returnKilling, "命中", "return killing complete");
  equal(r.combinedNatal(natal, ["甲申", "甲子", "壬辰", "戊午"]).blades, "未命中", "complete course without blades");
  fails(() => r.natalProfile("甲丑"), "invalid sexagenary pillar");
  fails(() => r.compareNatal(natal, "甲丑"), "invalid comparison pillar");
  print(`${count} formula checks passed`);
})();
