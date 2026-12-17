(function (root) {
  "use strict";

  const STEMS = [..."甲乙丙丁戊己庚辛壬癸"];
  const BRANCHES = [..."子丑寅卯辰巳午未申酉戌亥"];
  const MOUNTAINS = [..."子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬"];
  const PALACES = [..."坎艮震巽離坤兌乾"];
  const FLIGHT = [..."中乾兌艮離坎坤震巽"];
  const COLORS = [..."白黑碧綠黃白赤白紫"];
  const MANSIONS = [..."角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫"];
  const OFFICERS = [..."建除滿平定執破危成收開閉"];
  const NAYIN = "海中金,爐中火,大林木,路旁土,劍鋒金,山頭火,澗下水,城頭土,白蠟金,楊柳木,泉中水,屋上土,霹靂火,松柏木,長流水,沙中金,山下火,平地木,壁上土,金箔金,覆燈火,天河水,大驛土,釵釧金,桑柘木,大溪水,沙中土,天上火,石榴木,大海水".split(",");
  const GROUPS = [
    { branches: "申子辰", sha: "巳午未", direction: "南", axis: "東西", horse: "寅", killing: "未", moxa: "卯" },
    { branches: "寅午戌", sha: "亥子丑", direction: "北", axis: "東西", horse: "申", killing: "丑", moxa: "酉" },
    { branches: "巳酉丑", sha: "寅卯辰", direction: "東", axis: "南北", horse: "亥", killing: "辰", moxa: "子" },
    { branches: "亥卯未", sha: "申酉戌", direction: "西", axis: "南北", horse: "巳", killing: "戌", moxa: "午" }
  ];
  const SOLAR = [
    [121,203], [106,120], [1222,105], [1207,1221], [1123,1206], [1107,1122],
    [1024,1106], [1008,1023], [923,1007], [908,922], [824,907], [808,823],
    [723,807], [707,722], [622,706], [606,621], [521,605], [506,520],
    [421,505], [405,420], [321,404], [306,320], [219,305], [204,218]
  ];
  const NOBLES = ["丑未", "子申", "亥酉", "亥酉", "丑未", "子申", "丑未", "寅午", "卯巳", "卯巳"];
  const GROWTH = [..."亥午寅酉寅酉巳子申卯"];
  const SALARY = [..."寅卯巳午巳午申酉亥子"];
  const COMBINE = { 子: "丑", 丑: "子", 寅: "亥", 亥: "寅", 卯: "戌", 戌: "卯", 辰: "酉", 酉: "辰", 巳: "申", 申: "巳", 午: "未", 未: "午" };
  const PUNISH = { 子: "卯", 卯: "子", 丑: "戌", 戌: "丑未", 未: "戌", 寅: "巳", 巳: "寅申", 申: "巳", 辰: "辰", 午: "午", 酉: "酉", 亥: "亥" };
  const RETURN_KILL = { 辰: "巳酉丑", 戌: "亥卯未", 丑: "寅午戌", 未: "申子辰" };
  const BLADES = ["卯酉", "辰戌", "子午", "丑未", "子午", "丑未", "卯酉", "辰戌", "子午", "丑未"];
  const YANG = "乾甲坤乙子癸申辰午壬寅戌";
  const FOUR_CORNERS = [
    { branches: "亥子丑", flags: ["乾", "巽", "艮", "坤"] },
    { branches: "寅卯辰", flags: ["艮", "坤", "巽", "乾"] },
    { branches: "巳午未", flags: ["巽", "乾", "坤", "艮"] },
    { branches: "申酉戌", flags: ["坤", "艮", "乾", "巽"] }
  ];
  const mod = (x, n) => ((x % n) + n) % n;
  const pillar = (n) => STEMS[mod(n, 10)] + BRANCHES[mod(n, 12)];
  const groupFor = (branch) => GROUPS.find((group) => group.branches.includes(branch));
  const pillars = Array.from({ length: 60 }, (_, i) => pillar(i));

  function palaceForMountain(mountain) {
    const index = MOUNTAINS.indexOf(mountain);
    if (index < 0) throw new Error("請選擇有效坐山。");
    return PALACES[Math.floor(mod(index + 1, 24) / 3)];
  }

  function palaceStar(center, palace) {
    const index = FLIGHT.indexOf(palace);
    if (!Number.isInteger(center) || center < 1 || center > 9 || index < 0) {
      throw new Error("九宮星數或宮位無效。");
    }
    return 1 + mod(center - 1 + index, 9);
  }

  function officerFor(dayPillar, monthPillar) {
    if (!pillars.includes(dayPillar) || !pillars.includes(monthPillar)) throw new Error("日柱或月柱無效。");
    return OFFICERS[mod(BRANCHES.indexOf(dayPillar[1]) - BRANCHES.indexOf(monthPillar[1]), 12)];
  }

  function shaFor(branch) {
    const group = groupFor(branch);
    if (!group) throw new Error("三煞地支無效。");
    return { direction: group.direction, branches: group.sha };
  }

  function parseDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) throw new Error("請輸入有效的公曆日期。");
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    if (year < 1900 || year > 2200) throw new Error("日期只接受 1900 至 2200 年。");
    const time = Date.UTC(year, month - 1, day);
    const date = new Date(time);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      throw new Error("請輸入有效的公曆日期。");
    }
    return { year, month, day, time, mmdd: month * 100 + day };
  }

  function dayInfo(value) {
    const date = parseDate(value);
    const days = (date.time - Date.UTC(2027, 11, 1)) / 86400000;
    const n = mod(50 + days, 60);
    const branch = BRANCHES[mod(n, 12)];
    const sections = [];
    if (value >= "2027-12-01" && value <= "2027-12-15") {
      const monthBranches = value === "2027-12-07"
        ? [["大雪前（16:38 前）", "亥"], ["大雪後（16:38 起）", "子"]]
        : [["全日", value < "2027-12-07" ? "亥" : "子"]];
      for (const [label, monthBranch] of monthBranches) {
        const offset = mod(BRANCHES.indexOf(branch) - BRANCHES.indexOf(monthBranch), 12);
        sections.push({ label, monthBranch, officer: OFFICERS[offset], monthBreak: offset === 6 });
      }
    }
    let dailyStar = null;
    if (value >= "2027-12-01" && value <= "2027-12-15") {
      const star = value < "2027-12-11" ? 1 + mod(-days, 9) : 1 + mod(5 - (days - 10), 9);
      dailyStar = `${star}${COLORS[star - 1]}`;
    }
    return {
      ...date, pillar: pillar(n), nayin: NAYIN[Math.floor(n / 2)],
      weekday: "一二三四五六日"[mod(2 + days, 7)],
      mansion: MANSIONS[mod(20 + days, 28)],
      clash: BRANCHES[mod(BRANCHES.indexOf(branch) + 6, 12)],
      clashAnimal: [..."鼠牛虎兔龍蛇馬羊猴雞狗豬"][mod(BRANCHES.indexOf(branch) + 6, 12)],
      sha: groupFor(branch).direction, sections, dailyStar
    };
  }

  function annualChart(year) {
    if (!Number.isInteger(year) || year < 1899 || year > 2200) throw new Error("有效年份須為 1899 至 2200 的整數。");
    const n = mod(year - 4, 60);
    const stem = STEMS[n % 10], branch = BRANCHES[n % 12];
    const center = 1 + mod(1864 - year, 9);
    const stars = Object.fromEntries(FLIGHT.map((palace, i) => [palace, 1 + mod(center - 1 + i, 9)]));
    const group = groupFor(branch);
    const flags = Object.fromEntries(MOUNTAINS.map((mountain) => [mountain, []]));
    const unplaced = [];
    const add = (mountain, name) => {
      if (Object.hasOwn(flags, mountain)) flags[mountain].push(name);
      else if (mountain === "戊" || mountain === "己") unplaced.push({ target: mountain, name });
      else throw new Error(`無法定位年神 ${name}：${mountain}。`);
    };
    add(branch, "太歲");
    add(BRANCHES[mod(BRANCHES.indexOf(branch) + 6, 12)], "歲破");
    [...group.sha].forEach((item, index) => add(item, ["劫煞", "災煞", "歲煞"][index]));
    const firstStem = mod(2 + 2 * (STEMS.indexOf(stem) % 5), 10);
    const wuOffset = mod(4 - firstStem, 10);
    add(BRANCHES[mod(2 + wuOffset, 12)], "戊都天");
    add(BRANCHES[mod(3 + wuOffset, 12)], "己都天");
    const virtue = ["甲", "庚", "丙", "壬", "戊"][STEMS.indexOf(stem) % 5];
    add(virtue, "歲德");
    add(STEMS[mod(STEMS.indexOf(virtue) + 5, 10)], "歲德合");
    add(SALARY[STEMS.indexOf(stem)], "歲祿");
    add(group.moxa, "灸退");
    add(BRANCHES[mod(BRANCHES.indexOf(branch) + 8, 12)], "年白虎");
    add(group.horse, "歲馬");
    const corners = FOUR_CORNERS.find((item) => item.branches.includes(branch));
    corners.flags.forEach((mountain, index) => add(mountain, ["奏書", "博士", "力士", "蠶室"][index]));
    return {
      year, pillar: pillar(n), center, stars, direction: group.direction, axis: group.axis, unplaced,
      mountains: MOUNTAINS.map((mountain, i) => ({
        mountain, degree: i * 15, palace: PALACES[Math.floor(mod(i + 1, 24) / 3)],
        symbol: YANG.includes(mountain) ? "○" : "●", flags: flags[mountain]
      }))
    };
  }

  function solarWindows(mountain) {
    const index = MOUNTAINS.indexOf(mountain);
    if (index < 0) throw new Error("請選擇有效坐山。");
    return [0, 12, 16, 8].map((offset, i) => {
      const target = mod(index + offset, 24);
      return { kind: ["到山", "到向", "三合照一", "三合照二"][i], mountain: MOUNTAINS[target],
        start: SOLAR[target][0], end: SOLAR[target][1] };
    });
  }

  function solarMatches(mountain, dateValue) {
    const { mmdd } = parseDate(dateValue);
    return solarWindows(mountain).filter(({ start, end }) =>
      start <= end ? mmdd >= start && mmdd <= end : mmdd >= start || mmdd <= end);
  }

  function natalProfile(value) {
    const n = pillars.indexOf(value);
    if (n < 0) throw new Error("請選擇有效本命年柱。");
    const stemIndex = n % 10, branchIndex = n % 12;
    const stem = STEMS[stemIndex], branch = BRANCHES[branchIndex], group = groupFor(branch);
    const prosperity = (index) => BRANCHES[mod(BRANCHES.indexOf(GROWTH[index]) + (index % 2 === 0 ? 4 : -4), 12)];
    const trueKillingBranch = BRANCHES.indexOf(group.killing);
    const monthStem = mod(2 + 2 * (stemIndex % 5) + mod(trueKillingBranch - 2, 12), 10);
    return {
      pillar: value, nayin: NAYIN[Math.floor(n / 2)],
      triad: [...group.branches].filter((item) => item !== branch).join(""), combination: COMBINE[branch],
      noble: NOBLES[stemIndex], growth: GROWTH[stemIndex], prosperity: prosperity(stemIndex),
      salary: SALARY[stemIndex], horse: group.horse,
      incomingNoble: STEMS.filter((_, i) => NOBLES[i].includes(branch)).join(""),
      incomingGrowth: STEMS.filter((_, i) => GROWTH[i] === branch).join(""),
      incomingProsperity: STEMS.filter((_, i) => prosperity(i) === branch).join(""),
      incomingSalary: STEMS.filter((_, i) => SALARY[i] === branch).join(""),
      incomingHorse: BRANCHES.filter((item) => groupFor(item).horse === branch).join(""),
      clash: BRANCHES[mod(branchIndex + 6, 12)], killing: group.killing,
      trueKilling: STEMS[monthStem] + group.killing,
      punishment: PUNISH[branch], returnKilling: RETURN_KILL[branch] || "", blades: BLADES[stemIndex]
    };
  }

  function compareNatal(profile, otherPillar, scope = "day") {
    if (!pillars.includes(otherPillar)) throw new Error("請輸入有效干支。");
    if (scope !== "day" && scope !== "hour") throw new Error("作用柱須為日柱或時柱。");
    const [stem, branch] = [...otherPillar];
    const natalBranch = [...profile.pillar][1];
    const benefits = [];
    const cautions = [];
    for (const [label, condition] of [
      ["三合", profile.triad.includes(branch)], ["六合", profile.combination === branch],
      ["堆貴", profile.noble.includes(branch)], ["進貴", profile.incomingNoble.includes(stem)],
      ["堆長生", profile.growth === branch], ["進長生", profile.incomingGrowth.includes(stem)],
      ["堆旺", profile.prosperity === branch], ["進旺", profile.incomingProsperity.includes(stem)],
      ["堆祿", profile.salary === branch], ["進祿", profile.incomingSalary.includes(stem)],
      ["堆馬", profile.horse === branch], ["進馬", groupFor(branch).horse === natalBranch]
    ]) if (condition) benefits.push(label);
    if (profile.clash === branch) cautions.push("本命相沖");
    if (profile.killing === branch) cautions.push(profile.trueKilling === otherPillar ? "真三殺" : "本命三殺");
    if (scope === "day" && profile.punishment.includes(branch)) cautions.push("本命三刑");
    return { benefits, cautions };
  }

  function combinedNatal(profile, fourPillars) {
    if (!Array.isArray(fourPillars) || fourPillars.length !== 4
        || fourPillars.some((value) => value && !pillars.includes(value))) {
      throw new Error("請輸入有效的年、月、日、時柱。");
    }
    const branches = fourPillars.filter(Boolean).map((value) => [...value][1]);
    const complete = fourPillars.every(Boolean);
    const positions = (targets) => [...targets].map((target) => ({
      branch: target,
      pillars: fourPillars.flatMap((value, index) => value && value[1] === target ? ["年月日時"[index]] : [])
    }));
    const status = (targets) => {
      if (!targets) return "不適用";
      if ([...targets].every((branch) => branches.includes(branch))) return "命中";
      return complete ? "未命中" : "待定（四柱未齊）";
    };
    const dayHour = fourPillars[2] && fourPillars[3]
      ? [...profile.blades].every((branch) => [fourPillars[2][1], fourPillars[3][1]].includes(branch))
      : null;
    return {
      returnKilling: status(profile.returnKilling), blades: status(profile.blades),
      returnKillingHits: positions(profile.returnKilling), bladeHits: positions(profile.blades),
      bladesOnDayHour: dayHour
    };
  }

  root.Tongshu = { STEMS, BRANCHES, MOUNTAINS, pillars, parseDate, dayInfo, annualChart, palaceForMountain, palaceStar, officerFor, shaFor, solarWindows, solarMatches, natalProfile, compareNatal, combinedNatal };
})(globalThis);
