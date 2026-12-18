(function () {
  "use strict";
  const search = globalThis.MoveInSearch, rules = globalThis.Tongshu;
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

  equal(search.utc8Today(Date.UTC(2026, 11, 16, 16, 0)), "2026-12-17", "UTC+8 midnight");
  equal(search.utc8Today(Date.UTC(2026, 11, 16, 15, 59)), "2026-12-16", "before UTC+8 midnight");
  equal(search.opposite("丁"), "癸", "opposite mountain");
  equal(search.opposite(search.opposite("丑")), "丑", "opposite is reversible");
  equal(search.profileForBirth("1979-01-01", "2026-12-17").pillar, "己未", "civil birth year before Lichun");
  fails(() => search.profileForBirth("2026-12-18", "2026-12-17"), "future birth rejected");
  const birthNow = Date.UTC(2026, 11, 17, 8, 15);
  equal(search.birthBazi("2024-06-05", "07:00", "00", birthNow),
    { year: "甲辰", month: "己巳", day: "庚子", hour: "庚辰" }, "birth four pillars");
  equal([search.birthBazi("2024-02-04", "16:00", "00", birthNow).year,
    search.birthBazi("2024-02-04", "18:00", "00", birthNow).year], ["癸卯", "甲辰"], "birth year changes at Lichun");
  equal([search.birthBazi("1979-01-01", "23:00", "23", birthNow).year,
    search.profileForBirth("1979-01-01", "2026-12-17").pillar],
    ["戊午", "己未"], "birth chart year differs from unchanged calendar-year screening");
  equal([search.birthBazi("2024-06-05", "12:09", "00", birthNow).month,
    search.birthBazi("2024-06-05", "12:10", "00", birthNow).month], ["己巳", "庚午"], "birth month changes at solar term");
  const birthZi00 = search.birthBazi("2024-06-05", "23:00", "00", birthNow);
  const birthZi23 = search.birthBazi("2024-06-05", "23:00", "23", birthNow);
  equal([birthZi00.day, birthZi00.hour, birthZi23.day, birthZi23.hour],
    ["庚子", "丙子", "辛丑", "戊子"], "birth day and hour follow chosen Zi boundary");
  const birthMidnight = search.birthBazi("2024-06-06", "00:00", "00", birthNow);
  equal([birthMidnight.day, birthMidnight.hour], ["辛丑", "戊子"], "birth at midnight uses the new civil day");
  equal(search.birthBazi("2026-12-17", "16:15", "00", birthNow).hour.length, 2, "current UTC+8 birth minute accepted");
  fails(() => search.birthBazi("2026-12-17", "16:16", "00", birthNow), "future birth time rejected");
  fails(() => search.birthBazi("2024-06-05", "", "00", birthNow), "missing birth time rejected");
  fails(() => search.birthBazi("2024-06-05", "24:00", "00", birthNow), "invalid birth time rejected");
  fails(() => search.birthBazi("2024-06-05", "07:00", "invalid", birthNow), "invalid birth Zi boundary rejected");
  fails(() => search.search({ sitting: "丁", facing: "子", birthDates: ["1979-05-01"], startDate: "2026-12-17" }), "inconsistent directions rejected");
  fails(() => search.search({ sitting: "丁", facing: "癸", birthDates: [], startDate: "2026-12-17" }), "no residents rejected");
  fails(() => search.search({ sitting: "丁", facing: "癸", birthDates: ["1979-05-01"], startDate: "2026-12-17", endDate: "2027-12-18" }), "range over 366 dates rejected");
  equal(search.houseDirection("子", 359).angle, 359, "north wraparound");
  equal(search.houseDirection("丁", 200).neighbor, "未", "nearest neighboring mountain");
  fails(() => search.houseDirection("丁", 205), "measurement must match selected mountain");
  fails(() => search.houseDirection("子", 7.5), "right boundary is excluded");
  equal(search.houseDirection("癸", 7.5).angle, 7.5, "next mountain includes boundary");
  equal(search.timeRange("07:00", "09:00"), [25200, 32400], "feasible interval");
  fails(() => search.timeRange("23:00", "01:00"), "cross-midnight interval rejected");

  equal(rules.dayInfo("2024-05-16").pillar, "庚辰", "first documented example");
  equal(rules.compareNatal(rules.natalProfile("甲子"), "庚辰").benefits.includes("三合"), true, "Jia Zi triad");
  equal(rules.compareNatal(rules.natalProfile("丙寅"), "庚辰").benefits.includes("進馬"), true, "Bing Yin incoming horse");
  equal(rules.dayInfo("2024-06-05").pillar, "庚子", "June example follows documented anchor, not inconsistent printed example");
  const house = search.houseDirection("丁");
  const almanac = search.almanac("2024-06-05", "丁", house, "00", [0, 86400]);
  const morning = almanac.hours.find((hour) => hour.from === "07:00");
  equal([morning.to, morning.dayPillar, morning.pillar, morning.month, morning.officer],
    ["09:00", "庚子", "庚辰", "己巳", "危"], "2024 morning hour before term");
  const before = almanac.hours.find((hour) => hour.from === "11:00");
  const after = almanac.hours.find((hour) => hour.from === before.to);
  equal([before.month, after.month, before.officer, after.officer], ["己巳", "庚午", "危", "破"], "term divides month and officer");
  equal([before.direction.monthStar, after.direction.monthStar], [6, 5], "sitting-palace month star changes at term");
  equal(before.to.startsWith("12:09") || before.to === "12:10", true, "term near 12:10 UTC+8");
  equal(search.almanac("2024-06-05", "丁", house, "00", [25200, 32400]).hours.map((h) => [h.from, h.to]),
    [["07:00", "09:00"]], "feasible time intersection excludes 09:00");
  equal(search.almanac("2024-06-05", "丁", house, "00", [32400, 36000]).hours[0].pillar, "辛巳", "09:00 enters Si hour");
  const zi00 = search.almanac("2024-06-05", "丁", house, "00", [82800, 86400]).hours[0];
  const zi23 = search.almanac("2024-06-05", "丁", house, "23", [82800, 86400]).hours[0];
  equal([zi00.dayPillar, zi00.pillar, zi23.dayPillar, zi23.pillar], ["庚子", "丙子", "辛丑", "戊子"], "chosen Zi-day boundary");
  const libraryZi23 = Solar.fromYmdHms(2024, 6, 5, 23, 0, 0).getLunar().getTime();
  equal([zi23.pillar, zi23.god, zi23.luck, zi23.yi, zi23.ji],
    [libraryZi23.getGanZhi(), libraryZi23.getTianShen(), libraryZi23.getTianShenLuck(), libraryZi23.getYi(), libraryZi23.getJi()], "23:00 rule agrees with source library");
  equal(search.almanac("1900-01-01", "丁", house, "00", [25200, 32400]).hours[0].year, "己亥", "Lichun year before supported civil range");
  const threeSha = search.almanac("2027-06-01", "酉", search.houseDirection("酉"), "00", [25200, 32400]).hours[0].direction;
  equal([threeSha.yearSha.direction, threeSha.yearShaSitting, threeSha.yearShaFacing], ["西", true, false], "annual three-sha sitting and facing separately");
  equal(rules.palaceForMountain("丁"), "離", "sitting palace");
  equal(rules.palaceStar(9, "坎"), 5, "palace flight");

  const natal = rules.natalProfile("己未");
  const sample = () => ({
    pillar: "辛卯", terms: [],
    hours: [{
      year: "丁未", month: "丁未", dayPillar: "辛卯", pillar: "己巳", from: "09:00", to: "11:00",
      luck: "吉", yi: ["入宅"], ji: ["嫁娶"], dayYi: ["入宅"], dayJi: ["嫁娶"],
      direction: { monthStar: 4, yearShaSitting: false, monthShaSitting: false, sittingFlags: [], facingFlags: [] }
    }]
  });
  let result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: sample });
  equal(result.points, { base: 1, solar: 2, day: 1, hour: 1 }, "five-star score");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.hours[0].direction.yearShaSitting = true;
    data.hours[0].direction.monthShaSitting = true;
    data.hours[0].direction.facingFlags = ["歲破"];
    return data;
  } });
  equal(result.warnings, ["年三煞方臨坐山", "月三煞方臨坐山（避用提示）", "太歲或歲破臨坐山／向首"],
    "direction cautions remain visible without generic review reminders");
  result = search.evaluateDate("2027-07-11", "丁", [natal, rules.natalProfile("丁卯")], { loadAlmanac: sample });
  equal(result.points.day, 0, "day point requires a benefit for every resident");
  result = search.evaluateDate("2027-07-11", "丁", [natal, rules.natalProfile("乙酉")], { loadAlmanac: sample });
  equal(result.excluded, "noHours", "a single resident's day clash excludes the date");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.hours[0].ji = ["入宅"];
    return data;
  } });
  equal(result.excluded, "noHours", "explicitly forbidden hour excluded");
  const withoutHourMoveIn = () => {
    const data = sample();
    data.hours[0].yi = ["嫁娶"];
    return data;
  };
  result = search.evaluateDate("2027-07-11", "丁", [natal, rules.natalProfile("乙丑")], { loadAlmanac: withoutHourMoveIn });
  equal([result.hours[0].eligible, result.hours[0].eligibleByBenefits, result.hours[0].reasons],
    [true, true, []], "one resident with two benefits allows an otherwise eligible hour");
  equal(result.hours[0].matches.map((match) => match.benefits.length), [2, 1],
    "other residents need not have two benefits");
  result = search.evaluateDate("2027-07-11", "丁", [rules.natalProfile("乙丑"), rules.natalProfile("乙丑")],
    { loadAlmanac: withoutHourMoveIn });
  equal([result.excluded, result.hours[0].eligibleByBenefits], ["noHours", false],
    "one benefit for each of two residents cannot be combined");
  for (const pillar of ["丙寅", "丁卯"]) {
    result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
      const data = withoutHourMoveIn();
      data.hours[0].pillar = pillar;
      return data;
    } });
    equal([result.excluded, result.hours[0].eligibleByBenefits, result.hours[0].reasons],
      ["noHours", false, ["時宜未列入宅"]], "fewer than two benefits cannot waive the hour requirement");
  }
  for (const [field, value] of [["dayYi", ["嫁娶"]], ["dayJi", ["移徙"]], ["ji", ["入宅"]], ["luck", "凶"]]) {
    result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
      const data = withoutHourMoveIn();
      data.hours[0][field] = value;
      return data;
    } });
    equal([result.excluded, result.hours[0].eligibleByBenefits, result.hours[0].reasons.includes("時宜未列入宅")],
      ["noHours", false, true], `other exclusion (${field}) cannot be waived`);
  }
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = withoutHourMoveIn();
    data.hours[0].direction.monthStar = 5;
    return data;
  } });
  equal([result.excluded, result.hours[0].eligibleByBenefits], ["noHours", false],
    "monthly five yellow cannot be waived");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: sample });
  equal(result.hours[0].eligibleByBenefits, false, "ordinary passing hour does not use the exception");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.hours[0].dayYi = ["嫁娶"];
    return data;
  } });
  equal([result.excluded, result.hours[0].reasons.includes("日宜未列入宅")], ["noHours", true],
    "day without explicit move-in approval is excluded even when the hour permits it");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.hours.push({ ...data.hours[0], from: "11:00", to: "13:00", dayYi: ["餘事勿取"] });
    return data;
  } });
  equal(result.hours.map((hour) => hour.eligible), [true, false],
    "daily approval is checked separately for each interval");
  equal(result.bestHour.dayYi.includes("入宅"), true, "best interval has daily move-in approval");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.hours[0].direction.monthStar = 5;
    return data;
  } });
  equal(result.excluded, "noHours", "monthly five yellow excluded");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.hours[0].year = "乙丑";
    return data;
  } });
  equal(result.excluded, "noHours", "complete four-pillar blade combination excluded");
  equal(result.hours[0].combinations[0].bladeHits, [{ branch: "丑", pillars: ["年"] }, { branch: "未", pillars: ["月"] }], "record matching pillar positions");
  result = search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    const blocked = { ...data.hours[0], from: "11:00", to: "12:00", dayJi: ["移徙"] };
    data.hours.push(blocked);
    return data;
  } });
  equal(result.hours.map((hour) => hour.eligible), [true, false], "one forbidden section does not reject another");
  result = search.evaluateDate("2027-02-01", "丁", [natal], { loadAlmanac: () => {
    const data = sample();
    data.pillar = rules.dayInfo("2027-02-01").pillar;
    data.hours[0].dayPillar = data.pillar;
    return data;
  } });
  equal(result.windows.length, 0, "no solar match is not automatically excluded");
  if (!result.excluded) equal(result.points.solar, 0, "no solar match earns no points");
  fails(() => search.evaluateDate("2027-07-11", "丁", [natal], { loadAlmanac: () => ({ ...sample(), pillar: "甲子" }) }), "conflicting day pillars fail explicitly");

  const found = search.search({ sitting: "丁", facing: "癸", birthDates: ["1979-05-01"], startDate: "2026-12-17" });
  equal([found.startDate, found.endDate], ["2026-12-17", "2027-12-17"], "today through today plus 365 days");
  equal(found.candidates.length + found.excluded.noHours, 366, "all inclusive dates accounted for");
  equal(found.candidates.some((candidate) => candidate.date === found.endDate)
    || found.excludedDates.some((date) => date.date === found.endDate), true, "end date is evaluated");
  equal(found.candidates.some((candidate) => !candidate.windows.length), true, "real candidates include dates outside solar windows");
  equal(found.candidates.every((candidate) => candidate.stars >= 1 && candidate.stars <= 5 && candidate.hours.some((hour) => hour.eligible)), true, "scores and screened intervals");
  equal(found.candidates.length > 0 && found.candidates.every((candidate) =>
    candidate.hours.filter((hour) => hour.eligible).every((hour) => hour.dayYi.includes("入宅")
      && (hour.yi.includes("入宅") || (hour.eligibleByBenefits && hour.matches.some((match) => match.benefits.length >= 2))))),
  true, "eligible real intervals meet daily approval and hourly approval or the benefit exception");
  equal(found.candidates.every((candidate, i, all) => !i || all[i - 1].stars > candidate.stars
    || (all[i - 1].stars === candidate.stars && all[i - 1].date < candidate.date)), true, "rank then chronological ordering");
  print(`${count} search checks passed`);
})();
