function runCandidateStarRatingTests({ candidateStarRating, renderCandidateStarRating }) {
  let passed = 0;
  function check(name, condition) {
    if (!condition) throw new Error(name);
    passed += 1;
  }
  const beneficial = { avoid: [], benefits: ["三合"] };
  const neutral = { avoid: [], benefits: [] };
  const retained = { ownerMatches: [beneficial], branch: "卯" };
  const base = { ownerMatches: [neutral], hourRows: [{ keptHours: [retained] }], solarMatches: [] };
  check("Neutral candidate has one base star", candidateStarRating({}).stars === 1);
  check("Beneficial retained hour adds one", candidateStarRating(base).stars === 2);
  check("All favorable matches give five", candidateStarRating({
    ...base, ownerMatches: [beneficial], solarMatches: [{ rank: 1 }]
  }).stars === 5);
  for (const rank of [2, 3, 4]) {
    check(`Solar rank ${rank} gives one point`, candidateStarRating({ solarMatches: [{ rank }] }).stars === 2);
  }
  check("Solar points never stack", candidateStarRating({ solarMatches: [{ rank: 1 }, { rank: 2 }, { rank: 1 }] }).stars === 3);
  check("Unknown solar rank gets no points", candidateStarRating({ solarMatches: [{ rank: 9 }] }).stars === 1);
  check("Missing solar data gets no points", candidateStarRating({ solarMatches: [{ rank: 1 }], solarWarning: "待核" }).stars === 1);
  check("Every person's day must benefit", candidateStarRating({ ownerMatches: [beneficial, neutral] }).dayPoints === 0);
  check("Every person must benefit in the same retained hour", candidateStarRating({
    hourRows: [{ keptHours: [
      { ownerMatches: [beneficial, neutral] }, { ownerMatches: [neutral, beneficial] }
    ] }]
  }).hourPoints === 0);
  check("Excluded hours never increase rating", candidateStarRating({
    hourRows: [{ keptHours: [], excludedHours: [retained] }]
  }).stars === 1);
  check("Avoidance cannot count as a benefit", candidateStarRating({
    ownerMatches: [{ avoid: ["相沖"], benefits: ["三合"] }]
  }).dayPoints === 0);
  check("Errored natal match cannot count", candidateStarRating({
    ownerMatches: [{ ...beneficial, error: "待核" }]
  }).dayPoints === 0);
  check("Diagonal retained hours supported", candidateStarRating({
    hours: [{ ...retained, accepted: true }]
  }).hourPoints === 1);
  check("Diagonal excluded hours ignored", candidateStarRating({
    hours: [{ ...retained, accepted: false }]
  }).hourPoints === 0);
  const pending = { ...base, ownerMatches: [beneficial], solarMatches: [{ rank: 1 }], usable: false, needsReview: true };
  const original = JSON.stringify(pending);
  const panel = renderCandidateStarRating(pending);
  check("Five gold star characters", panel.querySelector(".date-result-rating-stars").textContent === "★★★★★");
  check("Accessible numeric rating", panel.querySelector('[role="img"]').getAttribute("aria-label").includes("5／5"));
  check("Rating is not approval", panel.textContent.includes("不代表已覆核或可取用"));
  check("Pending state is not changed", !pending.usable && pending.needsReview && JSON.stringify(pending) === original);
  check("Unfilled stars shown", renderCandidateStarRating({}).querySelector(".date-result-rating-stars").textContent === "★☆☆☆☆");
  return { passed };
}
