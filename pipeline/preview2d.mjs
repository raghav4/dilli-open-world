// Quick 2D sanity plot of the raw OSM data -> SVG
import fs from 'fs';
import { gunzipSync } from 'zlib';
const R = +(process.argv[2] || 420), out = process.argv[3] || 'pipeline/raw/preview.svg';
const LAT0 = 28.63282, LON0 = 77.21954;
const kx = 111320 * Math.cos(LAT0 * Math.PI / 180), kz = 110800;
const P = g => [(g.lon - LON0) * kx, -(g.lat - LAT0) * kz];
const E = JSON.parse(gunzipSync(fs.readFileSync('pipeline/raw/delhi_osm.json.gz'))).elements;
let s = '';
const path = (g, close) => 'M' + g.map(q => P(q).map(v => v.toFixed(1)).join(',')).join('L') + (close ? 'Z' : '');
const W = { secondary: 12, tertiary: 10, residential: 6, living_street: 5, service: 3, pedestrian: 4, unclassified: 6, secondary_link: 6 };
for (const e of E) { const t = e.tags || {}; if (e.type == 'way' && t.leisure) s += `<path d="${path(e.geometry, 1)}" fill="#bfe3b0"/>`; }
for (const e of E) { const t = e.tags || {}; if (e.type == 'way' && t.highway) { const w = W[t.highway] || 1; s += `<path d="${path(e.geometry)}" fill="none" stroke="${w > 1 ? (t.tunnel ? '#c9c' : '#aaa') : '#e8a'}" stroke-width="${w}"/>`; } }
for (const e of E) { const t = e.tags || {}; const b = t.building || t['building:part']; if (!b || e.type == "node") continue; const col = t['building:part'] ? '#f90' : '#357'; const gs = e.type == 'way' ? [e.geometry] : (e.members || []).filter(m => m.geometry).map(m => m.geometry); for (const g of gs) s += `<path d="${path(g, 1)}" fill="${col}" fill-opacity=".45" stroke="${col}" stroke-width=".6"/>`; if (t.name && gs[0]) { const c = P(gs[0][0]); s += `<text x="${c[0]}" y="${c[1]}" font-size="${R / 70}" fill="#000">${t.name.replace(/[<&]/g, '')}</text>`; } }
for (const e of E) if (e.type == 'node' && e.tags?.railway == 'subway_entrance') { const c = P(e); s += `<circle cx="${c[0]}" cy="${c[1]}" r="3" fill="red"/>`; }
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-R} ${-R} ${2 * R} ${2 * R}" width="1400" height="1400"><rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" fill="#fff"/>${s}</svg>`);
