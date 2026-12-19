import { writeFileSync } from "node:fs";
import { fetchUserData } from "./lib/github.mjs";
import { renderStats, renderDays } from "./gen-stats.mjs";

const login = process.env.PROFILE_LOGIN || "wolfie2007";
const token = process.env.GH_PAT || process.env.GITHUB_TOKEN;
if (!token) throw new Error("Missing GH_PAT (or GITHUB_TOKEN) env var.");

const user = await fetchUserData(login, token);
const calendar = user.contributionsCollection.contributionCalendar;
const charts = {
  "stats.svg": renderStats(calendar),
  "month.svg": renderDays(calendar, 30),
  "week.svg": renderDays(calendar, 7),
};
for (const [name, svg] of Object.entries(charts)) {
  writeFileSync(new URL("../" + name, import.meta.url), svg);
}
