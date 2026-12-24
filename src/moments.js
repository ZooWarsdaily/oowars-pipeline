// Zoo Wars – when do the eliminations happen in a video? (used by src/tiktokcut.js, added 24/12/2026)
// The games are never touched: the 3D games are replayed silently from their number (exact replay, no drawing), and the
// 2D render reports its own elimination times (render.info.outs). Result: { t: [seconds], n: players still in before the first elimination, dur }.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const L = require('./lib');
const TYPE = { 'hot-potato-3d': 'boom', 'musical-chairs-3d': 'kick', 'infection-3d': 'infect' };

const serve = DIR => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200); fs.createReadStream(f).pipe(r); }); s.listen(0, () => ok(s)); });

async function moments(v) {
  const dur = v.qc && v.qc.duration;
  if (v.game === 'arena2d') { const o = v.render && v.render.info && v.render.info.outs; return o && o.length ? { t: o, n: 6, dur } : null; }
  const type = TYPE[v.game], G = L.config().production.games[v.game]; if (!type || !G) return null;
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const srv = await serve(path.join(L.P.root, G.dir)), br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const p = await br.newPage(); await p.route(/googleapis|gstatic/, r => r.abort());
    const roster = v.plan.roster || ['lion', 'tiger', 'bear', 'wolf', 'gorilla', 'fox', 'bull', 'panda'];
    await p.goto(`http://localhost:${srv.address().port}/index.html?roster=${roster.join(',')}`); await p.waitForFunction(() => typeof createGame === 'function');
    /* eslint-disable no-undef */
    const r = await p.evaluate(([seed, isVoid, type]) => {
      const G = createGame(seed, { void: isVoid }), t = []; let n = 0;
      while (!G.done && n++ < 60 * 150) { G.advance(1 / 60); for (const e of G.ev) if (e.type === type && !(type === 'infect' && e.from < 0)) t.push(+G.vt.toFixed(2)); G.ev.length = 0; }
      return { t, winner: G.winner && G.winner.k, end: G.vt };
    }, [v.selection.seed, v.plan.theme === 'space', type]);
    // the replay must be the game of the video, or we do not use it
    if (r.winner !== (v.plan.winner || v.selection.metrics.winner) || (dur && Math.abs(r.end - dur) > 0.5)) { L.log('moments', `${v.id}: replay does not match the video`, { r, dur }); return null; }
    return { t: r.t, n: roster.length - (type === 'infect' ? 1 : 0), dur: dur || r.end };
  } finally { await br.close(); srv.close(); }
}
module.exports = { moments };
if (require.main === module) moments(L.loadRegistry().videos[process.argv[2]]).then(m => console.log(JSON.stringify(m)));
