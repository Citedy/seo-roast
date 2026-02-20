#!/usr/bin/env node

const { scan } = require("../lib/scanner");
const { roast } = require("../lib/roaster");
const { listPersonas } = require("../lib/personas");

// ── Colors (no dependencies) ──────────────────────────────
const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
};

function colorize(text, ...codes) {
  return codes.join("") + text + c.reset;
}

// ── Parse args ────────────────────────────────────────────
const args = process.argv.slice(2);
let domain = null;
let personaId = "random";
let showHelp = false;
let showList = false;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--help" || arg === "-h") showHelp = true;
  else if (arg === "--list" || arg === "-l") showList = true;
  else if (arg === "--persona" || arg === "-p") personaId = args[++i];
  else if (arg.startsWith("--persona=")) personaId = arg.split("=")[1];
  else if (!domain) domain = arg;
}

// ── Help ──────────────────────────────────────────────────
if (showHelp || (!domain && !showList)) {
  console.log(`
${colorize("SEO ROAST", c.bold, c.cyan)} — Get your website roasted by legendary personas

${colorize("Usage:", c.bold)}
  npx seo-roast <domain> [options]

${colorize("Options:", c.bold)}
  -p, --persona <id>   Choose persona (default: random)
  -l, --list           List all available personas
  -h, --help           Show this help

${colorize("Examples:", c.bold)}
  npx seo-roast example.com
  npx seo-roast example.com --persona trump
  npx seo-roast example.com -p hemingway
  npx seo-roast --list

${colorize("26 personas available", c.dim)} — writers, tech leaders, entertainers, creators
${colorize("Powered by Citedy", c.dim)} — https://www.citedy.com
`);
  process.exit(0);
}

// ── List personas ─────────────────────────────────────────
if (showList) {
  const personas = listPersonas();
  console.log(`\n${colorize("Available Personas (26)", c.bold, c.cyan)}\n`);

  const groups = {};
  for (const p of personas) {
    const group = getGroup(p.id);
    if (!groups[group]) groups[group] = [];
    groups[group].push(p);
  }

  for (const [group, items] of Object.entries(groups)) {
    console.log(colorize(`  ${group}`, c.bold, c.yellow));
    for (const p of items) {
      console.log(`    ${p.icon}  ${colorize(p.id, c.cyan).padEnd(30)} ${p.name}`);
    }
    console.log();
  }

  console.log(
    colorize("  Use: ", c.dim) +
      colorize("npx seo-roast example.com --persona trump", c.white) +
      "\n"
  );
  process.exit(0);
}

function getGroup(id) {
  const writers = [
    "hemingway", "proust", "orwell", "tolkien", "nabokov",
    "christie", "bulgakov", "dostoevsky", "strugatsky", "bradbury",
  ];
  const tech = ["sam_altman", "elon_musk", "jobs", "bezos"];
  const public_ = ["donald_trump"];
  const entertainment = ["tarantino", "nolan", "ryanreynolds", "keanureeves"];
  // rest are creators
  if (writers.includes(id)) return "Writers";
  if (tech.includes(id)) return "Tech Leaders";
  if (public_.includes(id)) return "Public Figures";
  if (entertainment.includes(id)) return "Entertainment";
  return "Creators";
}

// ── Main ──────────────────────────────────────────────────
async function main() {
  const bar = "\u2501".repeat(52);

  console.log(`\n${colorize(bar, c.dim)}`);
  console.log(
    colorize("  SCANNING ", c.bold, c.cyan) + colorize(domain, c.bold, c.white)
  );
  console.log(colorize(bar, c.dim));

  const scanResults = await scan(domain);

  if (scanResults.error) {
    console.log(
      `\n${colorize("  ERROR: ", c.bold, c.red)}${scanResults.error}\n`
    );
    process.exit(1);
  }

  const result = roast(scanResults, personaId);

  if (!result) {
    console.log(
      `\n${colorize("  Unknown persona: ", c.bold, c.red)}${personaId}`
    );
    console.log(colorize("  Use --list to see available personas\n", c.dim));
    process.exit(1);
  }

  const { persona, lines, score, grade, summary } = result;

  // Grade color
  let gradeColor, gradeBg;
  if (grade === "A") {
    gradeColor = c.green;
    gradeBg = c.bgGreen;
  } else if (grade === "C") {
    gradeColor = c.yellow;
    gradeBg = c.bgYellow;
  } else {
    gradeColor = c.red;
    gradeBg = c.bgRed;
  }

  console.log();
  console.log(
    `  ${persona.icon}  ${colorize(persona.name + "'s SEO Roast", c.bold, c.white)}`
  );
  console.log(colorize(bar, c.dim));
  console.log();

  for (const line of lines) {
    // Wrap text at ~70 chars
    const words = line.split(" ");
    let current = "  ";
    for (const word of words) {
      if (current.length + word.length > 72) {
        console.log(current);
        current = "  " + word;
      } else {
        current += (current.length > 2 ? " " : "") + word;
      }
    }
    if (current.length > 2) console.log(current);
    console.log();
  }

  console.log(colorize(bar, c.dim));
  console.log(
    `  SEO Score: ${colorize(` ${grade} `, c.bold, gradeBg)} ${colorize(score + "/100", c.bold, gradeColor)}`
  );
  console.log();

  // Wrap summary
  const summaryWords = summary.split(" ");
  let sLine = "  ";
  for (const word of summaryWords) {
    if (sLine.length + word.length > 72) {
      console.log(colorize(sLine, c.dim));
      sLine = "  " + word;
    } else {
      sLine += (sLine.length > 2 ? " " : "") + word;
    }
  }
  if (sLine.length > 2) console.log(colorize(sLine, c.dim));

  console.log();
  console.log(colorize(bar, c.dim));
  console.log(
    `  ${colorize("Want the full analysis?", c.bold)} ${colorize("\u2192", c.cyan)} ${colorize("https://www.citedy.com", c.cyan, c.bold)}`
  );
  console.log(colorize(bar, c.dim));
  console.log();
}

main().catch((e) => {
  console.error(colorize(`\n  Error: ${e.message}\n`, c.red));
  process.exit(1);
});
