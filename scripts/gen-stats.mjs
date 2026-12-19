import { fontFaceStyle } from "./lib/svg.mjs";

const month = new Intl.DateTimeFormat("en-US", {month:"short", timeZone:"UTC"});
const monthYear = new Intl.DateTimeFormat("en-US", {month:"short", year:"numeric", timeZone:"UTC"});
const round = n => Number(n.toFixed(1));

// Each column runs from Sunday at the front to Saturday at the back.
// The far edge is the weekly total. Intermediate contours interpolate
// between the actual end-of-day totals without overshooting them.
export function renderStats({ totalContributions, weeks }) {
  const columns = weeks.map(({ contributionDays }) => {
    const days = Array(7).fill(0);
    for (const day of contributionDays) {
      days[new Date(day.date).getUTCDay()] = day.contributionCount;
    }
    return days.map((_, i) => days.slice(0, i + 1).reduce((a,b) => a+b, 0));
  });
  const active = weeks.flatMap(w => w.contributionDays).filter(d => d.contributionCount > 0).length;
  const totals = columns.map(c => c[6]);
  const peak = Math.max(0, ...totals);
  const best = totals.indexOf(peak);
  const step = 630 / Math.max(1, columns.length - 1);
  const x = (i, depth) => round(26 + i * step + depth * 11);
  const y = (count, depth) => round(246 - depth * 9 - 133 * count / (peak || 1));
  const layers = [];
  for (let row = 24; row >= 0 && columns.length; row--) {
    const depth = row / 4;
    const d = Math.floor(depth);
    const values = columns.map(c => c[d] + (depth-d) * (c[Math.ceil(depth)] - c[d]));
    const points = values.map((v,i) => [x(i,depth), y(v,depth)]);
    let line = "M" + points[0];
    for (let i=1; i<points.length; i++) {
      const [a,b] = points[i-1], [u,v] = points[i];
      const mid = round((a+u)/2);
      line += `C${mid} ${b} ${mid} ${v} ${u} ${v}`;
    }
    const floor = y(0,depth);
    layers.push(`<path d="${line}V${floor}H${points[0][0]}Z" fill="url(#rock)"/>
<path d="${line}" fill="none" stroke="url(#height)" stroke-width="${row===24?2.2:row%4===0?1.45:.8}" opacity="${row%4===0?1:.56}"/>`);
  }

  const ticks = [];
  for (let i=0; i<columns.length; i++) {
    const major = i%13===0 || i===columns.length-1;
    ticks.push(`<path d="M${x(i,0)} 252v${major?6:3}" stroke="${major?'#bbc7e5':'#42516d'}"/>`);
    if (major && (i===columns.length-1 || columns.length-1-i>4)) {
      const day = weeks[i].contributionDays[0];
      ticks.push(`<text x="${x(i,0)}" y="280" text-anchor="${i===0?'start':'middle'}">${(i===0 || i===columns.length-1 ? monthYear : month).format(new Date(day.date))}</text>`);
    }
  }
  const total = totalContributions.toLocaleString("en-US");
  // Reserve extra space if a peak would run into the heading.
  const px = x(best,6);
  const crowded = totals.some((n,i) => x(i,6)<355 && y(n,6)<152);
  const offset = crowded || (peak && px < 465) ? 120 : 0;
  const peakDate = best < 0 ? "" : new Date(weeks[best].contributionDays[0].date)
    .toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
  return `<svg viewBox="0 0 748 ${298+offset}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc">
<title id="title">${total} contributions over the past year on ${active} days</title>
<desc id="desc">Each ridge adds one day of activity, from Sunday in front to the full week at the back. Peak week: ${peak}.</desc>
<style>
${fontFaceStyle()}
text{font:17px JBM,monospace;fill:#afbad1}
.white{fill:#f7f8ff}
</style>
<defs>
<linearGradient id="rock" gradientUnits="userSpaceOnUse" x2="0" y1="59" y2="246">
<stop stop-color="#ba593a"/><stop offset=".27" stop-color="#713352"/><stop offset=".58" stop-color="#263274"/><stop offset="1" stop-color="#0a1121"/>
</linearGradient>
<linearGradient id="height" gradientUnits="userSpaceOnUse" x2="0" y1="59" y2="246">
<stop stop-color="#fff3bd"/><stop offset=".18" stop-color="#ff9460"/><stop offset=".36" stop-color="#ff95b0"/><stop offset=".57" stop-color="#aaa2ff"/><stop offset=".78" stop-color="#669aff"/><stop offset="1" stop-color="#335187"/>
</linearGradient>
</defs>
<rect width="748" height="${298+offset}" rx="17" fill="#090e19"/>
<text x="25" y="73" class="white" style="font-size:58px;font-weight:bold;letter-spacing:-3px">${total}</text>
<text x="28" y="105" class="white" style="font-size:19px">contributions this past year</text>
<text x="28" y="134">${active} active days</text>
<g transform="translate(0 ${offset})">
${layers.join("\n")}
${ticks.join("\n")}
${peak ? `<path d="M${px} 59V34H${px>=465?px-15:px+15}" fill="none" stroke="#ffa67a"/>
<circle cx="${px}" cy="59" r="8" fill="#ff9866" opacity=".23"/>
<circle cx="${px}" cy="59" r="3.6" fill="#fff4c8"/>
<text x="${px>=465?px-23:px+23}" y="39" text-anchor="${px>=465?'end':'start'}" style="fill:#ffc29b">Peak ${peak} · week of ${peakDate}</text>` : ""}
</g>
</svg>`;
}
