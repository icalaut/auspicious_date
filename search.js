(function (root) {
  "use strict";
  const rules = root.Tongshu;
  const MS_PER_DAY = 86400000;
  const moveIn = ["入宅", "移徙"];
  const allForbidden = ["诸事不宜", "諸事不宜"];
  const directionAngle = { 北: 0, 東: 90, 南: 180, 西: 270 };
  const charts = new Map();

  function utc8Today(now = Date.now()) {
    return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  function dateKey(time) { return new Date(time).toISOString().slice(0, 10); }
  function opposite(mountain) {
    const index = rules.MOUNTAINS.indexOf(mountain);
    if (index < 0) throw new Error("請選擇有效的坐山及向首。");
    return rules.MOUNTAINS[(index + 12) % 24];
  }
  function profileForBirth(date, today) {
    const birth = rules.parseDate(date);
    if (birth.time > rules.parseDate(today).time) throw new Error("出生日期不能晚於今天。");
    return rules.natalProfile(rules.pillars[((birth.year - 4) % 60 + 60) % 60]);
  }
  function containsAny(list, values) {
    if (!Array.isArray(list) || !list.length) throw new Error("通書宜忌資料缺失或格式錯誤，無法完成搜尋。");
    return values.some((value) => list.includes(value));
  }
  function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const remainder = seconds % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}${remainder ? `:${String(remainder).padStart(2, "0")}` : ""}`;
  }
  function parseTime(value, label = "可行時間") {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    if (!match) throw new Error(`請輸入有效的${label}（時:分）。`);
    return Number(match[1]) * 3600 + Number(match[2]) * 60;
  }
  function hourPillarFor(dayPillar, branchIndex) {
    const stemIndex = (2 * (rules.STEMS.indexOf(dayPillar[0]) % 5) + branchIndex) % 10;
    return rules.STEMS[stemIndex] + rules.BRANCHES[branchIndex];
  }
  function birthBazi(date, time, ziBoundary, now = Date.now()) {
    const birth = rules.parseDate(date), seconds = parseTime(time, "出生時間");
    if (!["00", "23"].includes(ziBoundary)) throw new Error("請選擇子時換日規則。");
    if (birth.time + seconds * 1000 - 8 * 60 * 60 * 1000 > now) throw new Error("出生日期及時間不能晚於現在。");
    if (!root.Solar) throw new Error("無法載入通書計算套件，請重新載入頁面。");
    const lunar = root.Solar.fromYmdHms(birth.year, birth.month, birth.day,
      Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), 0).getLunar();
    const day = ziBoundary === "23" ? lunar.getDayInGanZhiExact() : lunar.getDayInGanZhiExact2();
    const branchIndex = Math.floor((seconds + 3600) / 7200) % 12;
    return { year: lunar.getYearInGanZhiExact(), month: lunar.getMonthInGanZhiExact(),
      day, hour: hourPillarFor(day, branchIndex) };
  }
  function timeRange(start, end) {
    if (!start && !end) return [0, 86400];
    if (!start || !end) throw new Error("請同時填寫可行時間的開始與結束。");
    const from = parseTime(start), to = parseTime(end);
    if (to <= from) throw new Error("可行時間的結束須晚於開始；跨午夜請分開查詢。");
    return [from, to];
  }
  function houseDirection(sitting, degree) {
    const index = rules.MOUNTAINS.indexOf(sitting);
    if (index < 0) throw new Error("請選擇有效坐山。");
    if (degree === "" || degree === null || degree === undefined) {
      return { angle: index * 15, measured: false, neighbor: null, boundaryDistance: null };
    }
    const angle = Number(degree);
    if (!Number.isFinite(angle) || angle < 0 || angle > 360) throw new Error("坐山角度須介乎 0° 至 360°。");
    const normalized = angle % 360;
    const measuredIndex = Math.floor(((normalized + 7.5) % 360) / 15);
    if (measuredIndex !== index) throw new Error(`坐山角度對應 ${rules.MOUNTAINS[measuredIndex]} 山，與所選坐山不符。`);
    const offset = ((normalized - index * 15 + 540) % 360) - 180;
    const neighbor = rules.MOUNTAINS[(index + (offset >= 0 ? 1 : 23)) % 24];
    return { angle: normalized, measured: true, neighbor, boundaryDistance: 7.5 - Math.abs(offset) };
  }
  function inShaSector(angle, direction) {
    const distance = Math.abs(((angle - directionAngle[direction] + 540) % 360) - 180);
    return distance <= 45;
  }
  function chartFor(year) {
    if (!charts.has(year)) charts.set(year, rules.annualChart(year));
    return charts.get(year);
  }
  function almanac(date, sitting, house, ziBoundary, feasible) {
    if (!root.Solar || !root.LunarUtil) throw new Error("無法載入通書計算套件，請重新載入頁面。");
    const parsed = rules.parseDate(date);
    const solar = (seconds) => root.Solar.fromYmdHms(parsed.year, parsed.month, parsed.day,
      Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60).getLunar();
    const noon = solar(43200), civilDay = rules.dayInfo(date);
    if (noon.getDayInGanZhi() !== civilDay.pillar) throw new Error(`${date} 日柱與通書來源不一致，已停止搜尋。`);
    const boundaries = [0, 3600, 10800, 18000, 25200, 32400, 39600, 46800, 54000, 61200, 68400, 75600, 82800, 86400];
    const terms = [];
    for (const [name, term] of Object.entries(noon.getJieQiTable())) {
      const text = term.toYmdHms();
      if (text.slice(0, 10) !== date) continue;
      const [hour, minute, second] = text.slice(11).split(":").map(Number);
      const at = hour * 3600 + minute * 60 + second;
      if (at > 0 && at < 86400 && solar(at - 1).getMonthInGanZhiExact() !== solar(at).getMonthInGanZhiExact()) {
        boundaries.push(at);
        terms.push({ name, time: formatTime(at) });
      }
    }
    boundaries.push(feasible[0], feasible[1]);
    const cuts = [...new Set(boundaries)].sort((a, b) => a - b);
    const palace = rules.palaceForMountain(sitting);
    const hours = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      const from = cuts[i], to = cuts[i + 1];
      if (from < feasible[0] || to > feasible[1]) continue;
      const lunar = solar(from);
      const nextDay = ziBoundary === "23" && from >= 82800;
      const dayDate = nextDay ? dateKey(parsed.time + MS_PER_DAY) : date;
      const dayPillar = nextDay ? rules.pillars[(rules.pillars.indexOf(civilDay.pillar) + 1) % 60] : civilDay.pillar;
      const branchIndex = Math.floor((from + 3600) / 7200) % 12;
      const hourPillar = hourPillarFor(dayPillar, branchIndex);
      const month = lunar.getMonthInGanZhiExact(), yearPillar = lunar.getYearInGanZhiExact();
      const year = chartFor(parsed.year).pillar === yearPillar ? parsed.year : parsed.year - 1;
      const annual = chartFor(year);
      if (annual.pillar !== yearPillar) throw new Error(`${date} 的年柱無法核對。`);
      const monthCenter = lunar.getMonthNineStar(3).getIndex() + 1;
      const yearSha = rules.shaFor(yearPillar[1]), monthSha = rules.shaFor(month[1]);
      const god = root.LunarUtil.TIAN_SHEN[(branchIndex + root.LunarUtil.ZHI_TIAN_SHEN_OFFSET[dayPillar[1]]) % 12 + 1];
      const luck = root.LunarUtil.TIAN_SHEN_TYPE_LUCK[root.LunarUtil.TIAN_SHEN_TYPE[god]];
      const dayYi = root.LunarUtil.getDayYi(month, dayPillar), dayJi = root.LunarUtil.getDayJi(month, dayPillar);
      const yi = root.LunarUtil.getTimeYi(dayPillar, hourPillar), ji = root.LunarUtil.getTimeJi(dayPillar, hourPillar);
      for (const entries of [dayYi, dayJi, yi, ji]) containsAny(entries, []);
      const annualFlags = (mountain) => annual.mountains.find((item) => item.mountain === mountain).flags
        .filter((flag) => flag === "太歲" || flag === "歲破");
      hours.push({
        from: formatTime(from), to: formatTime(to), dayDate, dayPillar, pillar: hourPillar,
        year: yearPillar, month, officer: rules.officerFor(dayPillar, month), god, luck, yi, ji, dayYi, dayJi,
        direction: {
          palace, yearStar: annual.stars[palace], monthStar: rules.palaceStar(monthCenter, palace),
          yearSha, monthSha,
          yearShaSitting: inShaSector(house.angle, yearSha.direction),
          yearShaFacing: inShaSector((house.angle + 180) % 360, yearSha.direction),
          monthShaSitting: inShaSector(house.angle, monthSha.direction),
          monthShaFacing: inShaSector((house.angle + 180) % 360, monthSha.direction),
          sittingFlags: annualFlags(sitting), facingFlags: annualFlags(opposite(sitting))
        }
      });
    }
    return { pillar: civilDay.pillar, lunarDate: `${noon.getMonthInChinese()}月${noon.getDayInChinese()}`, terms, hours };
  }
  function evaluateDate(date, mountain, profiles, options = {}) {
    const windows = rules.solarMatches(mountain, date);
    const house = options.house || houseDirection(mountain);
    const ziBoundary = options.ziBoundary || "00";
    if (!["00", "23"].includes(ziBoundary)) throw new Error("請選擇子時換日規則。");
    const source = (options.loadAlmanac || almanac)(date, mountain, house, ziBoundary, options.feasible || [0, 86400]);
    const day = rules.dayInfo(date);
    if (source.pillar !== day.pillar) throw new Error(`${date} 日柱與通書來源不一致，已停止搜尋。`);
    const hours = source.hours.map((hour) => {
      const dayMatches = profiles.map((profile) => rules.compareNatal(profile, hour.dayPillar));
      const matches = profiles.map((profile) => rules.compareNatal(profile, hour.pillar, "hour"));
      const combinations = profiles.map((profile) => rules.combinedNatal(profile, [hour.year, hour.month, hour.dayPillar, hour.pillar]));
      const reasons = [];
      if (containsAny(hour.dayJi, [...moveIn, ...allForbidden]) || containsAny(hour.dayYi, allForbidden)) reasons.push("日忌入宅／移徙或諸事不宜");
      if (!containsAny(hour.dayYi, ["入宅"])) reasons.push("日宜未列入宅");
      if (hour.luck !== "吉") reasons.push(`天神${hour.luck}`);
      if (!containsAny(hour.yi, ["入宅"])) reasons.push("時宜未列入宅");
      if (containsAny(hour.ji, [...moveIn, ...allForbidden]) || containsAny(hour.yi, allForbidden)) reasons.push("時忌入宅／移徙或諸事不宜");
      if (dayMatches.some((match) => match.cautions.length)) reasons.push("有住戶日柱避忌");
      if (matches.some((match) => match.cautions.length)) reasons.push("有住戶時柱避忌");
      if (combinations.some((item) => item.returnKilling === "命中" || item.blades === "命中")) reasons.push("有住戶四柱命中回頭貢殺或箭刃全");
      if (hour.direction.monthStar === 5) reasons.push("計算月五黃到坐山宮");
      const eligibleByBenefits = reasons.length === 1 && reasons[0] === "時宜未列入宅"
        && matches.some((match) => match.benefits.length >= 2);
      if (eligibleByBenefits) reasons.pop();
      return { ...hour, dayMatches, matches, combinations, reasons, eligibleByBenefits, eligible: reasons.length === 0 };
    });
    if (!hours.some((hour) => hour.eligible)) return { excluded: "noHours", date, hours, source };
    const solarPoints = windows.some((window) => window.kind === "到山") ? 2 : windows.length ? 1 : 0;
    const candidates = hours.filter((hour) => hour.eligible).map((hour) => {
      const dayPoint = hour.dayMatches.every((match) => match.benefits.length) ? 1 : 0;
      const hourPoint = hour.matches.every((match) => match.benefits.length) ? 1 : 0;
      return { hour, points: { base: 1, solar: solarPoints, day: dayPoint, hour: hourPoint }, stars: 1 + solarPoints + dayPoint + hourPoint };
    }).sort((a, b) => b.stars - a.stars || a.hour.from.localeCompare(b.hour.from));
    const best = candidates[0], warnings = [];
    if (hours.some((hour) => hour.direction.yearShaSitting)) warnings.push("年三煞方臨坐山");
    if (hours.some((hour) => hour.direction.monthShaSitting)) warnings.push("月三煞方臨坐山（避用提示）");
    if (hours.some((hour) => hour.direction.sittingFlags.length || hour.direction.facingFlags.length)) warnings.push("太歲或歲破臨坐山／向首");
    if (hours.some((hour) => !containsAny(hour.dayYi, ["入宅"]))) warnings.push("部分時段的計算日宜未列入宅，已排除");
    return { date, day, windows, source, hours, warnings, residentMatches: best.hour.dayMatches,
      points: best.points, stars: best.stars, bestHour: best.hour };
  }
  function search({ sitting, facing, birthDates, startDate, endDate, today = startDate, ziBoundary = "00", sittingDegree, feasibleStart = "", feasibleEnd = "" }) {
    if (opposite(sitting) !== facing) throw new Error("坐山與向首須為相對的二十四山。");
    const start = rules.parseDate(startDate), house = houseDirection(sitting, sittingDegree);
    const end = endDate ? rules.parseDate(endDate).time : start.time + 365 * MS_PER_DAY;
    const days = (end - start.time) / MS_PER_DAY + 1;
    if (!Number.isInteger(days) || days < 1 || days > 366) throw new Error("日期範圍須為 1 至 366 日，結束日期不得早於開始日期。");
    const feasible = timeRange(feasibleStart, feasibleEnd);
    if (!Array.isArray(birthDates) || !birthDates.length) throw new Error("請填寫至少一位住戶的出生日期。");
    const profiles = birthDates.map((date) => profileForBirth(date, today));
    const candidates = [], excluded = { noHours: 0 }, excludedDates = [];
    for (let i = 0; i < days; i++) {
      const date = dateKey(start.time + i * MS_PER_DAY);
      const result = evaluateDate(date, sitting, profiles, { house, ziBoundary, feasible });
      if (result.excluded) {
        excluded.noHours++;
        excludedDates.push({ date, reasons: [...new Set(result.hours.flatMap((hour) => hour.reasons))] });
      } else candidates.push(result);
    }
    candidates.sort((a, b) => b.stars - a.stars || a.date.localeCompare(b.date));
    return { startDate, endDate: dateKey(end), profiles, candidates, excluded, excludedDates, house };
  }
  root.MoveInSearch = { utc8Today, opposite, profileForBirth, birthBazi, houseDirection, timeRange, almanac, evaluateDate, search };
})(globalThis);
