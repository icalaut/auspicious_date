function runEventFlyingStarTests({ calculateEventFlyingStars, renderEventFlyingStars }) {
  let passed = 0;
  function check(name, value) {
    if (!value) throw new Error(name);
    passed += 1;
  }
  check("Invalid date", Boolean(calculateEventFlyingStars("2027-02-30", "卯", "午").error));
  check("Invalid hour", Boolean(calculateEventFlyingStars("2027-12-01", "甲", "午").error));
  check("Invalid mountain", Boolean(calculateEventFlyingStars("2027-12-01", "卯", "").error));
  const winter = calculateEventFlyingStars("2027-02-06", "卯", "午");
  check("UTC8 midpoint", winter.hour === 6);
  check("Winter forward", winter.forward);
  check("South sitting", winter.sitting === "S");
  for (const branch of "子丑寅卯辰巳午未申酉戌亥") {
    const chart = calculateEventFlyingStars("2027-12-01", branch, "午");
    check(`${branch} nine palaces`, chart.cells.length === 9);
    check(`${branch} daily permutation`, new Set(chart.cells.map((cell) => cell.dayStar)).size === 9);
    check(`${branch} hourly permutation`, new Set(chart.cells.map((cell) => cell.hourStar)).size === 9);
    check(`${branch} stars in range`, chart.cells.every((cell) =>
      cell.dayStar >= 1 && cell.dayStar <= 9 && cell.hourStar >= 1 && cell.hourStar <= 9));
  }
  const autumn = calculateEventFlyingStars("2027-12-01", "卯", "午");
  check("Winter before solstice reverse", !autumn.forward);
  // 2027-12-01 甲寅: 霜降 offset 61, day cycle 51 -> 日星一入中;
  // 寅日逆飛子時三入中，卯時九入中。
  check("Independent day center", autumn.cells.find((c) => c.palace === "CENTER").dayStar === 1);
  check("Independent hour center", autumn.cells.find((c) => c.palace === "CENTER").hourStar === 9);
  const rendered = renderEventFlyingStars("2027-12-01", "卯", "午");
  check("Nine rendered cells", rendered.querySelectorAll(".event-stars-cell").length === 9);
  check("Exactly one sitting highlight", rendered.querySelectorAll(".sitting").length === 1);
  check("Chart visible by default", rendered.open);
  check("Zi ambiguity surfaced", renderEventFlyingStars("2027-12-01", "子", "午").textContent.includes("日界待核"));
  check("Error rendered explicitly", renderEventFlyingStars("invalid", "卯", "午").textContent.includes("無效"));
  check("Month stars are permutation", new Set(autumn.cells.map((c) => c.monthStar)).size === 9);
  check("亥月 in 未年 gives 五入中", autumn.cells.find((c) => c.palace === "CENTER").monthStar === 5);
  check("2027 uses correct solar year", autumn.solarYear === 2027);
  check("Early January uses previous solar year", calculateEventFlyingStars("2027-01-01", "卯", "午").solarYear === 2026);
  check("Six layers in each rendered palace", [...rendered.querySelectorAll(".event-stars-layer")].every((layer) => layer.children.length === 6));
  check("Facing highlight shown", rendered.querySelectorAll(".facing").length === 1);
  check("Exactly four specified hour stars highlighted", rendered.querySelectorAll(".hour-star-highlight").length === 4);
  check("Hour-star indicator removed", !rendered.querySelector(".hour-star-badge") &&
    !rendered.textContent.includes("時星 1／6／8／9"));
  for (const [index, cell] of autumn.cells.entries()) {
    const layers = rendered.querySelectorAll(".event-stars-layer")[index];
    for (const [layerIndex, layer] of [...layers.children].entries()) {
      check(`${cell.palace} layer ${layerIndex} highlight rule`,
        layer.classList.contains("hour-star-highlight") === (layerIndex === 3 && [1, 6, 8, 9].includes(cell.hourStar)));
    }
    if ([1, 6, 8, 9].includes(cell.hourStar)) {
      check(`${cell.palace} hour-star text retained`, layers.children[3].textContent === `時 ${cell.hourStar} · ${FLYING_STAR_LABELS[cell.hourStar]}`);
      check(`${cell.palace} highlight is not approval`, layers.children[3].title.includes("不代表已覆核或可取用"));
    }
  }
  const oldPeriod = moveInHousePeriodSelect.value;
  const oldDirection = houseFacingSelect.value;
  try {
    moveInHousePeriodSelect.value = "";
    houseFacingSelect.value = "午山子向";
    check("Missing period explicit", renderEventFlyingStars("2027-12-01", "卯", "午").textContent.includes("請先選擇宅運及住宅坐向。"));
    moveInHousePeriodSelect.value = "九運";
    const house = calculateHouseFlyingStars("九運", "午山子向");
    check("House layers available", !house.error);
    for (const palace of ["CENTER", "N", "S", "E", "W", "NE", "SE", "NW", "SW"]) {
      check(`${palace} house layer range`, [house.mountainStars[palace], house.facingStars[palace]]
        .every((star) => Number.isInteger(star) && star >= 1 && star <= 9));
    }
    const full = renderEventFlyingStars("2027-12-01", "卯", "午");
    const grid = full.querySelector(".event-stars-grid");
    for (let i = 0; i < autumn.cells.length; i += 1) {
      const palace = autumn.cells[i].palace;
      const values = grid.children[i].querySelector(".event-stars-layer").children;
      check(`${palace} mountain matches house`, values[4].textContent.startsWith(`山 ${house.mountainStars[palace]} ·`));
      check(`${palace} facing matches house`, values[5].textContent.startsWith(`向 ${house.facingStars[palace]} ·`));
    }
    const expectedYear = { CENTER: 9, N: 5, NE: 3, E: 7, SE: 8, S: 4, SW: 6, W: 2, NW: 1 };
    for (const cell of autumn.cells) {
      check(`${cell.palace} calculated annual star`, cell.yearStar === expectedYear[cell.palace]);
    }
    const oldAnnualData = annualChartData;
    try {
      annualChartData = { charts: [], chartDirections: [] };
      const withoutUpload = calculateEventFlyingStars("2027-12-01", "卯", "午");
      check("Annual stars do not require uploaded chart", !withoutUpload.error && !withoutUpload.annualWarning);
      check("All nine annual palaces computed without upload", withoutUpload.cells.every((cell) =>
        cell.yearStar === expectedYear[cell.palace]));
      const noUploadRendered = renderEventFlyingStars("2027-12-01", "卯", "午");
      check("No pending annual cells without upload", !noUploadRendered.textContent.includes("年星 待核"));
      check("Annual calculation explained", noUploadRendered.textContent.includes("不依賴年吉否方位圖"));
      check("Hourly search also computes annual star", dateSearchStarsForHour("2027-12-01", "卯", "S").stars[0] === 4);
      annualChartData = {
        charts: [{ id: "incorrect", gregorian_year: 2027, center_star_number: 1 }],
        chartDirections: [{ chart_id: "incorrect", direction_code: "S", star_number: 9, reading_status: "confirmed" }]
      };
      const independent = calculateEventFlyingStars("2027-12-01", "卯", "午");
      check("Uploaded chart cannot override calculated annual stars", independent.cells.every((cell) =>
        cell.yearStar === expectedYear[cell.palace]));
    } finally {
      annualChartData = oldAnnualData;
    }
    const january = calculateEventFlyingStars("2027-01-01", "卯", "午");
    const nextYear = calculateEventFlyingStars("2028-02-10", "卯", "午");
    check("Before Lichun uses 2026 one-white center", january.cells.find((cell) => cell.palace === "CENTER").yearStar === 1);
    check("2028 uses eight-white center", nextYear.solarYear === 2028
      && nextYear.cells.find((cell) => cell.palace === "CENTER").yearStar === 8);
    check("2026 south annual star is five-yellow", january.cells.find((cell) => cell.palace === "S").yearStar === 5);
    check("2028 south annual star is three-jade", nextYear.cells.find((cell) => cell.palace === "S").yearStar === 3);
    for (const chart of [january, autumn, nextYear]) {
      check(`${chart.solarYear} annual permutation`, new Set(chart.cells.map((cell) => cell.yearStar)).size === 9);
    }
    const lichun = solarTermMoment(2027, 2);
    const boundaryDate = new Date(lichun.getTime() + 8 * 3600000).toISOString().slice(0, 10);
    for (const [index, branch] of [..."子丑寅卯辰巳午未申酉戌亥"].entries()) {
      const moment = new Date(`${boundaryDate}T${String(index * 2).padStart(2, "0")}:00:00+08:00`);
      const chart = calculateEventFlyingStars(boundaryDate, branch, "午");
      check(`${branch} annual year switches at Lichun instant`, chart.solarYear === (moment < lichun ? 2026 : 2027));
      check(`${branch} annual center switches at Lichun instant`,
        chart.cells.find((cell) => cell.palace === "CENTER").yearStar === (moment < lichun ? 1 : 9));
    }
    check("Invalid annual palace explicit", Boolean(dateSearchAnnualDirection(2027, "invalid").error));
    check("Invalid annual year explicit", Boolean(dateSearchAnnualDirection(NaN, "S").error));
  } finally {
    moveInHousePeriodSelect.value = oldPeriod;
    houseFacingSelect.value = oldDirection;
  }
  return { passed };
}
