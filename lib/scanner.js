const https = require("https");
const http = require("http");
const { URL } = require("url");

function fetch(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const mod = parsed.protocol === "https:" ? https : http;
    const req = mod.get(
      url,
      {
        timeout: opts.timeout || 10000,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; seo-roast/1.0; +https://github.com/Citedy/seo-roast)",
        },
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return fetch(res.headers.location, opts).then(resolve).catch(reject);
        }
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
      }
    );
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
  });
}

async function scan(domain) {
  let url = domain;
  if (!url.startsWith("http")) url = "https://" + url;

  const results = {
    url,
    title: null,
    titleLen: 0,
    metaDesc: null,
    metaDescLen: 0,
    h1s: [],
    h1Count: 0,
    https: url.startsWith("https"),
    hasRobots: false,
    hasSitemap: false,
    hasCanonical: false,
    hasViewport: false,
    imgTotal: 0,
    imgMissingAlt: 0,
    scriptCount: 0,
    htmlSize: 0,
    loadTime: 0,
    statusCode: 0,
    error: null,
  };

  // Fetch main page
  const start = Date.now();
  let html;
  try {
    const res = await fetch(url, { timeout: 15000 });
    results.loadTime = ((Date.now() - start) / 1000).toFixed(1);
    results.statusCode = res.status;
    results.htmlSize = Math.round(Buffer.byteLength(res.body) / 1024);
    results.https = res.headers.location
      ? res.headers.location.startsWith("https")
      : url.startsWith("https");
    html = res.body;
  } catch (e) {
    results.error = e.message;
    return results;
  }

  // Title
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    results.title = titleMatch[1].trim().replace(/\s+/g, " ");
    results.titleLen = results.title.length;
  }

  // Meta description
  const descMatch = html.match(
    /<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["'][^>]*>/i
  ) || html.match(
    /<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["'][^>]*>/i
  );
  if (descMatch) {
    results.metaDesc = descMatch[1].trim().replace(/\s+/g, " ");
    results.metaDescLen = results.metaDesc.length;
  }

  // H1s
  const h1Regex = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
  let h1Match;
  while ((h1Match = h1Regex.exec(html)) !== null) {
    results.h1s.push(h1Match[1].replace(/<[^>]+>/g, "").trim());
  }
  results.h1Count = results.h1s.length;

  // Images + alt tags
  const imgRegex = /<img[^>]*>/gi;
  let imgMatch;
  while ((imgMatch = imgRegex.exec(html)) !== null) {
    results.imgTotal++;
    if (!/alt=["'][^"']+["']/i.test(imgMatch[0])) {
      results.imgMissingAlt++;
    }
  }

  // Scripts
  results.scriptCount = (html.match(/<script[\s>]/gi) || []).length;

  // Canonical
  results.hasCanonical = /<link[^>]*rel=["']canonical["'][^>]*>/i.test(html);

  // Viewport
  results.hasViewport = /<meta[^>]*name=["']viewport["'][^>]*>/i.test(html);

  // Robots.txt
  try {
    const parsed = new URL(url);
    const robotsUrl = `${parsed.protocol}//${parsed.host}/robots.txt`;
    const robotsRes = await fetch(robotsUrl, { timeout: 5000 });
    results.hasRobots = robotsRes.status === 200 && robotsRes.body.length > 10;
  } catch {
    results.hasRobots = false;
  }

  // Sitemap
  try {
    const parsed = new URL(url);
    const sitemapUrl = `${parsed.protocol}//${parsed.host}/sitemap.xml`;
    const sitemapRes = await fetch(sitemapUrl, { timeout: 5000 });
    results.hasSitemap =
      sitemapRes.status === 200 && sitemapRes.body.includes("<urlset");
  } catch {
    results.hasSitemap = false;
  }

  return results;
}

module.exports = { scan };
