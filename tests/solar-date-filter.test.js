function runSolarDateFilterTests({ filterMoveInSolarDates, periods }) {
  let passed = 0;
  function check(name, condition) {
    if (!condition) throw new Error(name);
    passed += 1;
  }
  const date = (monthDay) => ({ dateKey: `2027-${monthDay}`, needsReview: true, hourRows: [{ keptHours: [{ branch: "卯" }] }] });
  const screenshotRows = [
    ["壬", "壬/02-04/02-18", "丙/08-08/08-23", "坤/06-06/06-21", "乙/10-08/10-23"],
    ["子", "子/01-21/02-03", "午/07-23/08-07", "申/05-21/06-05", "辰/09-23/10-07"],
    ["癸", "癸/01-06/01-20", "丁/07-07/07-22", "庚/05-06/05-20", "巽/09-08/09-22"],
    ["丑", "丑/12-22/01-05", "未/06-22/07-06", "酉/04-21/05-05", "巳/08-24/09-07"],
    ["艮", "艮/12-07/12-21", "坤/06-06/06-21", "辛/04-05/04-20", "丙/08-08/08-23"],
    ["寅", "寅/11-23/12-06", "申/05-21/06-05", "戌/03-21/04-04", "午/07-23/08-07"],
    ["甲", "甲/11-07/11-22", "庚/05-06/05-20", "乾/03-06/03-20", "丁/07-07/07-22"],
    ["卯", "卯/10-24/11-06", "酉/04-21/05-05", "亥/02-19/03-05", "未/06-22/07-06"],
    ["乙", "乙/10-08/10-23", "辛/04-05/04-20", "壬/02-04/02-18", "坤/06-06/06-21"],
    ["辰", "辰/09-23/10-07", "戌/03-21/04-04", "子/01-21/02-03", "申/05-21/06-05"],
    ["巽", "巽/09-08/09-22", "乾/03-06/03-20", "癸/01-06/01-20", "庚/05-06/05-20"],
    ["巳", "巳/08-24/09-07", "亥/02-19/03-05", "丑/12-22/01-05", "酉/04-21/05-05"]
  ];
  for (const [mountain, ...expected] of screenshotRows) {
    const entry = periods.find((item) => item.mountain === mountain);
    check(`${mountain} matches all screenshot columns`, Boolean(entry) &&
      ["solarToMountain", "solarToFacing", "triadFirst", "triadSecond"].every((key, index) =>
        [entry[key].mountain, entry[key].startMonthDay, entry[key].endMonthDay].join("/") === expected[index]));
  }
  for (const entry of periods) {
    for (const [index, key] of ["solarToMountain", "solarToFacing", "triadFirst", "triadSecond"].entries()) {
      const p = entry[key];
      for (const day of [p.startMonthDay, p.endMonthDay]) {
        const found = filterMoveInSolarDates([date(day)], entry.mountain);
        check(`${entry.mountain} ${key} ${day} inclusive`, found.accepted.length === 1
          && found.accepted[0].solarMatches.some((m) => m.rank === index + 1));
      }
    }
  }
  const original = [date("03-22"), date("11-25"), date("01-23"), date("07-25"), date("05-01")];
  const before = JSON.stringify(original);
  const sorted = filterMoveInSolarDates(original, "午");
  check("Strict rank order", sorted.accepted.map((r) => r.solarRank).join() === "1,2,3,4");
  check("No match excluded", sorted.excluded.length === 1 && sorted.excluded[0].dateKey === "2027-05-01");
  check("Source never modified", before === JSON.stringify(original));
  check("Accepted hours retained", sorted.accepted.every((r) => r.hourRows[0].keptHours[0].branch === "卯"));
  check("Review status retained", sorted.accepted.every((r) => r.needsReview));
  check("Year crossing December", filterMoveInSolarDates([date("12-31")], "未").accepted[0].solarRank === 2);
  check("Year crossing January", filterMoveInSolarDates([date("01-01")], "未").accepted[0].solarRank === 2);
  check("Outside wrapped range", filterMoveInSolarDates([date("01-06")], "未").accepted.length === 0);
  check("All 24 unique mountains supplied", periods.length === 24 && new Set(periods.map((entry) => entry.mountain)).size === 24);
  check("Missing exact mountain blocked", Boolean(filterMoveInSolarDates(original, "子", periods.filter((entry) => entry.mountain !== "子")).error));
  check("No facing substitution", Boolean(filterMoveInSolarDates(original, "壬", periods.filter((entry) => entry.mountain !== "壬")).error));
  check("Invalid date excluded", filterMoveInSolarDates([{ dateKey: "2027-02-30" }], "午").accepted.length === 0);
  const bing = periods.find((entry) => entry.mountain === "丙");
  const broken = [{ ...bing, solarToMountain: { mountain: "丙", startMonthDay: "02-30", endMonthDay: "03-01" } }];
  check("Invalid source period blocked", Boolean(filterMoveInSolarDates(original, "丙", broken).error));
  const overlap = [{ ...bing, solarToFacing: bing.solarToMountain }];
  const overlapping = filterMoveInSolarDates([date("08-10")], "丙", overlap);
  check("All overlapping hits retained", overlapping.accepted[0].solarMatches.length === 2);
  check("Best overlapping rank chosen", overlapping.accepted[0].solarRank === 1);
  check("Chronological ties", filterMoveInSolarDates([date("08-12"), date("08-10")], "丙").accepted[0].dateKey === "2027-08-10");
  check("Empty input stays empty", filterMoveInSolarDates([], "午").accepted.length === 0);
  return { passed };
}
