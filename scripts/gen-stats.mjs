const format = options => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
const day = format({ month: "short", day: "numeric" });
const month = format({ month: "short", year: "numeric" });
const weekday = format({ weekday: "short" });
const sum = days => days.reduce((n,d) => n + d.contributionCount, 0);
const round = n => Math.round(n * 10) / 10;

function frame(height, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 ${height}" role="img">
<title>${title}</title>
<style>
text{font:17px Arial,sans-serif;fill:#a7afbf}
.big{font-size:62px;font-weight:600;letter-spacing:-3px;fill:#fafafa}
.label{font-size:20px;fill:#eef0f6}
@media(prefers-reduced-motion:no-preference){
.trace{animation:draw 1.5s ease-out}
@keyframes draw{from{stroke-dasharray:0 1}to{stroke-dasharray:1 1}}
}
</style>
<rect width="760" height="${height}" rx="18" fill="#101218"/>
${body}
</svg>\n`;
}

// The line accumulates contributions. The bars show each week's additions.
export function renderStats({weeks}) {
  const totals = weeks.map(w => sum(w.contributionDays));
  const total = totals.reduce((n,v) => n+v,0);
  const max = Math.max(1, ...totals);
  const step = 700 / totals.length;
  let line = "M30 157", running = 0, y = 157;
  const bars = [], labels = [];
  for (const [i,n] of totals.entries()) {
    running += n;
    const next = round(157 - 118 * running / (total || 1));
    const cx = round(30 + (i+.5)*step);
    // Horizontal tangents preserve quiet weeks and avoid false peaks.
    line += `C${cx} ${y} ${cx} ${next} ${round(30+(i+1)*step)} ${next}`;
    y = next;
    const height = round(2 + 29*n/max);
    bars.push(`<path d="M${cx} 202v-${height}" stroke="${n?'#a5aeff':'#414552'}"/>`);
  }
  for (let i=0; i<=4; i++) {
    const w = weeks[Math.round((weeks.length-1)*i/4)];
    const date = new Date(w.contributionDays[0].date);
    labels.push(`<text x="${30+175*i}" y="234" text-anchor="${i===0?'start':i===4?'end':'middle'}">${month.format(date)}</text>`);
  }
  return frame(254, `${total} contributions in the past year. Running total above weekly counts.`, `
<defs>
<linearGradient id="sky" x2="0" y2="1">
<stop stop-color="#9c91ff" stop-opacity=".85"/><stop offset=".47" stop-color="#5d54ff" stop-opacity=".53"/><stop offset="1" stop-color="#3744fc" stop-opacity="0"/>
</linearGradient>
<linearGradient id="ink">
<stop stop-color="#666fb6"/><stop offset=".6" stop-color="#c7c3ff"/><stop offset="1" stop-color="#fff"/>
</linearGradient>
<pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse">
<circle cx="1" cy="1" r=".75" fill="#101218"/>
</pattern>
</defs>
<path d="${line}V170H30Z" fill="url(#sky)"/>
<path d="${line}V170H30Z" fill="url(#grain)" opacity=".6"/>
<path d="${line}" stroke="url(#ink)" fill="none" stroke-width="3" class="trace" pathLength="1"/>
<circle cx="730" cy="${y}" r="12" fill="#bab5ff" opacity=".22"/>
<circle cx="730" cy="${y}" r="5" fill="#fff"/>
<text x="26" y="74" class="big">${total.toLocaleString("en-US")}</text>
<text x="30" y="105" class="label">contributions in the past year</text>
<g stroke-width="${round(step*.48)}" stroke-linecap="round">${bars.join("\n")}</g>
${labels.join("\n")}`);
}

export function renderDays({weeks}, count) {
  const days = weeks.flatMap(w => w.contributionDays).slice(-count);
  const total = sum(days);
  const peak = Math.max(1,...days.map(d=>d.contributionCount));
  const step = 704 / days.length;
  const range = [days[0], days.at(-1)].map(d => day.format(new Date(d.date))).join(" – ");
  const bars = days.map(({date,contributionCount:n},i) => {
    const x = round(28 + (i+.5)*step);
    const h = round(84*n/peak);
    const width = Math.min(42,round(step*.58));
    const label = count===7 ? weekday.format(new Date(date)) : day.format(new Date(date));
    return `<rect x="${round(x-width/2)}" y="${169-h}" width="${width}" height="${h+3}" rx="3" fill="${n===peak?'#fafafa':n?'#a5aeff':'#464958'}"/>
${count===7 || n ? `<text x="${x}" y="${159-h}" text-anchor="middle">${n}</text>` : ""}
${count===7 || [1,8,15,22,28].includes(i) ? `<text x="${x}" y="200" text-anchor="middle">${label}</text>` : ""}`;
  });
  return frame(218, `${range} · ${total} contributions`, `
<text x="28" y="39" class="label">${total} contribution${total===1?'':'s'}</text>
<text x="732" y="39" text-anchor="end">${range}</text>
${bars.join("\n")}`);
}
