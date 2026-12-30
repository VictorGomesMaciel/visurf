/* ESCOLINHA: lições curtas, da primeira linha até a onda de campeonato. Cada uma escolhe a onda certa e tem uma meta medida pela execução.
   Só conta o que ele fizer na mão (setas): o X serve de demonstração. */
export const LICOES = [
  { id: "linha", nome: "Correr a parede", tipo: "parede", mar: "medio", meta: 1, como: "Drope e fique 8 segundos na frente da espuma. Soltou a seta, a prancha volta pro meio da parede.", ok: e => e.linha >= 8 ? 0.9 : 0 },
  { id: "bomba", nome: "Bombear no ritmo", tipo: "parede", mar: "medio", meta: 1, como: "Aperte {cima} com a prancha no alto, solte embaixo, espere subir e repita. Segurar direto quase não rende. Emende 4 bombas boas.", ok: e => e.bombas >= 4 ? 0.6 + 0.07 * (e.bombas - 3) : 0 },
  { id: "cavada", nome: "Cavada", tipo: "cavada", mar: "medio", meta: 2, como: "Desça até o pé da onda e, com velocidade, segure a seta da parede. É a cavada que dá força pra manobra de cima.", ok: e => e.sub === "cavada" ? e.exec : 0 },
  { id: "batida", nome: "Batida", tipo: "cavada", mar: "medio", meta: 2, demo: true, como: "Depois da cavada, suba de frente e vire pra baixo lá na crista. Virou antes, sai um snap. Bem em pé e no alto, sai o re-entry.", ok: e => ["batida", "snap", "reentry", "tailslide", "volta360"].includes(e.sub) ? e.exec : 0 },
  { id: "rasgada", nome: "Rasgada na borda", tipo: "parede", mar: "medio", meta: 2, demo: true, como: "Comece a virar pra baixo no meio da parede, sem ir até o lip. Com {cima} junto a borda crava. Com {baixo}, vira layback.", ok: e => ["rasgada", "carve", "layback"].includes(e.sub) ? e.exec : 0 },
  { id: "cutback", nome: "Roundhouse cutback", tipo: "cheia", mar: "medio", meta: 1, demo: true, como: "Corra até o ombro, longe da espuma. No alto da parede, segure a seta de descer: arco completo, volta até a espuma e bate nela.", ok: e => e.sub === "roundhouse" ? e.exec : 0 },
  { id: "floater", nome: "Floater", tipo: "rapida", mar: "medio", meta: 1, demo: true, como: "Colado na espuma, chegue na crista de lado e com velocidade, segurando a seta da parede. Ele passa por cima.", ok: e => e.sub === "floater" ? e.exec : 0 },
  { id: "combo", nome: "Ligar manobras", tipo: "parede", mar: "medio", meta: 1, como: "Emende 3 manobras diferentes, com menos de 4 segundos entre elas. A cavada liga uma na outra.", ok: e => e.combo >= 3 ? e.exec : 0 },
  { id: "rabeta", nome: "Tail slide", tipo: "cavada", mar: "medio", meta: 1, como: "Chegue rápido na crista com {baixo} apertado e vire. A rabeta escapa. Solte {baixo} no meio do giro pra quilha engatar.", ok: e => e.sub === "tailslide" ? e.exec : 0 },
  { id: "tubo", nome: "Tubo", tipo: "tubular", mar: "medio", meta: 1, como: "Atrase com {baixo} perto da espuma até o lip cobrir. Segure a linha no meio e saia com {cima} quando o teto baixar. Fique 2 segundos.", ok: e => e.sub === "tubo" && e.seg >= 2 ? e.exec : 0 },
  { id: "aereo", nome: "Aéreo", tipo: "cavada", mar: "medio", meta: 1, como: "Cave fundo, suba reto e aperte {espaco} bem na hora em que chegar na crista. Caia na parede, de frente.", ok: e => e.sub === "aereo" ? e.exec : 0 },
  { id: "giro", nome: "Aéreo com giro", tipo: "cavada", mar: "grande", meta: 1, como: "No ar, uma seta gira, {baixo} segura a borda e roda mais rápido, X faz o varial. O giro tem embalo: solte um pouco antes de fechar.", ok: e => e.sub === "aereo" && (e.meias >= 1 || e.varial) ? e.exec : 0 },
  { id: "prova", nome: "Onda de campeonato", tipo: "mista", mar: "medio", meta: 1, como: "Tire 7.00 ou mais numa onda só. Manobra difícil, perto da espuma e variada.", ok: e => e.nota >= 7 ? 0.5 + 0.17 * (e.nota - 7) : 0 },
];
export const MINIMO = 0.45;
export const estrelas = q => q >= 0.82 ? 3 : q >= 0.64 ? 2 : 1;
export function criarEscola(guardado = {}) {
  const E = { atual: null, n: 0, melhor: 0, feito: { ...guardado } };
  E.iniciar = id => { E.atual = LICOES.find(l => l.id === id) || null; E.n = 0; E.melhor = 0; return E.atual; };
  E.sair = () => { E.atual = null; };
  /* e = o que acabou de acontecer. Devolve null (não era o que se pedia) ou { quase } ou { n, meta, passou, estrelas } */
  E.evento = e => { const L = E.atual; if (!L) return null; const q = L.ok(e); if (!q) return null;
    if (e.assist) return { demo: true }; if (q < MINIMO) return { quase: true };
    E.n++; E.melhor = Math.max(E.melhor, q); const passou = E.n >= L.meta, s = estrelas(E.melhor); if (passou) E.feito[L.id] = Math.max(E.feito[L.id] || 0, s); return { n: Math.min(E.n, L.meta), meta: L.meta, passou, estrelas: s }; };
  E.proxima = () => LICOES[LICOES.indexOf(E.atual) + 1] || null;
  E.aberta = i => i === 0 || !!E.feito[LICOES[i].id] || !!E.feito[LICOES[i - 1].id];
  return E;
}
