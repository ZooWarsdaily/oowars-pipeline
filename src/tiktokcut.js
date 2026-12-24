// Zoo Wars – TikTok-only copy of a game video (<id>-tt.mp4). Post-production only: the game, its render and the
// validated file are untouched; YouTube keeps the validated file. The copy has its own quality control; a copy that
// fails it is never published (payload uses the normal file).
// config.buffer.channels.tiktok.openings = [{ experiment, from, to, mode, … }], first entry whose dates hold the video:
//   mode 'trim'   : starts trimStartSec later (test T3, until 26/12/2026)
//   mode 'teaser' : opens on teaserBefore + teaserAfter seconds around a strong elimination, then the video from resumeAtSec
//                   (test T11). The elimination is an early one: the winner is never shown.
//   mode 'short'  : keeps only the end of the game, from an elimination, maxSec seconds at most (test T12)
// No entry: no copy, TikTok gets the normal file. 'teaser' and 'short' fall back to the normal file if the moments are unknown.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const L = require('./lib');

const AG = 'tiktokcut';
const cutName = id => id + '-tt.mp4';
function openingFor(cfg, v) {
  if (v.game === 'standings') return null;
  return (cfg.buffer.channels.tiktok.openings || []).find(o => v.date >= o.from && (!o.to || v.date <= o.to)) || null;
}
// parts of the validated file to join: [[start, end], …] in seconds, on whole frames
function partsFor(o, dur, m, is2d) {
  const f = x => Math.round(x * 30) / 30;
  if (o.mode === 'trim') return [[f(o.trimStartSec), dur]];
  if (!m || m.t.length < 3) return null;
  if (o.mode === 'teaser') {
    // an early elimination, never the first one, that leaves at least 4 animals in: the one that follows the previous one most closely
    const c = m.t.map((t, i) => ({ t, gap: i ? t - m.t[i - 1] : 99, i })).filter(x => x.i >= 1 && x.i <= m.n - 5);
    if (!c.length) return null;
    const x = c.sort((a, b) => a.gap - b.gap)[0];
    return [[f(x.t - o.teaserBefore), f(x.t + o.teaserAfter)], [f((is2d ? o.resumeAt2dSec : o.resumeAtSec) || 0), dur]];
  }
  if (o.mode === 'short') { const t = m.t.find(x => dur - (x - o.leadSec) <= o.maxSec); return t === undefined ? null : [[f(t - o.leadSec), dur]]; }
  return null;
}

function check(cfg, f, expected, o) {
  const Q = cfg.qc, problems = []; let pr = {};
  try { pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', f]).toString()); } catch (e) { problems.push('ffprobe cannot read the cut'); }
  const vs = (pr.streams || []).find(s => s.codec_type === 'video'), as = (pr.streams || []).find(s => s.codec_type === 'audio');
  const dur = +(pr.format && pr.format.duration || 0), size = fs.existsSync(f) ? fs.statSync(f).size : 0;
  const fps = vs ? eval(vs.avg_frame_rate) : 0;
  if (!vs) problems.push('no video stream'); else {
    if (vs.width !== Q.width || vs.height !== Q.height) problems.push(`resolution ${vs.width}x${vs.height}`);
    if (vs.codec_name !== Q.videoCodec) problems.push('video codec ' + vs.codec_name);
    if (vs.pix_fmt !== 'yuv420p') problems.push('pixel format ' + vs.pix_fmt);
    if (fps < Q.minFps || fps > Q.maxFps) problems.push('fps ' + fps);
  }
  if (!as) problems.push('no audio stream'); else if (as.codec_name !== Q.audioCodec) problems.push('audio codec ' + as.codec_name);
  if (dur < (o.mode === 'short' ? 12 : Q.minDuration) || dur > Q.maxDuration) problems.push('duration ' + dur.toFixed(1) + ' s');
  if (Math.abs(dur - expected) > 0.5) problems.push(`duration ${dur.toFixed(2)} s, expected ${expected.toFixed(2)} s`);
  if (size > Q.maxSizeMB * 1048576) problems.push('size ' + (size / 1048576).toFixed(1) + ' MB');
  try { const e = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); if (e.trim()) problems.push('decode errors: ' + e.slice(0, 200)); }
  catch (e) { problems.push('decode failed: ' + String(e.stderr || e).slice(0, 200)); }
  const sha = fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : '';
  return { at: L.nowParisISO(), ok: !problems.length, problems, duration: +dur.toFixed(2), sizeMB: +(size / 1048576).toFixed(2), sha256: sha };
}

// joins the parts (short sound fades at the cuts, no picture effect)
function encode(src, parts, out) {
  const g = [], n = parts.length;
  parts.forEach(([a, b], i) => {
    g.push(`[0:v]trim=start=${a.toFixed(4)}:end=${b.toFixed(4)},setpts=PTS-STARTPTS[v${i}]`);
    g.push(`[0:a]atrim=start=${a.toFixed(4)}:end=${b.toFixed(4)},asetpts=PTS-STARTPTS,afade=t=in:d=0.03${i < n - 1 ? `,afade=t=out:st=${(b - a - .08).toFixed(3)}:d=0.08` : ''}[a${i}]`);
  });
  g.push(parts.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${n}:v=1:a=1[v][a]`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-filter_complex', g.join(';'), '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', '10M', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], { stdio: ['ignore', 'pipe', 'pipe'] });
}

// builds approved/<date>/<id>-tt.mp4 from the validated file (idempotent) and records its QC in the registry.
// Returns null when TikTok must get the normal file.
async function make(id) {
  const cfg = L.config(), v = L.loadRegistry().videos[id]; if (!v) L.die('unknown ' + id);
  const o = openingFor(cfg, v); if (!o) return null;
  if (!v.qc || !v.qc.ok || !v.approvedFile) L.die(`${id}: not validated, no TikTok cut`);
  const src = path.join(L.P.root, v.approvedFile), out = path.join(path.dirname(src), cutName(id));
  if (v.tiktokCut && v.tiktokCut.qc && v.tiktokCut.qc.ok && v.tiktokCut.experiment === o.experiment && !v.tiktokCut.overlay && fs.existsSync(out)) return v.tiktokCut;
  const is2d = v.game === 'arena2d'; let m = null;
  if (o.mode !== 'trim') try { m = await require('./moments').moments(v); } catch (e) { L.log(AG, `${id}: moments failed: ${String(e.message || e).slice(0, 160)}`); }
  const parts = partsFor(o, v.qc.duration, m, is2d);
  if (!parts) { L.log(AG, `${id}: no usable moment for '${o.mode}', TikTok gets the normal file`); L.withRegistry(r => { delete r.videos[id].tiktokCut; }); return null; }
  encode(src, parts, out);
  const qc = check(cfg, out, parts.reduce((s, [a, b]) => s + b - a, 0), o);
  const cut = { file: path.relative(L.P.root, out), experiment: o.experiment || null, mode: o.mode, parts: parts.map(p => p.map(x => +x.toFixed(2))), coverMs: (is2d && o.coverMs2d) || o.coverMs || 3000, qc };
  L.withRegistry(r => { r.videos[id].tiktokCut = cut; });
  L.log(AG, `${id}: TikTok ${o.mode} ${JSON.stringify(cut.parts)} ${qc.ok ? 'ok' : 'QC FAILED'}`, qc.problems);
  return cut;
}

module.exports = { make, openingFor, partsFor, cutName };
if (require.main === module) make(process.argv[2]).then(c => console.log(JSON.stringify(c, null, 1)));
