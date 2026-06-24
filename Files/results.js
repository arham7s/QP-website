const ASSESSMENT_KEY = "quantpathAssessment";
const DRAFT_KEY = "quantpathDraftV2";
const storedAssessment = localStorage.getItem(ASSESSMENT_KEY);
const emptyResults = document.querySelector("#emptyResults");
const matchList = document.querySelector("#matchList");
const applicantFacts = document.querySelector("#applicantFacts");
const resultActions = document.querySelector("#resultActions");

const escapeHtml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

const fitLabel = (category) => ({ ambitious: "Ambitious", competitive: "Competitive Fit", strong: "Strong Fit" }[category] || "Ambitious");

const renderEmpty = () => {
  emptyResults.style.display = "grid";
  matchList.style.display = "none";
};

const listItems = (items, fallback) => (items?.length ? items : [fallback])
  .map((item) => `<li>${escapeHtml(item)}</li>`).join("");

const renderResults = (snapshot) => {
  if (snapshot.schemaVersion !== 2) { renderEmpty(); return; }
  emptyResults.style.display = "none";
  matchList.style.display = "grid";

  const applicant = snapshot.applicant || {};
  const ranked = [...(snapshot.assessments || [])].sort((a, b) => b.fitIndex - a.fitIndex);
  const completeness = snapshot.completeness?.score ?? 0;

  document.querySelector("#resultScore").textContent = `${completeness}%`;
  document.querySelector("#resultProfileLine").textContent = `${applicant.name || "Applicant"} · ${applicant.major || "Major not provided"} · ${applicant.targetRole || "Target role not provided"}`;
  document.querySelector("#resultIntro").textContent = `${ranked.length}-program prototype catalog ranked by alignment. No result is a guarantee or calibrated probability.`;
  document.querySelector("#resultReach").textContent = snapshot.mix?.ambitious ?? 0;
  document.querySelector("#resultTarget").textContent = snapshot.mix?.competitive ?? 0;
  document.querySelector("#resultSafety").textContent = snapshot.mix?.strong ?? 0;
  document.querySelector("#provenance").textContent = `${snapshot.methodology?.name || "Prototype heuristic fit model"} · Catalog snapshot: ${snapshot.methodology?.dataDate || "not dated"} · ${snapshot.methodology?.catalogSize || ranked.length} programs`;

  applicantFacts.innerHTML = [
    ["University", applicant.university || "Not provided"],
    ["CGPA", applicant.cgpa ? `${applicant.cgpa} / ${applicant.scale}` : "Not provided"],
    ["GRE Quant", applicant.greQuant || "Not provided"],
    ["Status", applicant.applicantStatus || "Not provided"],
    ["Round", applicant.applicationRound || "Not provided"],
    ["Evidence confidence", completeness >= 80 ? "High" : completeness >= 55 ? "Medium" : "Low"],
  ].map(([term, value]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");

  resultActions.innerHTML = listItems(snapshot.actions, "Review program prerequisites and tailor each application narrative.");

  matchList.innerHTML = ranked.map((program, index) => `
    <li class="match-card">
      <div class="rank-number">${index + 1}</div>
      <div class="match-main">
        <div class="match-head">
          <div><h3>${escapeHtml(program.university)}</h3><p>${escapeHtml(program.name)}</p></div>
          <span class="match-category ${escapeHtml(program.category)}">${fitLabel(program.category)}</span>
        </div>
        <div class="match-metrics">
          <div><strong>${Math.round((program.prereqMatch || 0) * 100)}%</strong><span>Prerequisites documented</span></div>
          <div><strong>${escapeHtml(program.confidence || "Low")}</strong><span>Evidence confidence</span></div>
          <div><strong>${program.missing?.length || 0}</strong><span>Prerequisite gaps</span></div>
        </div>
        <div class="evidence-grid">
          <section><h4>Why it matched</h4><ul>${listItems(program.strengths, "Foundational preparation is present.")}</ul></section>
          <section><h4>Main risks</h4><ul>${listItems(program.risks, "No major documented gap; selectivity still creates uncertainty.")}</ul></section>
          <section><h4>What improves the fit</h4><p>${escapeHtml(program.nextAction)}</p></section>
          <section><h4>Missing information</h4><p>${escapeHtml(snapshot.completeness?.missingInfo?.length ? snapshot.completeness.missingInfo.join(", ") : "No major profile fields are missing.")}</p></section>
        </div>
        <p class="match-note">${fitLabel(program.category)} describes alignment within this limited catalog, not likelihood of admission. Published base rates are intentionally not treated as personal odds.</p>
      </div>
    </li>`).join("");

  document.querySelector("#downloadResults").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "quantpath-results.json"; link.click(); URL.revokeObjectURL(link.href);
  });
  document.querySelector("#deleteResults").addEventListener("click", () => {
    if (!window.confirm("Delete your locally saved profile and results from this browser?")) return;
    localStorage.removeItem(ASSESSMENT_KEY); localStorage.removeItem(DRAFT_KEY); window.location.href = "applicant-profile.html";
  });
};

if (!storedAssessment) renderEmpty();
else { try { renderResults(JSON.parse(storedAssessment)); } catch { renderEmpty(); } }
