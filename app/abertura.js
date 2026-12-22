/* Abertura do Contrilho: o trilho se desenha, toca o sino e mostra o versículo do dia. Toque para pular. */
{
const P = window.Ponte, V = [['Entrega ao Senhor as tuas obras, e teus desígnios serão estabelecidos.','Provérbios 16:3'],['Quem é fiel no pouco, também é fiel no muito.','Lucas 16:10'],['Mas buscai primeiro o seu reino e a sua justiça, e todas estas coisas vos serão acrescentadas.','Mateus 6:33'],['Ora, além disso, o que se requer nos despenseiros é que cada um seja encontrado fiel.','1 Coríntios 4:2'],['Do Senhor é a terra e a sua plenitude; o mundo e aqueles que nele habitam.','Salmos 24:1'],['A bênção do Senhor é que enriquece; e ele não a faz seguir de dor alguma.','Provérbios 10:22'],['Procura conhecer o estado das tuas ovelhas; cuida bem dos teus rebanhos.','Provérbios 27:23'],['E tudo quanto fizerdes, fazei-o de coração, como ao Senhor, e não aos homens.','Colossenses 3:23'],['Meu Deus suprirá todas as vossas necessidades segundo as suas riquezas na glória em Cristo Jesus.','Filipenses 4:19'],['Entrega o teu caminho ao Senhor; confia nele, e ele tudo fará.','Salmos 37:5'],['A alma generosa prosperará, e o que regar também será regado.','Provérbios 11:25'],['Este é o dia que o Senhor fez; regozijemo-nos, e alegremo-nos nele.','Salmos 118:24']];
const L = k => { try { return localStorage.getItem(k); } catch { return null; } };
window.ABRE = {on: k => L('ct-' + k) !== '0', poe: (k, v) => { try { localStorage.setItem('ct-' + k, v ? '1' : '0'); } catch {} }};
let viu = false; try { viu = !!sessionStorage.getItem('ct-viu'); sessionStorage.setItem('ct-viu', '1'); } catch {}
const fim = () => { try { P?.abriu(); } catch {} };
// No navegador, o som só toca quando ele deixa.
const toca = () => { try { if (P && !P.ios) return P.som(); const A = window.AudioContext; if (!A || !navigator.userActivation?.hasBeenActive) return; const c = new A(); [[.05,392],[.38,523.25],[.71,659.25],[1.08,783.99]].forEach(([q, f]) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + q; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + 1.6); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.7); }); setTimeout(() => c.close(), 3500); } catch {} };
if (viu && !P) fim(); else {
  const d = new Date(), v = V[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % V.length], e = document.createElement('div'), ver = ABRE.on('verso'); e.id = 'abre';
  e.innerHTML = `<svg viewBox="30 22 152 164" aria-hidden="true"><path pathLength="1" d="M154 62 L130 42 H88 L50 80 V120 L88 158 H142"/><circle class="e1" cx="154" cy="62" r="19"/><circle class="e2" cx="142" cy="158" r="21"/></svg><b>Contrilho</b>${ver ? `<p>${v[0]}<small>${v[1]}</small></p>` : ''}`;
  document.body.append(e); let foi = 0; const sai = () => { if (foi++) return; e.classList.add('sai'); fim(); setTimeout(() => e.remove(), 380); };
  e.addEventListener('click', sai); setTimeout(sai, ver ? 4200 : 2600); if (ABRE.on('som')) toca();
}
}
