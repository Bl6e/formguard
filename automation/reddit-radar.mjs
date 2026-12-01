import fs from "node:fs";
import path from "node:path";

const QUERIES = [
  "Typio Form Recovery alternative",
  "Lazarus form recovery chrome",
  "lost everything I typed chrome extension",
  "auto save form text extension"
];

const REPLY_TEMPLATE =
  "I hit this exact Manifest V3 gap after Typio stopped working, so I built a tiny 100% local MV3 extension called FormGuard (stores only in chrome.storage.local, strictly skips passwords/cards). Free tier keeps your last 10 drafts automatically—happy to share the link if helpful!";

async function fetchRedditLeads(query) {
  const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=new&t=month&limit=8`;
  const res = await fetch(url, {
    headers: { "User-Agent": "FormGuardRadar/1.0 (personal indie research)" }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for "${query}"`);
  const json = await res.json();
  return (json?.data?.children || []).map((c) => ({
    id: c.data.id,
    subreddit: c.data.subreddit_name_prefixed,
    title: c.data.title,
    url: `https://www.reddit.com${c.data.permalink}`,
    created: new Date(c.data.created_utc * 1000).toISOString().slice(0, 10),
    query
  }));
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run");
  const seen = new Map();

  if (isDryRun) {
    seen.set("sample1", {
      id: "sample1",
      subreddit: "r/chrome_extensions",
      title: "[Sample] Looking for a Manifest V3 replacement for Typio Form Recovery",
      url: "https://www.reddit.com/r/chrome_extensions/",
      created: new Date().toISOString().slice(0, 10),
      query: QUERIES[0]
    });
  } else {
    for (const q of QUERIES) {
      try {
        const items = await fetchRedditLeads(q);
        for (const item of items) {
          if (!seen.has(item.id)) seen.set(item.id, item);
        }
      } catch (err) {
        console.warn(`Skipping query "${q}": ${err.message}`);
      }
    }
  }

  const leads = [...seen.values()].slice(0, 25);
  const lines = [
    `# FormGuard Daily Reddit Leads (${new Date().toISOString().slice(0, 10)})`,
    "",
    `Found **${leads.length}** high-intent posts. Pick 2–3 relevant threads and reply naturally (never spam!).`,
    "",
    "## Suggested Helpful Reply Template",
    `> ${REPLY_TEMPLATE}`,
    "",
    "## Fresh Threads",
    ""
  ];

  for (const lead of leads) {
    lines.push(`- **[${lead.subreddit}]** (${lead.created}) [${lead.title}](${lead.url}) — _matched: ${lead.query}_`);
  }

  const outPath = path.resolve("automation/daily-leads.md");
  fs.writeFileSync(outPath, lines.join("\n") + "\n", "utf8");
  console.log(`Wrote ${leads.length} lead(s) to ${outPath}`);
}

main();
