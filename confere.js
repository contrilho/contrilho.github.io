// Confere tributos.json antes de ir ao ar e refaz app/tributos.js. Uso: node confere.js
const fs = require('fs'), cp = require('child_process'), {validaTrib} = require('./app/calc.js'), erro = m => { console.error('RECUSADO: ' + m); process.exit(1); };
let n, a; try { n = JSON.parse(fs.readFileSync('tributos.json', 'utf8')); } catch { erro('o arquivo não é um JSON válido'); }
if (!validaTrib(n)) erro('há campo faltando, fora do formato ou com valor absurdo');
try { a = JSON.parse(cp.execSync('git show origin/HEAD:tributos.json 2>/dev/null || git show HEAD:tributos.json', {encoding: 'utf8', shell: '/bin/bash'})); } catch {}
if (a) {
  if (n.v < a.v || n.conferido < a.conferido) erro('v e conferido não podem voltar');
  const {v: x, conferido: c1, ...p} = n, {v: y, conferido: c2, ...q} = a; if (JSON.stringify(p) !== JSON.stringify(q) && n.v <= a.v) erro('mudou conteúdo: aumente v');
  const anda = (o, z, k) => { for (const i in z) { if (typeof z[i] === 'number' && typeof o?.[i] === 'number' && z[i] && o[i] !== z[i]) { const d = o[i] / z[i] - 1; console.log(`${k}${i}: ${z[i]} -> ${o[i]} (${(d * 100).toFixed(1)}%)`); if (Math.abs(d) > .35 && !process.argv.includes('--mudanca-grande')) erro('mudança acima de 35% em ' + k + i); } else if (z[i] && typeof z[i] === 'object') anda(o?.[i], z[i], k + i + '.'); } }; anda(n.anos, a.anos, 'anos.'); anda(n.limmei, a.limmei, 'limmei.');
  for (const y in a.anos) if (!n.anos[y]) erro('sumiu o ano ' + y);
}
fs.writeFileSync('app/tributos.js', '/* Gerado de tributos.json. Não edite aqui. */\nconst TRIB0 = ' + JSON.stringify(n) + ";\nif (typeof module !== 'undefined') module.exports = TRIB0;\n"); console.log('APROVADO', n.v, n.conferido);
