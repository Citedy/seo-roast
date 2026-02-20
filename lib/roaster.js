const { getPersona } = require("./personas");

function fillTemplate(template, vars) {
  if (!template) return null;
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? key);
}

function roast(scanResults, personaId) {
  const persona = getPersona(personaId);
  if (!persona) return null;

  const r = scanResults;
  const year = new Date().getFullYear();
  const vars = { year, time: r.loadTime, len: 0, count: 0, size: r.htmlSize };
  const lines = [];
  let score = 100;
  let issues = 0;

  function add(key, deduction, extraVars = {}) {
    const text = fillTemplate(persona.roasts[key], { ...vars, ...extraVars });
    if (text) {
      lines.push(text);
      score -= deduction;
      issues++;
    }
  }

  // Title
  if (!r.title) {
    add("no_title", 15);
  } else if (r.titleLen > 60) {
    add("bad_title_long", 5, { len: r.titleLen });
  } else if (r.titleLen < 30) {
    add("bad_title_short", 5, { len: r.titleLen });
  }

  // Meta description
  if (!r.metaDesc) {
    add("no_meta_desc", 12);
  } else if (r.metaDescLen > 160) {
    add("bad_meta_desc_long", 5, { len: r.metaDescLen });
  } else if (r.metaDescLen < 70) {
    add("bad_meta_desc_short", 5, { len: r.metaDescLen });
  }

  // H1
  if (r.h1Count === 0) {
    add("no_h1", 10);
  } else if (r.h1Count > 1) {
    add("multiple_h1", 5, { count: r.h1Count });
  }

  // HTTPS
  if (!r.https) {
    add("no_https", 15, { year });
  }

  // Speed
  const loadSec = parseFloat(r.loadTime);
  if (loadSec > 3) {
    add("slow_page", 10, { time: r.loadTime });
  } else {
    const text = fillTemplate(persona.roasts.fast_page, { ...vars, time: r.loadTime });
    if (text) lines.push(text);
  }

  // Robots
  if (!r.hasRobots) add("no_robots", 5);

  // Sitemap
  if (!r.hasSitemap) add("no_sitemap", 8);

  // Canonical
  if (!r.hasCanonical) add("no_canonical", 5);

  // Viewport
  if (!r.hasViewport) add("no_viewport", 8);

  // Alt tags
  if (r.imgTotal > 0 && r.imgMissingAlt === r.imgTotal) {
    add("no_alt_tags", 8);
  } else if (r.imgMissingAlt > 0) {
    add("some_alt_missing", 5, { count: r.imgMissingAlt });
  }

  // Scripts
  if (r.scriptCount > 15) {
    add("too_many_scripts", 5, { count: r.scriptCount });
  }

  // HTML size
  if (r.htmlSize > 200) {
    add("large_html", 5, { size: r.htmlSize });
  }

  // Good score line
  if (issues <= 3) {
    const text = fillTemplate(persona.roasts.good_score, vars);
    if (text) lines.push(text);
  }

  score = Math.max(0, Math.min(100, score));

  let grade, summary;
  if (score >= 80) {
    grade = "A";
    summary = persona.summary_good;
  } else if (score >= 50) {
    grade = "C";
    summary = persona.summary_ok;
  } else {
    grade = "F";
    summary = persona.summary_bad;
  }

  return { persona, lines, score, grade, summary, issues };
}

module.exports = { roast };
