const form = document.querySelector("#profileForm");
const scoreRing = document.querySelector("#scoreRing");
const scoreValue = document.querySelector("#scoreValue");
const scoreLabel = document.querySelector("#scoreLabel");
const dimensionList = document.querySelector("#dimensionList");
const actionList = document.querySelector("#actionList");
const universityList = document.querySelector("#universityList");
const copyButton = document.querySelector("#copySummary");
const copyStatus = document.querySelector("#copyStatus");
const completeApplicationButton = document.querySelector("#completeApplication");
const resumeFile = document.querySelector("#resumeFile");
const resumeText = document.querySelector("#resumeText");
const parseResumeButton = document.querySelector("#parseResume");
const clearResumeButton = document.querySelector("#clearResumeText");
const resumeStatus = document.querySelector("#resumeStatus");

const PROGRAMS = [
  {
    name: "Princeton MFin",
    university: "Princeton University",
    acceptanceRate: 0.05,
    avgGpa: 3.9,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_python", "finance"],
  },
  {
    name: "Baruch MFE",
    university: "Baruch College",
    acceptanceRate: 0.04,
    avgGpa: 3.84,
    prereqs: ["calculus", "linear_algebra", "probability", "programming_cpp", "programming_python", "derivatives"],
  },
  {
    name: "Berkeley MFE",
    university: "UC Berkeley",
    acceptanceRate: 0.17,
    avgGpa: 3.8,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_cpp", "finance"],
  },
  {
    name: "CMU MSCF",
    university: "Carnegie Mellon",
    acceptanceRate: 0.17,
    avgGpa: 3.86,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_cpp", "optimization"],
  },
  {
    name: "MIT MFin",
    university: "MIT Sloan",
    acceptanceRate: 0.08,
    avgGpa: 3.8,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "finance", "programming_python"],
  },
  {
    name: "Columbia MSFE",
    university: "Columbia University",
    acceptanceRate: 0.13,
    avgGpa: 3.9,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "optimization", "programming_python"],
  },
  {
    name: "UChicago MSFM",
    university: "University of Chicago",
    acceptanceRate: 0.22,
    avgGpa: 3.8,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "finance", "programming_python"],
  },
  {
    name: "NYU Courant MathFin",
    university: "New York University",
    acceptanceRate: 0.23,
    avgGpa: 3.85,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_python", "optimization"],
  },
  {
    name: "Cornell MFE",
    university: "Cornell University",
    acceptanceRate: 0.21,
    avgGpa: 3.8,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_python", "finance"],
  },
  {
    name: "Columbia MAFN",
    university: "Columbia University",
    acceptanceRate: 0.22,
    avgGpa: 3.8,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_python", "finance"],
  },
  {
    name: "NYU Tandon MFE",
    university: "New York University",
    acceptanceRate: 0.38,
    avgGpa: 3.83,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_python"],
  },
  {
    name: "Georgia Tech QCF",
    university: "Georgia Tech",
    acceptanceRate: 0.3,
    avgGpa: 3.75,
    prereqs: ["calculus", "linear_algebra", "probability", "statistics", "programming_python"],
  },
];

const readNumber = (data, key, fallback = 0) => {
  const value = Number(data.get(key));
  return Number.isFinite(value) ? value : fallback;
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const selectedCategories = (data) => new Set(data.getAll("courseCategory"));

const toGpa4 = (value, scale) => {
  if (scale === 4) return clamp(value, 0, 4);
  if (scale === 100) return clamp((value / 100) * 4, 0, 4);
  return clamp((value / 10) * 4, 0, 4);
};

const gpaToRepoScore = (gpa) => {
  const points = [
    [4.0, 10.0],
    [3.9, 9.5],
    [3.8, 9.0],
    [3.7, 8.5],
    [3.5, 7.5],
    [3.3, 6.5],
    [3.0, 5.0],
    [2.5, 3.0],
    [2.0, 1.0],
  ];

  if (gpa >= 4) return 10;
  if (gpa <= 2) return 1;

  for (let index = 0; index < points.length - 1; index += 1) {
    const [highGpa, highScore] = points[index];
    const [lowGpa, lowScore] = points[index + 1];
    if (gpa >= lowGpa && gpa <= highGpa) {
      const fraction = (gpa - lowGpa) / (highGpa - lowGpa);
      return lowScore + fraction * (highScore - lowScore);
    }
  }

  return 0;
};

const hasMajor = (major, keywords) => {
  const lower = major.toLowerCase();
  return keywords.some((keyword) => lower.includes(keyword));
};

const weightedCategoryScore = (categories, factors, baseScore, bonus = 0) => {
  return factors.reduce((total, factor) => {
    const present = factor.categories.some((category) => categories.has(category));
    return total + factor.weight * (present ? clamp(baseScore + bonus, 0, 10) : 0);
  }, 0);
};

const setField = (name, value) => {
  const field = form.elements[name];
  if (!field || value === undefined || value === null || value === "") return false;
  field.value = value;
  return true;
};

const setSelectByValue = (name, value) => {
  const field = form.elements[name];
  if (!field) return false;
  field.value = String(value);
  return true;
};

const setCategory = (value, checked = true) => {
  const box = form.querySelector(`input[name="courseCategory"][value="${value}"]`);
  if (box) box.checked = checked;
};

const hasAny = (text, patterns) => patterns.some((pattern) => pattern.test(text));

const extractLineValue = (text, patterns) => {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) return match[1].trim().replace(/[|,;]+$/, "");
  }
  return "";
};

