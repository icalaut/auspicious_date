function runTongshuDetailsTests({ renderLiYangDayDetails }) {
  let passed = 0;
  function check(name, condition) {
    if (!condition) throw new Error(name);
    passed += 1;
  }
  const originalIndex = liYangDayIndex;
  try {
    liYangDayIndex = new Map([["2027-02-06", {
      lunar_day_text: "初一", day_ganzhi: "丙辰", nine_star: "八白",
      nayin_element: "土", officer_raw: "滿", mansion: "氐",
      clash_animal: "狗", sha_direction: "南", fetal_god_raw: "占灶",
      book_page: "12", review_status: "draft", detail_coverage: "partial",
      sourceFileName: "example.xlsx", lunarMonthName: "正月", bundledSource: true,
      Directions: [], Activities: [
        { activity: "入宅", judgment: "宜", authority: "通書", condition_raw: "原文條件",
          activity_id: "ACT-1", evidence_raw: "<b>來源原文</b>" },
        { activity: "入宅", judgment: "忌", authority: "憲協", activity_id: "ACT-2" },
        { activity: "動土", judgment: "忌", authority: "憲協" }
      ],
      Hours: [
        { hour_branch: "卯", restriction_raw: "時辰限制" },
        { hour_branch: "子", symbol_raw: "半黑圓", quality: "未提供", restriction_raw: "未提供" },
        { hour_branch: "丑", symbol_raw: "空心圓", quality: "品質原文" },
        { hour_branch: "寅", symbol_raw: "實心圓", quality: "實心圓" },
        { hour_branch: "辰", symbol_raw: "未提供", quality: "未提供" },
        { hour_branch: "巳", symbol_raw: "其他符號", quality: "其他品質" }
      ],
      Markers: [{ marker: "日標記原文", marker_type: "day_marker", condition_raw: "標記條件" },
        ...["天臘之辰", "諸神朝天", "大偷修日", "一龍治水"].map((marker) => ({ marker, marker_type: "day_marker" }))],
      Events: [{ event_name: "日期事件原文", event_type: "eclipse", note_raw: "台灣不見" },
        { event_name: "朔", event_type: "moon_phase", time_raw: "23時57分" }],
      ExtraFields: [{ field_name: "附加原文", value_raw: "保留值" },
        { field_name: "正沖", value_raw: "庚戌8歲的呼甲申4歲甲辰4歲" },
        { field_name: "的呼", value_raw: "甲申4歲甲辰4歲" }],
      Review: [{ issue: "待校對問題", value_raw: "原值" }]
    }]]);
    const card = document.createElement("article");
    renderLiYangDayDetails(card, "2027-02-06");
    const details = card.querySelector(".date-almanac-details");
    check("Details expanded by default", details.open);
    check("Summary identifies filtered date", details.querySelector("summary").textContent.includes("2027-02-06"));
    for (const text of ["初一", "丙辰", "八白", "滿", "氐", "狗", "占灶",
      "原文條件", "時辰限制", "日標記原文", "日期事件原文",
      "附加原文", "非已核准吉時"]) {
      check(`Source detail retained: ${text}`, details.textContent.includes(text));
    }
    check("Introductory OCR paragraph removed", !details.textContent.includes("以下為通書 OCR 擷取原文"));
    check("Introductory source paragraph removed", !details.querySelector(".tongshu-source"));
    check("Long source description removed", !details.textContent.includes("原書書名／版次：未核實"));
    for (const text of ["來源類別", "定位：", "提取：", "draft", "partial", "待覆核問題", "查看來源原文"]) {
      check(`Source/review label removed: ${text}`, !details.textContent.includes(text));
    }
    check("Lunar month included", details.querySelector(".tongshu-facts").textContent.includes("正月 初一"));
    check("Missing basic fields explicit", details.querySelector(".tongshu-facts").textContent.includes("未提供"));
    check("Record IDs hidden", !details.textContent.includes("ACT-1"));
    check("Conflicting judgments retained", [...details.querySelectorAll(".tongshu-activities section")]
      .filter((section) => section.textContent.includes("入宅")).length === 2);
    check("Activity headings simplified and ordered", [...details.querySelectorAll(".tongshu-activities section > strong")]
      .map((heading) => heading.textContent).join("／") === "宜／忌");
    check("Activity item prefix removed", !details.querySelector(".tongshu-activities").textContent.includes("項目："));
    check("Activity names retained", [...details.querySelectorAll(".tongshu-activities li")]
      .map((item) => item.firstChild.textContent).join("／") === "入宅；條件：原文條件／入宅／動土");
    check("Hour details in table", details.querySelector(".tongshu-hours tbody").textContent.includes("時辰限制"));
    check("Source evidence hidden", !details.textContent.includes("<b>來源原文</b>"));
    check("Hour source column removed", details.querySelectorAll(".tongshu-hours th").length === 4);
    const hours = details.querySelectorAll(".tongshu-hours tbody tr");
    check("Missing symbol cell empty", hours[0].cells[1].textContent === "");
    check("Half circle drawn", hours[1].cells[1].querySelector(".half").getAttribute("aria-label") === "半黑圓");
    check("Literal missing restriction empty", hours[1].cells[3].textContent === "");
    check("Hollow circle drawn", Boolean(hours[2].cells[1].querySelector(".hollow")));
    check("Quality text preserved", hours[2].cells[1].textContent === "品質原文");
    check("Absent restriction empty", hours[2].cells[3].textContent === "");
    check("Solid circle drawn", Boolean(hours[3].cells[1].querySelector(".solid")));
    check("Duplicate symbol label not repeated", hours[3].cells[1].textContent === "");
    check("Literal missing symbol and quality empty", hours[4].cells[1].textContent === "");
    check("Unknown symbol preserved as text", hours[5].cells[1].textContent === "其他符號／其他品質");
    check("Stored review data preserved", liYangDayIndex.get("2027-02-06").Review.length === 1);
    const secondarySections = [...details.querySelectorAll("details")];
    const markers = secondarySections.find((panel) => panel.querySelector("summary").textContent.startsWith("日標記"));
    const events = secondarySections.find((panel) => panel.querySelector("summary").textContent.startsWith("日期事件"));
    check("Day markers describe special days", markers.textContent.includes("當天屬於什麼特殊日子"));
    check("Marker names and conditions retained", [...markers.querySelectorAll("li")].map((item) => item.textContent)
      .join("／") === "日標記原文；條件：標記條件／天臘之辰／諸神朝天／大偷修日／一龍治水");
    check("Events describe recorded occurrences", events.textContent.includes("通書記載的當天事件"));
    check("Event names, times and notes retained", [...events.querySelectorAll("li")].map((item) => item.textContent)
      .join("／") === "日期事件原文；備註：台灣不見／朔；時間：23時57分");
    check("Internal marker and event categories hidden", !["day_marker", "eclipse", "moon_phase"]
      .some((text) => details.textContent.includes(text)));
    const extra = secondarySections.find((panel) => panel.querySelector("summary").textContent.startsWith("逐日附加欄位"));
    check("Clash label explains source year and age", extra.textContent.includes("正沖（相沖的干支年份及年齡）：庚戌8歲"));
    check("Di hu retains original term", extra.textContent.includes("的呼（原文）：甲申4歲甲辰4歲"));
    check("Overlapping di hu displayed once", extra.querySelectorAll("li").length === 3);
    check("Clash no longer includes di hu", extra.querySelectorAll("li")[1].textContent === "正沖（相沖的干支年份及年齡）：庚戌8歲");
    check("Stored source unchanged", liYangDayIndex.get("2027-02-06").ExtraFields[1].value_raw === "庚戌8歲的呼甲申4歲甲辰4歲");
    const embeddedOnly = [{ field_name: "正沖", value_raw: "壬子人56歲的呼辛未人37歲" }];
    const split = tongshuExtraFieldDisplayRows(embeddedOnly);
    check("Embedded di hu without separate record retained", split.length === 2 &&
      split[0].value_raw === "壬子人56歲" && split[1].field_name === "的呼" && split[1].value_raw === "辛未人37歲");
    const differing = tongshuExtraFieldDisplayRows([...embeddedOnly, { field_name: "的呼", value_raw: "不同原文" }]);
    check("Different di hu source values both retained", differing.length === 3 && differing[2].value_raw === "不同原文");
    for (const value of ["辛亥人7歲", "的呼辛未人37歲", "壬子人56歲的呼"]) {
      check(`Unsplit or incomplete source retained: ${value}`,
        tongshuExtraFieldDisplayRows([{ field_name: "正沖", value_raw: value }])[0].value_raw === value);
    }
    check("Other source fields unchanged", tongshuExtraFieldDisplayRows([{ field_name: "其他", value_raw: "原文的呼保留" }])[0].value_raw === "原文的呼保留");
    check("Secondary sections can be expanded", details.querySelectorAll("details").length > 0);
    const buttons = details.querySelectorAll(".tongshu-controls button");
    buttons[0].click();
    check("Expand all works", [...details.querySelectorAll("details")].every((panel) => panel.open));
    buttons[1].click();
    check("Collapse secondary works", [...details.querySelectorAll("details")].every((panel) => !panel.open));
    check("Main daily panel stays visible", details.open);
    const missingCard = document.createElement("article");
    renderLiYangDayDetails(missingCard, "2027-01-01");
    check("Missing date has explicit notice", missingCard.textContent.includes("尚無已載入"));
    check("Missing date does not use another day's facts", !missingCard.textContent.includes("丙辰"));
    check("Missing date panel expanded", missingCard.querySelector("details").open);
    for (const render of [renderDateSearchResults, renderPositionCourseSearchResults, renderDiagonalAlmanacResults]) {
      check("All filtered-result paths include details", render.toString().includes("renderLiYangDayDetails"));
      check("All filtered-result paths use descending dates", render.toString().includes("candidatesByDescendingDate"));
    }
    const candidates = [
      { dateKey: "2027-02-06", solarRank: 1 },
      { dateKey: "2028-01-01", solarRank: 4 },
      { dateKey: "2027-12-31", solarRank: 2 }
    ];
    const descending = candidatesByDescendingDate(candidates);
    check("Newest dates first regardless of solar rank", descending.map((item) => item.dateKey).join("/") === "2028-01-01/2027-12-31/2027-02-06");
    check("Source order and candidate objects preserved", candidates[0].dateKey === "2027-02-06" && descending[2] === candidates[0]);
    check("Empty date results remain empty", candidatesByDescendingDate([]).length === 0);
  } finally {
    liYangDayIndex = originalIndex;
  }
  return { passed };
}
