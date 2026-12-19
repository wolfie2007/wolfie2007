const fmt = options => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
const month = fmt({ month: "short" });
const date = fmt({ month: "short", day: "numeric" });
const full = fmt({ month: "short", day: "numeric", year: "numeric" });
const sum = days => days.reduce((n, day) => n + day.count, 0);
const round = n => +n.toFixed(2);

export function renderStats(calendar) {
  const days = calendar.weeks.flatMap(w => w.contributionDays)
    .map(({date, contributionCount}, i) => ({ time: new Date(date), count: contributionCount, i }));
  if (!days.length) throw new Error("Missing GitHub contribution calendar");

  const groups = [];
  for (const day of days) {
    if (!groups.length || day.time.getUTCDate() === 1) groups.push([]);
    groups.at(-1).push(day);
  }
  const maxDay = Math.max(1, ...days.map(d => d.count));
  const maxMonth = Math.max(1, ...groups.map(sum));
  const step = 362 / groups.length;
  const point = (i,r) => {
    const angle = 2 * Math.PI * i / days.length;
    return [round(570 + r * Math.sin(angle)), round(171 - r * Math.cos(angle))];
  };
  const ray = (i,a,b) => "M" + point(i,a) + "L" + point(i,b);
  const readout = (slice, overview=false) => {
    const first = slice[0].time, last = slice.at(-1).time;
    const range = (first.getUTCFullYear() === last.getUTCFullYear() ? date : full).format(first)
      + " – " + full.format(last);
    const best = slice.reduce((a,b) => a.count >= b.count ? a : b);
    const total = sum(slice);
    const active = slice.filter(d => d.count > 0).length;
    return `<g class="readout${overview ? ' overview' : ''}">
<text x="28" y="42" class="small">${range}</text>
<text x="24" y="126" class="big">${total.toLocaleString("en-US")}</text>
<text x="28" y="157" class="label">contribution${total===1?'':'s'}</text>
<text x="28" y="192" class="small">${best.count ? 'Best day · '+date.format(best.time)+' ('+best.count+')' : 'No activity'}</text>
<text x="570" y="174" class="center">${active}</text>
<text x="570" y="197" text-anchor="middle" class="small">active day${active===1?'':'s'}</text>
</g>`;
  };

  const controls = groups.map((slice,j) => {
    const start = slice[0].i, end = start + slice.length;
    const name = month.format(slice[0].time);
    const x = round(28 + j * step);
    const h = round(64 * sum(slice) / maxMonth);
    const bars = slice.map(({i,count}) => {
      const size = Math.sqrt(count / maxDay);
      const r = 86 + size * 55;
      const color = count ? "url(#heat)" : "#46474b";
      return `<path fill="${color}" d="M${point(i+.1,76)}L${point(i+.1,r)}L${point(i+.9,r)}L${point(i+.9,76)}Z"/>`;
    }).join("");
    // A transparent annulus sector extends each day's narrow stroke into a touch target.
    const arc = slice.length > days.length / 2 ? 1 : 0;
    const sector = `M${point(start,65)}L${point(start,166)}A166 166 0 ${arc} 1 ${point(end,166)}L${point(end,65)}A65 65 0 ${arc} 0 ${point(start,65)}Z`;
    const [tx,ty] = point((start+end)/2,155);
    const printLabel = slice.length / days.length > .055 || (j===groups.length-1 && groups[0][0].time.getUTCMonth()===slice[0].time.getUTCMonth());
    return `<g class="month" tabindex="0" role="group" aria-label="${full.format(slice[0].time)} through ${full.format(slice.at(-1).time)}, ${sum(slice)} contributions">
<g class="data">
<g>${bars}</g>
<path d="${ray(start,68,73)}" stroke="#828188"/>
${printLabel ? `<text x="${tx}" y="${round(ty+4)}" text-anchor="middle" class="tick">${name}</text>` : ""}
<rect x="${round(x+3)}" y="${round(286-h)}" width="${round(step-6)}" height="${Math.max(h,2)}" rx="2" fill="${h?'#ff7445':'#525257'}"/>
${j%3===0 || (j===groups.length-1 && j%3>1) ? `<text x="${round(x+step/2)}" y="311" text-anchor="middle" class="tick">${name}</text>` : ""}
</g>
<path d="${sector}" class="sector" fill="transparent"/>
<rect x="${x}" y="211" width="${round(step)}" height="110" fill="transparent"/>
${readout(slice)}
</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 748 342" aria-labelledby="title desc">
<title id="title">${sum(days)} GitHub contributions</title>
<desc id="desc">Each spoke is one day, clockwise from the top. Bars show monthly totals. Hover, tap or tab through months to inspect them.</desc>
<style>
text{font-family:Arial,sans-serif;fill:#f6f4ed;pointer-events:none}
.big{font-size:90px;font-weight:600;letter-spacing:-5px}
.label{font-size:23px;letter-spacing:-.6px}
.small{font-size:17px;fill:#b8b8bb}
.center{font-size:43px;letter-spacing:-2px;text-anchor:middle}
.tick{font-size:14px;fill:#b8b8bb}
.month{cursor:pointer;outline:none}
.month:is(:hover,:focus) .sector{fill:#ff8a5415}
.month:is(:hover,:focus) .tick{fill:white}
.month:focus-visible .sector{stroke:#ffbd78}
.month .readout{display:none}
.months:has(.month:is(:hover,:focus)) .data{opacity:.24}
.months:has(.month:is(:hover,:focus)) + .overview{display:none}
.months .month:hover .data,.months:not(:has(.month:hover)) .month:focus .data{opacity:1}
.month:hover .readout,.months:not(:has(.month:hover)) .month:focus .readout{display:inline}
.month:is(:focus,:hover) .data rect{fill:#ffbd78;stroke:#fff1db}
@media(prefers-reduced-motion:no-preference){.data{transition:opacity .16s}}
</style>
<defs>
<radialGradient id="heat" gradientUnits="userSpaceOnUse" cx="570" cy="171" r="141">
<stop offset=".53" stop-color="#f64620"/><stop offset=".78" stop-color="#ff9845"/><stop offset="1" stop-color="#ffe2a1"/>
</radialGradient>
</defs>
<rect width="748" height="342" rx="20" fill="#101113"/>
<circle cx="570" cy="171" r="66" stroke="#333438" fill="none"/>
<g class="months">${controls.join("\n")}</g>
${readout(days,true)}
</svg>`;
}