const normalizeResumeText = (text) => text.replace(/\r/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

const resumeLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const extractInstitution = (text) => {
  const candidates = resumeLines(text).filter((line) => {
    if (line.length > 150) return false;
    return /\b(university|college|institute|school of|iit|nit|bits|academy)\b/i.test(line);
  });
  const blocked = /experience|intern|employment|certificate|coursework/i;
  const preferred = candidates.find((line) => !blocked.test(line));
  return (preferred || candidates[0] || "")
    .replace(/^(education|institution|university|college)\s*[:\-]\s*/i, "")
    .trim();
};

const extractDegree = (text) => {
  const degreePattern = /\b(B\.?\s?Tech|B\.?E\.?|B\.?Sc\.?|Bachelors?|M\.?\s?Tech|M\.?Sc\.?|Masters?|Ph\.?D\.?)\b/i;
  const line = resumeLines(text).find((candidate) => degreePattern.test(candidate));
  if (!line) return "";
  return line.replace(/\s{2,}/g, " ").slice(0, 140);
};

const extractName = (text) => {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8);
  const blocked = /(resume|curriculum|vitae|email|phone|linkedin|github|portfolio|education|experience)/i;
  return lines.find((line) => line.length <= 48 && /^[a-z .'-]+$/i.test(line) && !blocked.test(line)) || "";
};

const extractGpa = (text) => {
  const cgpa = text.match(/\bC?GPA\s*[:\-]?\s*([0-9](?:\.[0-9]{1,2})?)\s*(?:\/\s*(10|4))?/i);
  if (cgpa) return { value: cgpa[1], scale: cgpa[2] || (Number(cgpa[1]) <= 4 ? "4" : "10") };
  const percent = text.match(/\b(?:percentage|marks)\s*[:\-]?\s*([0-9]{2}(?:\.[0-9])?)\s*%/i);
  if (percent) return { value: percent[1], scale: "100" };
  return null;
};

const inferCourseCategories = (text) => {
  const checks = [
    ["calculus", /calculus|multivariable/i],
    ["linear_algebra", /linear algebra|matrix/i],
    ["probability", /probability|random variables/i],
    ["ode", /differential equations|\bODE\b|\bPDE\b/i],
    ["real_analysis", /real analysis|measure theory/i],
    ["numerical_analysis", /numerical methods|numerical analysis|scientific computing/i],
    ["stochastic_processes", /stochastic process|markov|martingale/i],
    ["stochastic_calculus", /stochastic calculus|ito|itô|sde/i],
    ["optimization", /optimization|convex|linear programming/i],
    ["statistics", /statistics|statistical inference|mathematical stats/i],
    ["regression", /regression/i],
    ["time_series", /time series|arima|garch|forecasting/i],
    ["econometrics", /econometrics/i],
    ["stat_learning", /statistical learning|machine learning|deep learning/i],
    ["stat_computing", /statistical computing|\bR\b|tidyverse/i],
    ["programming_cpp", /c\+\+|cpp/i],
    ["programming_python", /python|pandas|numpy|scipy/i],
    ["data_structures", /data structures/i],
    ["algorithms", /algorithms/i],
    ["machine_learning", /machine learning|deep learning|neural network|xgboost|tensorflow|pytorch/i],
    ["software_engineering", /software engineering|database|sql|oop|system design/i],
    ["microeconomics", /microeconomics|macroeconomics/i],
    ["finance", /corporate finance|investments|financial markets|asset pricing/i],
    ["derivatives", /derivatives|options pricing|black.scholes|monte carlo/i],
    ["portfolio_theory", /portfolio|mean.variance|markowitz/i],
    ["risk_management", /risk management|value at risk|\bVaR\b|stress test/i],
    ["financial_econometrics", /financial econometrics/i],
  ];

  checks.forEach(([category, pattern]) => {
    if (pattern.test(text)) setCategory(category, true);
  });
};

const inferUniversityTier = (text) => {
  if (/(mit|stanford|harvard|princeton|caltech|oxford|cambridge|berkeley|yale|iit bombay|iit delhi|iit madras)/i.test(text)) return 5;
  if (/(cornell|carnegie mellon|cmu|columbia|ucla|imperial|lse|eth|epfl|nus|ntu|iit|bits pilani)/i.test(text)) return 4;
  if (/(national institute|nit |university of|institute of technology)/i.test(text)) return 3;
  return 2;
};

const inferProfileFromResume = (rawText) => {
  const text = normalizeResumeText(rawText);
  const lower = text.toLowerCase();
  let changed = 0;

  changed += setField("fullName", extractName(text)) ? 1 : 0;
  changed += setField(
    "university",
    extractInstitution(text) || extractLineValue(text, [
      /(?:university|college|institute)\s*[:\-]\s*([^\n]+)/i,
      /education\s*[:\-]?\s*([^\n]*(?:university|college|institute|iit|nit|bits)[^\n]*)/i,
    ])
  )
    ? 1
    : 0;
  changed += setField(
    "major",
    extractDegree(text) || extractLineValue(text, [
      /(?:degree|major|programme|program)\s*[:\-]\s*([^\n]+)/i,
      /\b(B\.?Tech|B\.?E\.?|B\.?Sc|M\.?Sc|Bachelor|Master)[^\n]+/i,
    ])
  )
    ? 1
    : 0;

  const gpa = extractGpa(text);
  if (gpa) {
    changed += setField("cgpa", gpa.value) ? 1 : 0;
    changed += setSelectByValue("scale", gpa.scale) ? 1 : 0;
  }

  const gre = text.match(/\bGRE(?:\s+Quant|\s+Q)?\s*[:\-]?\s*(1[3-7][0-9])\b/i);
  if (gre) changed += setField("greQuant", gre[1]) ? 1 : 0;

  const english = text.match(/\b(?:TOEFL|IELTS equivalent|English)\s*[:\-]?\s*(1[0-2][0-9]|[7-9](?:\.[0-9])?)\b/i);
  if (english) changed += setField("english", Number(english[1]) < 10 ? Math.round(Number(english[1]) * 12) : english[1]) ? 1 : 0;

  changed += setSelectByValue("uniTier", inferUniversityTier(text)) ? 1 : 0;

  if (hasAny(lower, [/quant research/, /alpha/, /factor model/, /market microstructure/])) setSelectByValue("role", "Quant Research");
  else if (hasAny(lower, [/trading/, /market making/])) setSelectByValue("role", "Quant Trading");
  else if (hasAny(lower, [/risk/, /var/, /credit/])) setSelectByValue("role", "Risk Analytics");
  else if (hasAny(lower, [/data science/, /machine learning/])) setSelectByValue("role", "Data Science in Finance");

  const paperCount = (text.match(/\b(publication|paper|preprint|conference|journal)\b/gi) || []).length;
  if (paperCount) {
    changed += setField("papers", Math.min(5, paperCount)) ? 1 : 0;
    setSelectByValue("paperQuality", hasAny(lower, [/conference/, /journal/, /peer.reviewed/]) ? 5 : 3);
    setField("researchThemes", extractLineValue(text, [/research\s*[:\-]\s*([^\n]+)/i, /publications?\s*[:\-]\s*([^\n]+)/i]) || "Research or publication evidence detected from resume.");
  }

  const internshipCount = (text.match(/\bintern(?:ship)?\b/gi) || []).length;
  if (internshipCount) {
    changed += setField("internships", Math.min(6, internshipCount)) ? 1 : 0;
    const quality = hasAny(lower, [/quant|trading|hedge fund|market making|derivatives|pricing/]) ? 5 : hasAny(lower, [/bank|fintech|analytics|research|risk/]) ? 4 : 3;
    setSelectByValue("internshipQuality", quality);
    setField("internshipHighlights", extractLineValue(text, [/experience\s*[:\-]\s*([^\n]+)/i, /internship\s*[:\-]\s*([^\n]+)/i]) || "Internship experience detected from resume.");
  }

  const jobSignals = (text.match(/\b(analyst|engineer|developer|associate|researcher|consultant|trader)\b/gi) || []).length;
  if (jobSignals && !internshipCount) {
    setField("jobYears", "1");
    setSelectByValue("jobQuality", hasAny(lower, [/quant|finance|risk|trading|bank/]) ? 5 : 3);
  }

  if (hasAny(lower, [/led |lead |managed|owned|founded|president|captain/])) setSelectByValue("leadership", 5);

  const projectLine = extractLineValue(text, [
    /projects?\s*[:\-]\s*([^\n]+)/i,
    /(options? pricing[^\n]+)/i,
    /(portfolio optimizer[^\n]+)/i,
    /(volatility[^\n]+)/i,
  ]);
  if (projectLine) {
    setField("projectName1", projectLine.split(/[-:|]/)[0].trim().slice(0, 80));
    setField("projectDescription1", projectLine);
    const quantProject = hasAny(projectLine.toLowerCase(), [/option|derivative|pricing|portfolio|risk|var|volatility|alpha|backtest|trading/]);
    setSelectByValue("projectType1", quantProject ? 5 : 4);
    setSelectByValue("projectDepth1", hasAny(projectLine.toLowerCase(), [/github|deployed|production|published|backtest|metrics|sharpe|accuracy/]) ? 4 : 3);
  }

  inferCourseCategories(text);

  form.dispatchEvent(new Event("input", { bubbles: true }));
  return changed;
};

const loadPdfJs = async () => {
  if (!window.pdfjsLib) {
    throw new Error("The PDF reader did not load. Refresh the page and try again.");
  }
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./assets/pdf.worker.js", window.location.href).href;
  return window.pdfjsLib;
};

const groupPdfItemsIntoLines = (items) => {
  const tokens = items
    .filter((item) => typeof item.str === "string" && item.str.trim())
    .map((item) => ({
      text: item.str.trim(),
      x: item.transform?.[4] || 0,
      y: item.transform?.[5] || 0,
      width: item.width || 0,
      height: Math.abs(item.transform?.[3] || item.height || 10),
    }))
    .sort((a, b) => Math.abs(b.y - a.y) > 2.5 ? b.y - a.y : a.x - b.x);

  const lines = [];
  tokens.forEach((token) => {
    const tolerance = Math.max(2.5, Math.min(5, token.height * 0.35));
    let line = lines.find((candidate) => Math.abs(candidate.y - token.y) <= tolerance);
    if (!line) {
      line = { y: token.y, tokens: [] };
      lines.push(line);
    }
    line.tokens.push(token);
  });

  return lines
    .sort((a, b) => b.y - a.y)
    .map((line) => {
      const ordered = line.tokens.sort((a, b) => a.x - b.x);
      return ordered.reduce((output, token, index) => {
        if (!index) return token.text;
        const previous = ordered[index - 1];
        const gap = token.x - (previous.x + previous.width);
        return `${output}${gap > 1 ? " " : ""}${token.text}`;
      }, "");
    })
    .filter(Boolean);
};

const extractPdfText = async (buffer) => {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent({ includeMarkedContent: false });
    const lines = groupPdfItemsIntoLines(content.items);
    if (lines.length) pages.push(lines.join("\n"));
    page.cleanup();
  }

  const text = pages.join("\n\n").trim();
  if (text.length < 40) {
    throw new Error("This PDF contains little or no selectable text. It may be scanned or image-only.");
  }
  return { text, pageCount: pdf.numPages };
};

const readResumeFile = async (file) => {
  const buffer = await file.arrayBuffer();
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    return extractPdfText(buffer);
  }
  const decoder = new TextDecoder("utf-8", { fatal: false });
  return { text: decoder.decode(buffer), pageCount: null };
};

