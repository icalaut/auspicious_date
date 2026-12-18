(function () {
  "use strict";
  const rules = window.Tongshu;
  const $ = (id) => document.getElementById(id);

  function option(select, value, text = value) {
    const element = document.createElement("option");
    element.value = value;
    element.textContent = text;
    select.append(element);
  }
  rules.pillars.forEach((value) => option($("natal"), value));
  rules.MOUNTAINS.forEach((value) => option($("mountain"), value));

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function heading(parent, text) { parent.append(element("h3", text)); }
  function note(parent, text, className = "muted") { parent.append(element("p", text, className)); }
  function grid(parent, entries) {
    const container = element("div", undefined, "grid");
    for (const [label, value] of entries) {
      const item = element("div", undefined, "item");
      item.append(element("span", label), element("strong", value || "無"));
      container.append(item);
    }
    parent.append(container);
  }
  function table(parent, headers, rows) {
    const wrapper = element("div", undefined, "table-wrap");
    const tableElement = element("table");
    const head = element("thead"), headRow = element("tr"), body = element("tbody");
    headers.forEach((text) => {
      const cell = element("th", text);
      cell.scope = "col";
      headRow.append(cell);
    });
    head.append(headRow);
    rows.forEach((row) => {
      const tr = element("tr");
      row.forEach((value) => tr.append(element("td", String(value || "—"))));
      body.append(tr);
    });
    tableElement.append(head, body);
    wrapper.append(tableElement);
    parent.append(wrapper);
  }
  function facts(parent, entries) {
    const listElement = element("dl", undefined, "slot-facts");
    for (const [label, value] of entries) {
      const row = element("div");
      row.append(element("dt", label), element("dd", value === "" ? "—" : value));
      listElement.append(row);
    }
    parent.append(listElement);
  }
  function slotSection(parent, title, entries) {
    const section = element("section", undefined, "slot-section");
    section.append(element("h4", title));
    facts(section, entries);
    parent.append(section);
  }
  function run(formId, resultId, errorId, render) {
    $(formId).addEventListener("submit", (event) => {
      event.preventDefault();
      const result = $(resultId), error = $(errorId);
      result.replaceChildren();
      error.textContent = "";
      try {
        render(result);
      } catch (problem) {
        console.error(problem);
        result.replaceChildren();
        error.textContent = problem instanceof Error ? problem.message : "計算失敗，請檢查輸入。";
      }
    });
  }
  const list = (items) => items.length ? items.join("、") : "未命中";
  const monthDay = (number) => `${String(Math.floor(number / 100)).padStart(2, "0")}-${String(number % 100).padStart(2, "0")}`;

  const search = window.MoveInSearch;
  const today = search.utc8Today();
  $("date").value = today;
  $("solar-date").value = today;
  $("year").value = today.slice(0, 4);
  for (const mountain of rules.MOUNTAINS) {
    option($("search-sitting"), mountain, `${mountain}山`);
    option($("search-facing"), mountain, `${mountain}向`);
  }
  function syncResidents() {
    const count = Number($("resident-count").value);
    if (!Number.isSafeInteger(count) || count < 1) return;
    const container = $("resident-dates");
    while (container.children.length > count) container.lastElementChild.remove();
    while (container.children.length < count) {
      const number = container.children.length + 1;
      const wrapper = element("div", undefined, "resident");
      const label = element("label", `住戶 ${number} 出生日期`);
      const input = element("input");
      input.type = "date";
      input.min = "1900-01-01";
      input.max = search.utc8Today();
      input.addEventListener("focus", () => { input.max = search.utc8Today(); });
      input.required = true;
      label.append(input);
      const timeLabel = element("label", `住戶 ${number} 出生時間（UTC+08:00）`);
      const timeInput = element("input");
      timeInput.type = "time";
      timeInput.required = true;
      timeLabel.append(timeInput);
      const primary = element("label", undefined, "primary-resident");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = number === 1;
      primary.append(checkbox, document.createTextNode("主要福主"));
      wrapper.append(label, timeLabel, primary);
      container.append(wrapper);
    }
  }
  syncResidents();
  function clearSearch() {
    $("search-error").textContent = "";
    $("search-results").replaceChildren();
    $("search-status").textContent = "輸入已變更，請重新查詢。";
  }
  $("search-form").addEventListener("input", clearSearch);
  $("resident-count").addEventListener("change", syncResidents);
  $("search-sitting").addEventListener("change", () => {
    $("search-facing").value = $("search-sitting").value ? search.opposite($("search-sitting").value) : "";
  });
  $("search-facing").addEventListener("change", () => {
    $("search-sitting").value = $("search-facing").value ? search.opposite($("search-facing").value) : "";
  });
  window.MountainCompass.init((direction) => {
    $("search-sitting").value = direction.sitting;
    $("search-facing").value = direction.facing;
    $("sitting-degree").value = String(direction.sittingDegree);
    clearSearch();
  });
  function renderCandidate(parent, candidate) {
    const card = element("details", undefined, "candidate");
    const summary = element("summary");
    summary.append(
      element("span", `${candidate.date} · 星期${candidate.day.weekday}`),
      element("span", `${"★".repeat(candidate.stars)}${"☆".repeat(5 - candidate.stars)} ${candidate.stars} 星`, "stars"),
      element("span", candidate.windows.length ? candidate.windows.map((item) => item.kind).join("、") : "無太陽加分")
    );
    card.append(summary);
    card.addEventListener("toggle", () => {
      if (!card.open || card.dataset.rendered) return;
      card.dataset.rendered = "true";
      renderCandidateDetails(card, candidate);
    });
    parent.append(card);
  }
  function renderCandidateDetails(card, candidate) {
    candidate.warnings.forEach((warning) => note(card, warning, "pending"));
    const p = candidate.points;
    grid(card, [
      ["民用日柱／納音", `${candidate.day.pillar}／${candidate.day.nayin}`],
      ["農曆（計算來源）", candidate.source.lunarDate],
      ["日沖／煞方", `${candidate.day.clash}（${candidate.day.clashAnimal}）／${candidate.day.sha}`],
      ["固定月日太陽窗口", candidate.windows.map((item) => `${item.kind} ${item.mountain}`).join("、") || "未命中"],
      ["最高分初篩時段", `${candidate.bestHour.from} 至 ${candidate.bestHour.to} 前`],
      ["星級明細", `基礎 ${p.base} + 太陽 ${p.solar} + 本命日 ${p.day} + 本命時 ${p.hour} = ${candidate.stars}`]
    ]);
    heading(card, "最高分時段：各住戶日柱比對");
    table(card, ["住戶", "相助", "日柱避忌"], candidate.residentMatches.map((match, index) =>
      [`住戶 ${index + 1}`, list(match.benefits), list(match.cautions)]));
    if (candidate.source.terms.length) {
      note(card, `計算交節：${candidate.source.terms.map((term) => `${term.name} ${term.time}`).join("、")} UTC+08:00。`);
    }
    heading(card, "時段詳情（UTC+08:00）");
    note(card, "時段起點包含、終點不含；展開各時段查看完整資料。");
    const slots = element("div", undefined, "hour-slots");
    candidate.hours.forEach((hour) => renderHourSlot(slots, hour, hour === candidate.bestHour));
    card.append(slots);
    note(card, "年／月三煞以三煞方中心前後 45° 作方向提示；月星取套件月中星順飛。尚未計算日時星、真太陽時及兼山。", "pending");
  }
  function renderHourSlot(parent, hour, isBest) {
    const slot = element("details", undefined, "hour-slot");
    const summary = element("summary", undefined, "slot-summary");
    summary.append(
      element("strong", `${hour.from}–${hour.to}`, "slot-time"),
      element("span", `${hour.pillar}時${isBest ? " · 最高分時段" : ""}`, "slot-pillar"),
      element("span", hour.eligible ? "初篩通過" : "初篩排除",
        hour.eligible ? "slot-status slot-status-review" : "slot-status slot-status-excluded")
    );
    if (hour.eligibleByBenefits) summary.append(element("span", "時宜未列入宅；住戶時相助兩項或以上", "slot-reasons"));
    if (hour.reasons.length) summary.append(element("span", hour.reasons.join("、"), "slot-reasons"));
    slot.append(summary);

    const content = element("div", undefined, "slot-content");
    slotSection(content, "四柱與建除", [
      ["年柱", hour.year], ["月柱", hour.month], ["日柱", hour.dayPillar],
      ["時柱", hour.pillar], ["建除", hour.officer]
    ]);
    const almanac = element("div", undefined, "slot-panels");
    slotSection(almanac, "日宜忌", [
      ["宜", hour.dayYi.join("、")], ["忌", hour.dayJi.join("、")]
    ]);
    slotSection(almanac, "時神及時宜忌", [
      ["時神", `${hour.god}（${hour.luck}）`], ["宜", hour.yi.join("、")], ["忌", hour.ji.join("、")]
    ]);
    content.append(almanac);
    const direction = hour.direction;
    slotSection(content, "坐向及飛星", [
      ["坐山宮", `${direction.palace}宮`],
      ["年星／月星", `${direction.yearStar}／${direction.monthStar}`],
      ["年三煞", `${direction.yearSha.direction}；坐／向 ${direction.yearShaSitting ? "是" : "否"}／${direction.yearShaFacing ? "是" : "否"}`],
      ["月三煞", `${direction.monthSha.direction}；坐／向 ${direction.monthShaSitting ? "是" : "否"}／${direction.monthShaFacing ? "是" : "否"}`],
      ["坐山太歲／歲破", direction.sittingFlags.join("、") || "無"],
      ["向首太歲／歲破", direction.facingFlags.join("、") || "無"]
    ]);
    const positions = (hits) => hits.map((hit) => `${hit.branch}：${hit.pillars.join("、") || "未見"}`).join("、");
    hour.matches.forEach((match, index) => {
      const day = hour.dayMatches[index], combination = hour.combinations[index];
      slotSection(content, `住戶 ${index + 1} 比對與四柱`, [
        ["日相助", list(day.benefits)], ["日避忌", list(day.cautions)],
        ["時相助", list(match.benefits)], ["時避忌", list(match.cautions)],
        ["回頭貢殺", `${combination.returnKilling}（${positions(combination.returnKillingHits) || "不適用"}）`],
        ["箭刃全", `${combination.blades}（${positions(combination.bladeHits)}；日時兩柱${combination.bladesOnDayHour ? "俱全" : "未俱全"}）`]
      ]);
    });
    slot.append(content);
    parent.append(slot);
  }
  $("search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    $("search-error").textContent = "";
    $("search-results").replaceChildren();
    try {
      const fields = [...$("resident-dates").querySelectorAll('input[type="date"]')];
      const times = [...$("resident-dates").querySelectorAll('input[type="time"]')];
      const primary = [...$("resident-dates").querySelectorAll('input[type="checkbox"]')].map((input) => input.checked);
      if (fields.length !== Number($("resident-count").value) || times.length !== fields.length) {
        throw new Error("請確認住戶人數及各住戶出生日期和時間。");
      }
      if (!primary.some(Boolean)) throw new Error("請選擇至少一位主要福主。");
      const now = Date.now(), today = search.utc8Today(now), ziBoundary = $("zi-boundary").value;
      const birthCharts = fields.map((input, index) => search.birthBazi(input.value, times[index].value, ziBoundary, now));
      const result = search.search({
        sitting: $("search-sitting").value,
        facing: $("search-facing").value,
        birthDates: fields.map((input) => input.value),
        startDate: today,
        today,
        ziBoundary,
        sittingDegree: $("sitting-degree").value
      });
      $("search-status").textContent = `${result.startDate} 至 ${result.endDate}：找到 ${result.candidates.length} 個候選。`;
      const output = $("search-results");
      heading(output, "各住戶出生八字（UTC+08:00）");
      grid(output, birthCharts.map((chart, index) => [
        `住戶 ${index + 1}${primary[index] ? "（主要福主）" : ""} · ${fields[index].value} ${times[index].value}`,
        `年柱 ${chart.year}／月柱 ${chart.month}／日柱 ${chart.day}／時柱 ${chart.hour}；篩選本命 ${result.profiles[index].pillar}`
      ]));
      note(output, "出生八字年、月柱按節氣計算，日、時柱依所選子時換日規則；篩選本命仍按公曆出生年計算，出生八字只供參考，不影響篩選。");
      note(output, result.house.measured
        ? `實測坐山 ${result.house.angle}°；最近相鄰山 ${result.house.neighbor}，距界線 ${result.house.boundaryDistance.toFixed(2)}°。未計算兼山。`
        : "未提供實測角度，方向提示按所選坐山中心推算；未計算兼山。", "pending");
      note(output, `計算初篩排除 ${result.excluded.noHours} 日：沒有通過本方案初篩的時段。`);
      if (result.excludedDates.length) {
        const excluded = element("details", undefined, "rules-note");
        excluded.append(element("summary", "查看篩除日期與原因"));
        excluded.addEventListener("toggle", () => {
          if (!excluded.open || excluded.dataset.rendered) return;
          excluded.dataset.rendered = "true";
          table(excluded, ["日期", "時段篩除原因（彙總）"], result.excludedDates.map((item) => [item.date, item.reasons.join("、")]));
        });
        output.append(excluded);
      }
      if (!result.candidates.length) note(output, "所選條件下沒有候選日期；請勿把其他日期視為已通過。", "pending");
      result.candidates.forEach((candidate) => renderCandidate(output, candidate));
    } catch (problem) {
      console.error(problem);
      $("search-status").textContent = "搜尋未完成，沒有產生結果。";
      $("search-error").textContent = problem instanceof Error ? problem.message : "搜尋失敗，請檢查輸入。";
    }
  });

  run("daily-form", "daily-results", "daily-error", (result) => {
    const day = rules.dayInfo($("date").value);
    const natal = rules.natalProfile($("natal").value);
    heading(result, `${$("date").value} · 星期${day.weekday}`);
    grid(result, [
      ["日柱", day.pillar], ["納音", day.nayin], ["二十八宿", day.mansion],
      ["日沖", `${day.clash}（${day.clashAnimal}）`], ["煞方", day.sha], ["日家紫白", day.dailyStar || "資料未提供"]
    ]);
    note(result, "日柱、納音、宿及沖煞由公式推算；宿的印刷後綴、正沖、的呼、胎神、農曆及月相未提供。");
    heading(result, "月建與建除");
    if (day.sections.length) {
      table(result, ["區段（UTC+08:00）", "月建", "建除", "月破"],
        day.sections.map((section) => [section.label, section.monthBranch, section.officer, section.monthBreak ? "是" : "否"]));
    } else {
      note(result, "此日期未提供節氣交接與月建資料，因此沒有建除及月破結果。", "pending");
    }
    heading(result, `本命 ${natal.pillar} · ${natal.nayin}`);
    grid(result, [
      ["三合／六合", `${natal.triad}／${natal.combination}`],
      ["堆貴／進貴", `${natal.noble}／${natal.incomingNoble || "無"}`],
      ["堆長生／進長生", `${natal.growth}／${natal.incomingGrowth || "無"}`],
      ["堆旺／進旺", `${natal.prosperity}／${natal.incomingProsperity || "無"}`],
      ["堆祿／進祿", `${natal.salary}／${natal.incomingSalary || "無"}`],
      ["堆馬／進馬", `${natal.horse}／${natal.incomingHorse || "無"}`],
      ["相沖／三殺／真三殺", `${natal.clash}／${natal.killing}／${natal.trueKilling}`],
      ["本命三刑", natal.punishment], ["回頭貢殺（全）", natal.returnKilling || "不適用"],
      ["箭刃（全）", natal.blades]
    ]);
    const match = rules.compareNatal(natal, day.pillar);
    heading(result, "日柱比對");
    table(result, ["作用柱", "干支", "相助", "避忌"],
      [["日柱", day.pillar, list(match.benefits), list(match.cautions)]]);
    const combined = rules.combinedNatal(natal, ["", "", day.pillar, ""]);
    heading(result, "四柱組合");
    grid(result, [["回頭貢殺", combined.returnKilling], ["箭刃全", combined.blades]]);
    note(result, "此參考只比對日柱；年、月、時柱未提供，四柱組合資料不足時標示待定。本命三刑按日支比對。", "pending");
  });

  run("solar-form", "solar-results", "solar-error", (result) => {
    const mountain = $("mountain").value, date = $("solar-date").value;
    const matches = rules.solarMatches(mountain, date);
    heading(result, matches.length ? `${date}：${matches.map((item) => item.kind).join("、")}` : `${date}：未命中窗口`);
    table(result, ["關係", "山", "開始（月-日）", "結束（月-日）"],
      rules.solarWindows(mountain).map((item) => [item.kind, item.mountain, monthDay(item.start), monthDay(item.end)]));
    note(result, "首尾均含；跨年窗口涵蓋翌年。");
  });

  run("annual-form", "annual-results", "annual-error", (result) => {
    const rawYear = $("year").value;
    if (!/^\d{4}$/.test(rawYear)) throw new Error("請輸入有效的四位數年份。");
    const chart = rules.annualChart(Number(rawYear));
    heading(result, `${chart.pillar}年 · 大利${chart.axis}，不利${chart.direction}方`);
    note(result, "標題僅按三煞方規則生成，並非其他神煞或方位的綜合判語。年柱按公曆年份計算。");
    grid(result, Object.entries(chart.stars).map(([palace, star]) => [`${palace}宮`, `${star}${[..."白黑碧綠黃白赤白紫"][star - 1]}`]));
    heading(result, "二十四山及已具名年神");
    table(result, ["山", "中心角", "宮", "○ 陽／● 陰", "年神"], chart.mountains.map((mountain) =>
      [mountain.mountain, `${mountain.degree}°`, mountain.palace, mountain.symbol, mountain.flags.join("、")]));
    if (chart.unplaced.length) {
      note(result, `未列入二十四山：${chart.unplaced.map((flag) => `${flag.name} ${flag.target}`).join("、")}；戊己未定位。`, "pending");
    }
    note(result, "未提供分金、坐煞／向煞及原刊判語，不作綜合吉凶判斷。", "pending");
  });

  let annualYearManuallySet = false;
  $("year").addEventListener("input", () => {
    annualYearManuallySet = true;
    if ($("year").validity.valid) {
      $("annual-form").requestSubmit();
    } else {
      $("annual-results").replaceChildren();
      $("annual-error").textContent = "請輸入 1900 至 2200 之間的有效年份。";
    }
  });
  $("annual-form").requestSubmit();
  let annualRefreshTimer;
  function refreshAnnualYear() {
    const now = Date.now(), year = search.utc8Today(now).slice(0, 4);
    if (!annualYearManuallySet && $("year").value !== year) {
      $("year").value = year;
      $("annual-form").requestSubmit();
    }
    window.clearTimeout(annualRefreshTimer);
    const day = 86400000, utc8 = now + 8 * 60 * 60 * 1000;
    annualRefreshTimer = window.setTimeout(refreshAnnualYear, day - utc8 % day + 100);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshAnnualYear(); });
  window.addEventListener("focus", refreshAnnualYear);
  refreshAnnualYear();
})();
