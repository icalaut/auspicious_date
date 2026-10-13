function runDiagonalAlmanacTests({ filterAlmanacNatalCourses, isDiagonalHouseFacing,
  dayPillarForDate, BIRTH_CHART_COLUMNS, courseHourPillar, solarTermMoment }) {
  let passed = 0;
  function check(name, condition) {
    if (!condition) throw new Error(name);
    passed += 1;
  }
  const date = "2027-02-08";
  const dayPillar = dayPillarForDate(2027, 2, 8);
  const row = BIRTH_CHART_COLUMNS.map((column) => ["相沖", "三殺", "三刑"].includes(column) ? "亥" : "");
  row[0] = "甲子";
  const people = [{ index: 0, yearPillar: "甲子", natalRow: row }];
  const day = { gregorian_date: date, day_ganzhi: dayPillar, review_status: "confirmed", book_page: "100" };
  const run = (days = [day], owners = people) => filterAlmanacNatalCourses(days, owners);
  const result = run().accepted[0];
  check("Read original day pillar", result.dayPillar === day.day_ganzhi);
  check("Exactly twelve hours audited", result.hours.length === 12);
  check("Ordered entire day", result.hours.map((hour) => hour.branch).join("") === "子丑寅卯辰巳午未申酉戌亥");
  for (const hour of result.hours) {
    check(`${hour.branch} complete hour pillar`, hour.hourPillar.length === 2
      && hour.hourPillar === courseHourPillar(dayPillar, hour.branch));
    check(`${hour.branch} all people audited`, hour.ownerMatches.length === people.length);
  }
  check("Day natal taboo checked", run([day], [{ ...people[0], natalRow: row.map((value, i) =>
    BIRTH_CHART_COLUMNS[i] === "相沖" ? dayPillar[1] : value) }]).accepted.length === 0);
  check("Hour taboo checked", !result.hours.find((hour) => hour.branch === "亥").accepted);
  check("Neutral hour kept without requiring benefit", result.hours.find((hour) => hour.branch === "卯").accepted
    && result.hours.find((hour) => hour.branch === "卯").ownerMatches[0].benefits.length === 0);
  const stemBenefit = [...row];
  const hour = result.hours.find((hour) => hour.branch === "卯");
  stemBenefit[BIRTH_CHART_COLUMNS.indexOf("進貴")] = hour.hourPillar[0];
  const benefit = run([day], [{ ...people[0], natalRow: stemBenefit }]).accepted[0].hours.find((hour) => hour.branch === "卯");
  check("Hour stem benefit actually audited", benefit.ownerMatches[0].benefits.some((text) => text.includes(`時干 ${hour.hourPillar[0]}`)));
  const two = run([day], [...people, { ...people[0], index: 1, natalRow: row.map((value, i) =>
    BIRTH_CHART_COLUMNS[i] === "三刑" ? "卯" : value) }]).accepted[0];
  check("All second-person hours audited", two.hours.every((hour) => hour.ownerMatches.length === 2));
  check("Second person hour conflict excludes", !two.hours.find((hour) => hour.branch === "卯").accepted);
  check("Second person named in reason", two.hours.find((hour) => hour.branch === "卯").exclusionReason.includes("第 2 位"));
  const allTaboo = [...row];
  for (const key of ["相沖", "三殺", "三刑"]) allTaboo[BIRTH_CHART_COLUMNS.indexOf(key)] = "子丑寅卯辰巳午未申酉戌亥";
  check("Bad date never proceeds to hour audit", run([day], [{ ...people[0], natalRow: allTaboo }]).excluded[0].hours.length === 0);
  check("Unconfirmed source remains candidate", run([{ ...day, review_status: "draft" }]).accepted[0].warnings.some((text) => text.includes("尚未校對")));
  check("Even confirmed natal pass is not complete authorization", !result.usable);
  check("Pillar mismatch blocked rather than replaced", run([{ ...day, day_ganzhi: "甲子" }]).excluded[0].dayPillar === "甲子");
  check("Missing source pillar blocked", run([{ ...day, day_ganzhi: "" }]).accepted.length === 0);
  check("Invalid sexagenary pair blocked", run([{ ...day, day_ganzhi: "甲丑" }]).accepted.length === 0);
  check("Empty sources explicit error", Boolean(run([]).error));
  check("Missing people explicit error", Boolean(run([day], []).error));
  check("Unresolved people explicit error", Boolean(run([day], [{ error: "missing" }]).error));
  check("Invalid natal blocks rather than crashes", run([day], [{ index: 0, yearPillar: "甲子", natalRow: [] }]).accepted.length === 0);
  check("Duplicate date never silently overwritten", run([day, { ...day }]).counts.duplicate === 1 && run([day, day]).accepted.length === 0);
  check("Invalid date counted", run([day, { ...day, gregorian_date: "2027-02-30" }]).counts.invalid === 1);
  check("Wrong year not used", run([day, { ...day, gregorian_date: "2028-02-08" }]).counts.sourceDays === 1);
  check("Date normalization not invented", run([{ ...day, gregorian_date: "2027/02/08" }]).error);
  for (const mountain of "丑艮寅辰巽巳未坤申戌乾亥") {
    check(`Diagonal ${mountain} gets almanac path`, isDiagonalHouseFacing(`${mountain}山測試向`));
  }
  for (const mountain of "壬子癸甲卯乙丙午丁庚酉辛") {
    check(`Cardinal ${mountain} preserves old path`, !isDiagonalHouseFacing(`${mountain}山測試向`));
  }
  for (const facing of ["", "invalid", "X山Y向"]) check(`Invalid facing ${facing}`, !isDiagonalHouseFacing(facing));
  check("Zi date ambiguity explicit", result.hours[0].warnings.some((text) => text.includes("晚子")));
  check("Zi covers both ends of calendar day", result.hours[0].range.includes("00:00") && result.hours[0].range.includes("23:59"));
  check("Last normal hour ends at 22:59", result.hours[11].range.endsWith("22:59"));
  const lichun = new Date(solarTermMoment(2027, 2).getTime() + 8 * 3600000);
  const boundaryDate = lichun.toISOString().slice(0, 10);
  const boundaryResult = run([{ ...day, gregorian_date: boundaryDate,
    day_ganzhi: dayPillarForDate(...boundaryDate.split("-").map(Number)) }]);
  if (boundaryResult.accepted.length) {
    check("Solar boundary explicitly warned", boundaryResult.accepted[0].hours.some((hour) => hour.warnings.some((text) => text.includes("橫跨節氣"))));
  } else {
    check("Solar boundary conflicting natal rejected before hours", boundaryResult.excluded[0].hours.length === 0);
  }
  check("Input original source unchanged", day.day_ganzhi === dayPillar && !day.hours);
  const sha = (dateKey, degree) => moveInAnnualShaForDate(dateKey, degree);
  check("Pre-Lichun uses previous solar year", sha("2027-01-15", 135).checks[0].solarYear === 2026);
  check("Post-Lichun uses current solar year", sha("2027-02-08", 135).checks[0].solarYear === 2027);
  check("2027 west sha blocks SW boundary", Boolean(sha(date, 225).exclusionReason));
  check("2027 west sha blocks NW boundary", Boolean(sha(date, 315).exclusionReason));
  check("SW outside sha remains eligible", !sha(date, 224.9).exclusionReason);
  check("NW outside sha remains eligible", !sha(date, 315.1).exclusionReason);
  check("SE outside 2027 sha remains eligible", !sha(date, 135).exclusionReason);
  check("NE outside 2027 sha remains eligible", !sha(date, 45).exclusionReason);
  check("Previous year north sha blocks NE boundary", Boolean(sha("2027-01-15", 45).exclusionReason));
  for (const [year, boundaries] of [[2024, [135, 225]], [2025, [45, 135]], [2026, [315, 45]], [2027, [225, 315]]]) {
    for (const degree of boundaries) {
      check(`${year} sha boundary ${degree} blocked`, Boolean(sha(`${year}-06-10`, degree).exclusionReason));
    }
  }
  for (const degree of [NaN, Infinity, -1, 360, undefined]) {
    check(`Invalid measured sitting degree ${degree} blocked`, Boolean(sha(date, degree).error));
  }
  check("Invalid annual sha date blocked", Boolean(sha("2027-02-30", 135).error));
  const boundarySha = sha(boundaryDate, 315);
  check("Lichun day checks both solar years", boundarySha.checks.length === 2);
  check("Lichun overlap never releases blocked whole day", boundarySha.exclusionReason.includes("跨立春"));
  const blocked = filterAlmanacNatalCourses([day], people, 2027, { checkAnnualSha: true, sittingDegree: 315 });
  check("Annual sha blocks before hour audit", blocked.accepted.length === 0 && blocked.excluded[0].hours.length === 0
    && blocked.excluded[0].exclusionReason.includes("不可入宅安香"));
  const natalBlocked = filterAlmanacNatalCourses([day], [{ ...people[0], natalRow: allTaboo }], 2027,
    { checkAnnualSha: true, sittingDegree: 315 });
  check("Natal day check precedes annual sha", !natalBlocked.excluded[0].annualSha);
  const safe = filterAlmanacNatalCourses([day], people, 2027, { checkAnnualSha: true, sittingDegree: 135 });
  check("Safe sitting continues to twelve hour audit", safe.accepted[0].hours.length === 12);
  check("Neutral day retained without benefit requirement", safe.accepted[0].ownerMatches[0].benefits.length === 0);
  const solarDay = { ...day, gregorian_date: "2027-03-10", day_ganzhi: dayPillarForDate(2027, 3, 10) };
  const pipeline = filterDiagonalMoveInCourses([solarDay], people, "乾", 315.1);
  check("Safe diagonal move-in proceeds through all stages", !pipeline.error && pipeline.accepted.length === 1);
  const retained = pipeline.accepted[0];
  check("Solar match retained", retained.solarMatches.length > 0);
  check("Complete original hours retained for audit", retained.hours.length === 12);
  check("Every retained hour avoids sitting five-yellow", retained.hours.filter((hour) => hour.accepted).every((hour) => {
    const chart = calculateEventFlyingStars(retained.dateKey, hour.branch, "乾");
    return chart.cells.find((cell) => cell.palace === chart.sitting).hourStar !== 5;
  }));
  check("Five-yellow rejection visible", retained.hours.some((hour) => hour.exclusionReason?.includes("時五黃")));
  check("Natal taboo hours remain rejected", !retained.hours.find((hour) => hour.branch === "亥").accepted);
  check("Pending approval retained after full filters", !retained.usable && retained.warnings[0].includes("不可取用"));
  check("Input source not mutated by pipeline", !solarDay.hours && !solarDay.annualSha);
  const outOfSolar = filterDiagonalMoveInCourses([day], people, "乾", 315.1);
  check("Out-of-solar date excluded", outOfSolar.accepted.length === 0 && outOfSolar.excluded[0].exclusionReason.includes("太陽"));
  check("Cardinal mountain not routed to diagonal pipeline", Boolean(filterDiagonalMoveInCourses([day], people, "午", 180).error));
  check("Missing measured degree blocks diagonal pipeline", Boolean(filterDiagonalMoveInCourses([day], people, "巽", NaN).error));
  const xun = filterDiagonalMoveInCourses([solarDay], people, "巽", 135);
  check("New Xun solar range continues diagonal pipeline", !xun.error && xun.accepted.length === 1);
  const allBlocked = filterDiagonalMoveInCourses([day], people, "乾", 315);
  check("Fully sha-blocked dates stop without solar/hour work", !allBlocked.error &&
    !allBlocked.accepted.length && allBlocked.excluded[0].hours.length === 0 &&
    allBlocked.excluded[0].exclusionReason.includes("三煞"));
  return { passed };
}