const STORAGE_VERSION = 2;
const DRAFT_KEY = "quantpathDraftV2";
const ASSESSMENT_KEY = "quantpathAssessment";
const courseRows = document.querySelector("#courseRows");
const addCourseButton = document.querySelector("#addCourse");
const methodAck = document.querySelector("#methodAck");
const downloadDataButton = document.querySelector("#downloadData");
const deleteDataButton = document.querySelector("#deleteData");
const autosaveStatus = document.querySelector("#autosaveStatus");
const missingCriticalList = document.querySelector("#missingCriticalList");

const escapeHtml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

const courseCategoryOptions = [
  ["calculus", "Calculus"], ["linear_algebra", "Linear algebra"], ["probability", "Probability"],
  ["statistics", "Statistics"], ["time_series", "Time series"], ["optimization", "Optimization"],
  ["programming_cpp", "C++"], ["programming_python", "Python / R"], ["machine_learning", "Machine learning"],
  ["finance", "Finance"], ["derivatives", "Derivatives"], ["stochastic_processes", "Stochastic processes"],
];

const addCourseRow = (course = {}) => {
  const row = document.createElement("div");
  row.className = "course-row";
  row.innerHTML = `
    <label>Course name<input name="transcriptName" value="${escapeHtml(course.name)}" placeholder="Probability and Random Processes"></label>
    <label>Category<select name="transcriptCategory"><option value="">Select</option>${courseCategoryOptions.map(([value, label]) => `<option value="${value}" ${course.category === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <label>Level<select name="transcriptLevel"><option value="1">Introductory</option><option value="2" ${course.level === "2" ? "selected" : ""}>Intermediate</option><option value="3" ${course.level === "3" ? "selected" : ""}>Advanced / graduate</option></select></label>
    <label>Grade<input name="transcriptGrade" value="${escapeHtml(course.grade)}" placeholder="A / 9.0"></label>
    <label>Credits<input name="transcriptCredits" value="${escapeHtml(course.credits)}" type="number" min="0" step="0.5" placeholder="3"></label>
    <label>Term<input name="transcriptTerm" value="${escapeHtml(course.term)}" placeholder="Fall 2025"></label>
    <label>Evidence source<input name="transcriptSource" value="${escapeHtml(course.source)}" placeholder="Official transcript"></label>
    <button class="icon-button remove-course" type="button" aria-label="Remove course" title="Remove course">×</button>`;
  row.querySelector(".remove-course").addEventListener("click", () => { row.remove(); updateExperience(); });
  courseRows.appendChild(row);
};

const getTranscriptCourses = () => {
  const rows = [...courseRows.querySelectorAll(".course-row")];
  return rows.map((row) => ({
    name: row.querySelector('[name="transcriptName"]').value.trim(),
    category: row.querySelector('[name="transcriptCategory"]').value,
    level: Number(row.querySelector('[name="transcriptLevel"]').value || 1),
    grade: row.querySelector('[name="transcriptGrade"]').value.trim(),
    credits: row.querySelector('[name="transcriptCredits"]').value,
    term: row.querySelector('[name="transcriptTerm"]').value.trim(),
    source: row.querySelector('[name="transcriptSource"]').value.trim(),
  })).filter((course) => course.name || course.category || course.grade);
};

const getProjects = (data) => {
  return [1, 2, 3]
    .map((index) => ({
      name: data.get(`projectName${index}`)?.trim() || "",
      type: readNumber(data, `projectType${index}`, 1),
      depth: readNumber(data, `projectDepth${index}`, 1),
      description: data.get(`projectDescription${index}`)?.trim() || "",
      link: data.get(`projectLink${index}`)?.trim() || "",
    }))
    .filter((project) => project.name || project.description || project.link);
};

const getProjectSignal = (projects) => {
  if (!projects.length) return 0;
  return Math.min(
    10,
    projects.reduce((best, project) => {
      const text = `${project.name} ${project.description}`.toLowerCase();
      const quantBoost = /(option|derivative|pricing|portfolio|risk|var|volatility|alpha|backtest|trading|monte carlo|stochastic|factor)/i.test(text)
        ? 1.2
        : 0;
      const implementationBoost = /(python|c\+\+|dashboard|api|github|deployed|production|model|optimizer|engine)/i.test(text)
        ? 0.8
        : 0;
      return Math.max(best, project.type * 1.05 + project.depth * 0.85 + quantBoost + implementationBoost);
    }, 0) + Math.min(projects.length - 1, 2) * 0.7
  );
};

const getTextSignal = (text) => {
  if (!text) return 0;
  const lower = text.toLowerCase();
  let score = Math.min(4, text.length / 180);
  if (/president|captain|lead|led|founded|managed|organizer/.test(lower)) score += 2;
  if (/competition|hackathon|olympiad|winner|rank|award|scholarship|dean/.test(lower)) score += 2;
  if (/quant|finance|trading|research|math|coding|programming/.test(lower)) score += 1.5;
  return clamp(score, 0, 8);
};

const getCompleteness = (data, courses, projects) => {
  const categories = data.getAll("courseCategory");
  const missingCritical = [];
  if (!data.get("cgpa")) missingCritical.push("CGPA");
  if (!data.get("greQuant")) missingCritical.push("GRE Quant");
  if (!categories.length && !courses.length) missingCritical.push("coursework evidence");

  const checks = [
    data.get("fullName"), data.get("university"), data.get("major"), data.get("cgpa"), data.get("greQuant"),
    categories.length || courses.length, data.get("applicantStatus"), data.get("classRank"), data.get("applicationRound"),
    data.get("sopQuality"), data.get("lorStrength"), data.get("careerAlignment"), projects.length,
    Number(data.get("internships")) > 0, Number(data.get("papers")) > 0 || data.get("researchThemes"),
    data.get("extracurriculars") || data.get("awards"), courses.some((course) => course.grade),
  ];
  const score = Math.round(checks.filter(Boolean).length / checks.length * 100);
  const missingInfo = [];
  if (!data.get("sopQuality")) missingInfo.push("SOP readiness");
  if (!data.get("lorStrength")) missingInfo.push("recommendation strength");
  if (!data.get("applicantStatus")) missingInfo.push("applicant status");
  if (!data.get("classRank")) missingInfo.push("class rank");
  if (!courses.some((course) => course.grade)) missingInfo.push("course-level grades");
  const warnings = [];
  if (!projects.length) warnings.push("No projects supplied");
  if (!(Number(data.get("internships")) > 0)) warnings.push("No internship supplied");
  if (!(Number(data.get("papers")) > 0 || data.get("researchThemes"))) warnings.push("No research supplied");
  return { score, missingCritical, missingInfo, warnings };
};

const buildProfile = () => {
  const data = new FormData(form);
  const courses = getTranscriptCourses();
  const scale = readNumber(data, "scale", 10);
  const gpa4 = toGpa4(readNumber(data, "cgpa", 0), scale);
  const gpaScore10 = gpaToRepoScore(gpa4);
  const categories = selectedCategories(data);
  courses.forEach((course) => { if (course.category) categories.add(course.category); });
  const courseworkDepth = readNumber(data, "coursework", 3);
  const gradeProxy = clamp(gpaScore10 + (courseworkDepth - 3) * 0.35, 0, 10);
  const major = data.get("major") || "";
  const papers = readNumber(data, "papers", 0);
  const paperQuality = readNumber(data, "paperQuality", 1);
  const internships = readNumber(data, "internships", 0);
  const internshipQuality = readNumber(data, "internshipQuality", 1);
  const jobQuality = readNumber(data, "jobQuality", 1);
  const leadership = readNumber(data, "leadership", 1) * 20;
  const greQuant = readNumber(data, "greQuant", 130);
  const uniTier = readNumber(data, "uniTier", 3);
  const projects = getProjects(data);
  const completeness = getCompleteness(data, courses, projects);
  const projectSignal = getProjectSignal(projects);
  const extracurricularSignal = getTextSignal(`${data.get("extracurriculars") || ""} ${data.get("awards") || ""}`);

  const math = weightedCategoryScore(categories, [
    { categories: ["calculus"], weight: 0.15 },
    { categories: ["linear_algebra"], weight: 0.15 },
    { categories: ["probability"], weight: 0.15 },
    { categories: ["ode"], weight: 0.1 },
    { categories: ["real_analysis"], weight: 0.12 },
    { categories: ["numerical_analysis"], weight: 0.08 },
    { categories: ["stochastic_processes"], weight: 0.08 },
    { categories: ["stochastic_calculus"], weight: 0.1 },
    { categories: ["optimization"], weight: 0.07 },
  ], gradeProxy);

  const statistics = weightedCategoryScore(categories, [
    { categories: ["statistics"], weight: 0.22 },
    { categories: ["regression", "statistics"], weight: 0.13 },
    { categories: ["time_series"], weight: 0.18 },
    { categories: ["econometrics"], weight: 0.12 },
    { categories: ["stat_learning", "machine_learning"], weight: 0.13 },
    { categories: ["stat_computing"], weight: 0.1 },
    { categories: ["time_series", "stat_learning", "econometrics"], weight: 0.12 },
  ], gradeProxy);

  const csMajorBonus = hasMajor(major, ["computer science", "computing", "cs"]) ? 10 : 0;
  const cs =
    weightedCategoryScore(categories, [
      { categories: ["programming_cpp"], weight: 0.25 },
      { categories: ["programming_python"], weight: 0.2 },
      { categories: ["data_structures", "algorithms"], weight: 0.18 },
      { categories: ["machine_learning"], weight: 0.1 },
      { categories: ["numerical_analysis"], weight: 0.07 },
      { categories: ["software_engineering"], weight: 0.08 },
      { categories: ["machine_learning"], weight: 0.02 },
    ], gradeProxy) +
    csMajorBonus * 0.1;

  const finance = weightedCategoryScore(categories, [
    { categories: ["microeconomics"], weight: 0.18 },
    { categories: ["finance"], weight: 0.2 },
    { categories: ["derivatives", "finance"], weight: 0.18 },
    { categories: ["portfolio_theory", "finance"], weight: 0.1 },
    { categories: ["risk_management"], weight: 0.12 },
    { categories: ["financial_econometrics"], weight: 0.12 },
    { categories: ["econometrics"], weight: 0.1 },
  ], gradeProxy);

  const gpaDimension = gpaScore10 * 0.8 + clamp(gradeProxy + 0.4, 0, 10) * 0.2;

  const dimensions = [
    { label: "Math", score: Math.round(math * 10) },
    { label: "Statistics", score: Math.round(statistics * 10) },
    { label: "Computer science", score: Math.round(cs * 10) },
    { label: "Finance/economics", score: Math.round(finance * 10) },
    { label: "GPA", score: Math.round(gpaDimension * 10) },
  ].map((dimension) => ({
    ...dimension,
    score: clamp(dimension.score, 0, 100),
  }));

  const repoAcademicScore10 =
    math * 0.3 + statistics * 0.2 + cs * 0.2 + finance * 0.15 + gpaDimension * 0.15;

  const evidenceScore = clamp(
    (uniTier - 3) * 2.5 +
    Math.min(internships, 3) * 2 +
    (internshipQuality - 1) * 1.8 +
    Math.min(papers, 3) * 1.5 +
    (paperQuality - 1) * 1.2 +
    projectSignal * 0.7 +
    extracurricularSignal * 0.45 +
    (jobQuality - 1) * 1.2 +
    readNumber(data, "sopQuality", 0) * 0.5 + readNumber(data, "lorStrength", 0) * 0.7 + readNumber(data, "careerAlignment", 0) * 0.4,
    0, 20
  );

  const greScore = clamp(((greQuant - 130) / 40) * 100, 0, 100);
  const score = Math.round(clamp(repoAcademicScore10 * 10 * 0.82 + greScore * 0.08 + evidenceScore * 0.5, 0, 100));

  return { data, dimensions, score, gpa4, categories, leadership, projects, projectSignal, extracurricularSignal, evidenceScore, greQuant, courses, completeness };
};

const getPrereqMatch = (program, categories) => {
  const matched = program.prereqs.filter((category) => categories.has(category));
  return matched.length / program.prereqs.length;
};

const assessProgramFit = (program, profile) => {
  const prereqMatch = getPrereqMatch(program, profile.categories);
  const gpaDiff = profile.gpa4 - program.avgGpa;
  const gpaAlignment = gpaDiff >= 0 ? 30 : Math.max(0, 30 + gpaDiff * 55);
  let fitIndex = gpaAlignment + prereqMatch * 35 + (profile.score / 100) * 25 + (profile.evidenceScore / 20) * 10;
  if (profile.greQuant < 165 && program.acceptanceRate <= 0.17) fitIndex -= 8;
  if (profile.gpa4 < 3.3) fitIndex = Math.min(fitIndex, 58);
  fitIndex = Math.round(clamp(fitIndex, 0, 100));

  let category = "ambitious";
  if (fitIndex >= 78 && program.acceptanceRate >= 0.18) category = "strong";
  else if (fitIndex >= 62 && program.acceptanceRate >= 0.1) category = "competitive";

  const missing = program.prereqs.filter((categoryName) => !profile.categories.has(categoryName));
  const strengths = [];
  if (profile.gpa4 >= program.avgGpa) strengths.push("GPA meets or exceeds the catalog benchmark");
  if (prereqMatch >= 0.8) strengths.push("Strong prerequisite coverage");
  if (profile.projectSignal >= 7) strengths.push("Substantive technical project evidence");
  if (profile.evidenceScore >= 12) strengths.push("Research, work, or narrative evidence adds depth");
  if (!strengths.length) strengths.push("Some foundational quantitative preparation is present");
  const risks = [];
  if (gpaDiff < -0.15) risks.push("GPA is below the catalog benchmark");
  if (missing.length) risks.push(`Missing or undocumented: ${missing.slice(0, 3).join(", ")}`);
  if (profile.greQuant < 165 && program.acceptanceRate <= 0.17) risks.push("GRE Quant is below the prototype's elite-program signal threshold");
  if (program.acceptanceRate < 0.1) risks.push("Extremely selective program; strong alignment still does not imply likely admission");
  const nextAction = missing.length
    ? `Document or complete ${missing[0].replaceAll("_", " ")} with a grade or rigorous project.`
    : gpaDiff < 0 ? "Use strong recent quantitative grades and recommendations to contextualize GPA." : "Tailor the SOP to this program and secure specific comparative recommendations.";
  const confidence = profile.completeness.score >= 80 && profile.courses.some((course) => course.grade)
    ? "High" : profile.completeness.score >= 55 ? "Medium" : "Low";

  return {
    ...program,
    category,
    fitIndex,
    prereqMatch,
    missing,
    strengths,
    risks,
    nextAction,
    confidence,
  };
};

const getProgramAssessments = (profile) => {
  return PROGRAMS.map((program) => assessProgramFit(program, profile)).sort((a, b) => b.fitIndex - a.fitIndex);
};

const getSchoolMix = (assessments) => {
  return assessments.reduce(
    (counts, program) => {
      counts[program.category] += 1;
      return counts;
    },
    { ambitious: 0, competitive: 0, strong: 0 }
  );
};

const getUniversityRecommendations = (assessments) => {
  return assessments.slice(0, 5);
};

const getSnapshot = () => {
  const profile = buildProfile();
  const assessments = getProgramAssessments(profile);
  const mix = getSchoolMix(assessments);
  const actions = getActions(profile);
  const data = profile.data;

  return {
    schemaVersion: STORAGE_VERSION,
    createdAt: new Date().toISOString(),
    methodology: { name: "Prototype heuristic fit model v2", dataDate: "June 2026", catalogSize: PROGRAMS.length, calibrated: false },
    applicant: {
      name: data.get("fullName") || "Applicant",
      university: data.get("university") || "",
      major: data.get("major") || "",
      country: data.get("country") || "",
      targetRole: data.get("role") || "",
      intake: data.get("intake") || "",
      cgpa: data.get("cgpa") || "",
      scale: data.get("scale") || "",
      greQuant: data.get("greQuant") || "",
      english: data.get("english") || "",
      extracurriculars: data.get("extracurriculars") || "",
      awards: data.get("awards") || "",
      applicantStatus: data.get("applicantStatus") || "",
      applicationRound: data.get("applicationRound") || "",
      classRank: data.get("classRank") || "",
    },
    score: profile.score,
    completeness: profile.completeness,
    dimensions: profile.dimensions,
    mix,
    actions,
    projects: profile.projects,
    courses: profile.courses,
    assessments,
    recommendations: assessments,
  };
};

const getLabel = (score) => {
  if (score >= 85) return "Strong coverage; add course grades for higher confidence.";
  if (score >= 65) return "Good progress; a few important signals remain.";
  if (score >= 40) return "Core profile started; complete missing evidence next.";
  return "Complete the required evidence to unlock matches.";
};

const getActions = (profile) => {
  const categories = profile.categories;
  const actions = [];
  const addIfMissing = (category, action) => {
    if (!categories.has(category)) actions.push(action);
  };

  addIfMissing("probability", "Add or clearly document calculus-based probability; it is a required MFE prerequisite.");
  addIfMissing("linear_algebra", "Show linear algebra or matrix methods with a strong grade.");
  addIfMissing("programming_cpp", "Add C++ evidence if targeting Baruch, CMU, Berkeley, or quant-heavy programs.");
  addIfMissing("time_series", "Strengthen statistics depth with time series or econometrics.");
  addIfMissing("derivatives", "Add derivatives/options pricing or a finance project tied to pricing/risk.");
  addIfMissing("stochastic_processes", "For highly selective programs, add stochastic processes or stochastic calculus.");

  if (!profile.projects.length) {
    actions.push("Add at least one strong project, such as a pricing engine, risk dashboard, portfolio optimizer, or backtest.");
  } else if (profile.projectSignal < 7) {
    actions.push("Strengthen the project section with measurable outputs: code link, validation metrics, backtest results, or production usage.");
  }

  if (!profile.data.get("sopQuality")) actions.push("Assess and strengthen the statement of purpose: goals, evidence, and program-specific fit.");
  if (!profile.data.get("lorStrength")) actions.push("Plan recommendations from people who can compare your quantitative work directly.");

  return actions.slice(0, 3);
};

const render = () => {
  const profile = buildProfile();
  const assessments = getProgramAssessments(profile);
  const mix = getSchoolMix(assessments);
  const actions = getActions(profile);

  scoreValue.textContent = profile.completeness.score;
  scoreRing.style.setProperty("--score", profile.completeness.score);
  scoreLabel.textContent = getLabel(profile.completeness.score);
  document.querySelector("#reachCount").textContent = mix.ambitious;
  document.querySelector("#targetCount").textContent = mix.competitive;
  document.querySelector("#safetyCount").textContent = mix.strong;

  dimensionList.innerHTML = profile.dimensions
    .map(
      (dimension) => `
        <li>
          <div class="dimension-top">
            <span>${dimension.label}</span>
            <span>${dimension.score}</span>
          </div>
          <div class="bar" aria-hidden="true"><span style="--value: ${dimension.score}%"></span></div>
        </li>
      `
    )
    .join("");

  actionList.innerHTML = actions.map((action) => `<li>${action}</li>`).join("");

  universityList.innerHTML = getUniversityRecommendations(assessments)
    .map((program) => {
      const missingText = program.missing.length
        ? `Missing: ${program.missing.slice(0, 2).join(", ")}`
        : "Prerequisites look covered";
      return `
        <li>
          <div class="university-top">
            <strong>${program.university}</strong>
            <span class="${program.category}">${program.category === "competitive" ? "competitive fit" : program.category === "strong" ? "strong fit" : "ambitious"}</span>
          </div>
          <div class="program-name">${program.name}</div>
          <div class="university-meta">
            <span>${Math.round(program.prereqMatch * 100)}% prereq</span>
            <span>${program.confidence} confidence</span>
          </div>
          <p>${missingText}</p>
        </li>
      `;
    })
    .join("");

  const missing = profile.completeness.missingCritical;
  missingCriticalList.textContent = missing.length ? `Required before results: ${missing.join(", ")}.` : "Required evidence is complete. Review the disclosure, then generate results.";
  document.querySelector("#cgpaError").textContent = missing.includes("CGPA") ? "Enter your CGPA." : "";
  document.querySelector("#greError").textContent = missing.includes("GRE Quant") ? "Enter GRE Quant." : "";
  document.querySelector("#courseError").textContent = missing.includes("coursework evidence") ? "Select a category or add a transcript course." : "";
};

const makeSummary = () => {
  const snapshot = getSnapshot();
  const data = snapshot.applicant;
  const dimensions = snapshot.dimensions
    .map((dimension) => `${dimension.label}: ${dimension.score}/100`)
    .join("\n");
  const projectSummary = snapshot.projects.length
    ? snapshot.projects
        .map((project) => `- ${project.name || "Untitled project"}: ${project.description || "No description provided"}${project.link ? ` (${project.link})` : ""}`)
        .join("\n")
    : "Not provided";

  return `QuantPath Applicant Profile
Name: ${data.name}
University: ${data.university || "Not provided"}
Major: ${data.major || "Not provided"}
CGPA: ${data.cgpa} / ${data.scale}
Target role: ${data.targetRole}
Academic readiness indicator: ${snapshot.score}/100
Profile completeness: ${snapshot.completeness.score}/100

Dimensions:
${dimensions}

Suggested universities:
${getUniversityRecommendations(snapshot.assessments)
  .map((program) => `${program.university} (${program.name}) - ${program.category} fit, ${program.confidence} evidence confidence`)
  .join("\n")}

Projects:
${projectSummary}

Extracurriculars: ${data.extracurriculars || "Not provided"}
Awards: ${data.awards || "Not provided"}`;
};

const serializeDraft = () => ({
  schemaVersion: STORAGE_VERSION,
  fields: [...new FormData(form).entries()],
  courses: getTranscriptCourses(),
  methodAck: methodAck.checked,
  savedAt: new Date().toISOString(),
});

const saveDraft = () => {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(serializeDraft()));
  autosaveStatus.textContent = `Saved locally at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`;
};

const restoreDraft = () => {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (!draft || draft.schemaVersion !== STORAGE_VERSION) return;
    const checkboxValues = new Set(draft.fields.filter(([key]) => key === "courseCategory").map(([, value]) => value));
    draft.fields.forEach(([key, value]) => {
      if (key === "courseCategory") return;
      const field = form.elements[key];
      if (field && typeof field.value === "string") field.value = value;
    });
    form.querySelectorAll('[name="courseCategory"]').forEach((box) => { box.checked = checkboxValues.has(box.value); });
    courseRows.innerHTML = "";
    (draft.courses?.length ? draft.courses : [{}]).forEach(addCourseRow);
    methodAck.checked = Boolean(draft.methodAck);
    autosaveStatus.textContent = "Restored your locally saved draft.";
  } catch { localStorage.removeItem(DRAFT_KEY); }
};

const updateExperience = () => { render(); saveDraft(); };
form.addEventListener("input", updateExperience);
form.addEventListener("change", updateExperience);
methodAck.addEventListener("change", updateExperience);
addCourseButton.addEventListener("click", () => { addCourseRow(); updateExperience(); });

resumeFile.addEventListener("change", async () => {
  const file = resumeFile.files?.[0];
  if (!file) return;

  resumeStatus.textContent = `Reading ${file.name}...`;
  try {
    const extracted = await readResumeFile(file);
    resumeText.value = extracted.text;
    const changed = inferProfileFromResume(extracted.text);
    const pageLabel = extracted.pageCount ? ` from ${extracted.pageCount} PDF page${extracted.pageCount === 1 ? "" : "s"}` : "";
    resumeStatus.textContent = changed
      ? `Extracted and autofilled ${changed} profile fields${pageLabel}. Review the populated details before completing the application.`
      : `Text was extracted${pageLabel}, but no fields were mapped confidently. Review the extracted text below.`;
    updateExperience();
  } catch (error) {
    resumeStatus.textContent = error?.message || "Could not read that file. Paste the resume text instead.";
  }
});

parseResumeButton.addEventListener("click", () => {
  const text = resumeText.value.trim();
  if (!text) {
    resumeStatus.textContent = "Upload a resume or paste resume text first.";
    return;
  }

  const changed = inferProfileFromResume(text);
  resumeStatus.textContent = changed
    ? `Autofilled the profile from resume text. Review the fields below before using the recommendations.`
    : "I could not confidently extract fields. Paste cleaner text or fill the form manually.";
  updateExperience();
});

clearResumeButton.addEventListener("click", () => {
  resumeText.value = "";
  resumeFile.value = "";
  resumeStatus.textContent = "Resume text cleared.";
});

copyButton.addEventListener("click", async () => {
  const summary = makeSummary();
  try {
    await navigator.clipboard.writeText(summary);
    copyStatus.textContent = "Profile summary copied.";
  } catch {
    copyStatus.textContent = "Copy failed, but the profile is still calculated here.";
  }
});

completeApplicationButton.addEventListener("click", () => {
  const snapshot = getSnapshot();
  if (snapshot.completeness.missingCritical.length) {
    copyStatus.textContent = `Complete ${snapshot.completeness.missingCritical.join(", ")} before generating results.`;
    form.querySelector(snapshot.completeness.missingCritical.includes("CGPA") ? "#cgpa" : snapshot.completeness.missingCritical.includes("GRE Quant") ? "#greQuant" : "#courseRows").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  if (!methodAck.checked) { copyStatus.textContent = "Please acknowledge the methodology disclosure before continuing."; methodAck.focus(); return; }
  localStorage.setItem(ASSESSMENT_KEY, JSON.stringify(snapshot));
  window.location.href = "results.html";
});

downloadDataButton.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(serializeDraft(), null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob); link.download = "quantpath-profile.json"; link.click(); URL.revokeObjectURL(link.href);
});

deleteDataButton.addEventListener("click", () => {
  if (!window.confirm("Delete this profile and all locally generated results from this browser?")) return;
  localStorage.removeItem(DRAFT_KEY); localStorage.removeItem(ASSESSMENT_KEY); form.reset(); courseRows.innerHTML = ""; addCourseRow(); methodAck.checked = false; render();
  autosaveStatus.textContent = "Local profile deleted.";
});

restoreDraft();
if (!courseRows.children.length) addCourseRow();
render();
