/* JULGAMENTO: inspirado nos critérios de competição (comprometimento e dificuldade, inovação, variedade, combinação, velocidade/potência/fluidez).
   Cada manobra vira pontos de 0 a 10 por ELA MESMA. A onda parte da melhor manobra e as outras só preenchem o que falta pro 10:
   uma manobra excelente vale mais que várias simples, e repetir a mesma rende cada vez menos. */
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, passa = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* dif = teto da manobra perfeita, no lugar crítico e com velocidade · fam = família (pra variedade) */
export const MANOBRAS = {
  cavada: { dif: 1.6, fam: "base" }, saida: { dif: 0.5, fam: "saida" }, topturn: { dif: 3.6, fam: "topo" }, snap: { dif: 5.4, fam: "topo" }, batida: { dif: 5.9, fam: "topo" }, reentry: { dif: 6.7, fam: "topo" },
  tailslide: { dif: 7.4, fam: "rabeta" }, volta360: { dif: 8.1, fam: "rabeta" }, rasgada: { dif: 5.2, fam: "borda" }, carve: { dif: 6.2, fam: "borda" }, layback: { dif: 6.8, fam: "borda" },
  cutback: { dif: 4.6, fam: "cutback" }, roundhouse: { dif: 6.6, fam: "cutback" }, rebatida: { dif: 4, fam: "cutback" }, floater: { dif: 5, fam: "floater" }, bico: { dif: 5.6, fam: "bico" }, hangten: { dif: 7.6, fam: "bico" },
  tubo: { dif: 9.4, fam: "tubo" }, giro: { dif: 5, fam: "giro" }, rolo: { dif: 6.6, fam: "rolo" }, ars: { dif: 8.8, fam: "rolo" }, aereo: { dif: 6, fam: "aereo" },
};
/* aéreos: a dificuldade sai do que ele FEZ no ar */
export function difAereo({ meias = 0, flips = 0, varial = 0, grab = false, alley = false, bb = 0 }) {
  if (bb) return clamp(4.6 + bb * 1.15, 5, 9.8);
  let d = [5.6, 7, 8, 8.8, 9.4][Math.min(meias, 4)]; if (alley && meias) d += 0.3; if (flips) d = Math.max(d, 8.7) + 0.3 * Math.min(meias, 2);
  if (varial) d += 1.1; if (grab) d += 0.35; return Math.min(d, 9.9);
}
/* m = { sub (chave de MANOBRAS), dif?, exec 0…1, vel (÷ trim), rel (m à frente da espuma), assist, seg (tubo) } */
export function pontosDaManobra(m) {
  const M = MANOBRAS[m.sub] || { dif: 3 }, dif = m.dif ?? M.dif, exec = m.exec ?? 0.6;
  if (m.sub === "saida") return dif;
  const vel = passa(0.55, 1.3, m.vel ?? 1), critico = m.sub === "tubo" ? 1 : 1 - passa(9, 45, m.rel ?? 20);     // crítica = colado no bolsão
  const q = 0.24 + 0.46 * exec + 0.14 * vel + 0.16 * critico;
  return clamp(dif * q * (m.assist ? 0.84 : 1), 0, 10);                                                           // no botão X o teto é menor que na mão
}
/* quanto a repetição desvaloriza: a mesma manobra e, mais de leve, a mesma família */
function repeticao(L) { const mesma = {}, fam = {}; return L.map(m => { const f = (MANOBRAS[m.sub] || {}).fam || m.sub, a = mesma[m.sub] || 0, b = (fam[f] || 0) - a; mesma[m.sub] = a + 1; fam[f] = (fam[f] || 0) + 1; return Math.pow(0.62, a) * Math.pow(0.86, b); }); }
/* seu estilo: o que ele quase não faz vale um pouco mais; o que faz em toda onda, não */
export function inovacao(sub, hist = {}) { const tot = Object.values(hist).reduce((a, b) => a + b, 0); if (tot < 8) return 1; const f = (hist[sub] || 0) / tot; return 1 + 0.08 * (1 - passa(0.02, 0.12, f)); }
export function julgarOnda(L, { completa = false, caiu = false, velMedia = 1, hist = {} } = {}) {
  const val = L.filter(m => m.sub !== "saida"), rep = repeticao(val);
  const P = val.map((m, i) => ({ m, p: pontosDaManobra(m) * rep[i] * inovacao(m.sub, hist) })), ord = [...P].sort((a, b) => b.p - a.p);
  // 1) a melhor manobra é a base; cada uma das outras fecha um pedaço do que falta pro 10
  const peso = [0.94, 0.42, 0.3, 0.21, 0.14, 0.09, 0.06]; let falta = 1; ord.forEach((o, i) => { falta *= 1 - (peso[i] ?? 0.03) * clamp(o.p, 0, 10) / 10; });
  let nota = 10 * (1 - falta);
  // 2) o conjunto: variedade, ligação entre manobras e velocidade mantida
  const boas = val.filter(m => m.sub !== "cavada"), fams = new Set(boas.map(m => (MANOBRAS[m.sub] || {}).fam)).size, ligadas = boas.filter(m => m.combo > 1).length;
  const media = (f, d) => boas.length ? boas.reduce((s, m) => s + f(m), 0) / boas.length : d;
  const c = {
    comprometimento: clamp(media(m => m.sub === "tubo" ? 1 : 1 - passa(9, 45, m.rel ?? 20), 0) * 6 + (ord[0] ? ord[0].p : 0) * 0.4, 0, 10),
    potencia: 10 * media(m => 0.6 * passa(0.55, 1.3, m.vel ?? 1) + 0.4 * (m.exec ?? 0.6), 0),
    variedade: clamp(fams * 2.6 - 0.6, 0, 10), fluidez: boas.length > 1 ? clamp(10 * ligadas / (boas.length - 1) * 0.75 + 2.5 * passa(0.75, 1.15, velMedia), 0, 10) : 2.5 * passa(0.75, 1.15, velMedia),
    controle: 10 * media(m => m.exec ?? 0.6, 0) * (caiu ? 0.6 : 1),
  };
  if (!boas.length) nota = Math.min(nota, 1.6);
  else nota *= 0.93 + 0.05 * passa(2, 8, c.variedade) + 0.05 * passa(1, 8, c.fluidez) + 0.03 * passa(4, 9, c.potencia);
  if (completa) nota += 0.25 * (1 - nota / 10);
  if (caiu) nota *= 0.8;
  return { nota: clamp(nota, 0.1, 9.95), criterios: c, pontos: P.map(o => o.p) };
}
export const NOMES_CRITERIOS = { comprometimento: "Seção crítica", potencia: "Potência", variedade: "Variedade", fluidez: "Fluidez", controle: "Controle" };
export const DICA_CRITERIO = { comprometimento: "faça as manobras mais perto da espuma", potencia: "bombeie no ritmo e cave fundo antes de subir", variedade: "misture: borda, topo, tubo e aéreo", fluidez: "emende uma manobra na outra sem parar", controle: "capriche no ponto de virar e de aterrissar" };
/* TUBO: q = qualidade medida lá dentro. fundo = s colado na espuma · linha = 0…1 firmeza da linha · aperto = quanto o tubo já tinha fechado na saída */
export function avaliarTubo({ seg, fundo, linha, aperto, cuspido }) {
  const tempo = passa(0.5, 4, seg), prof = clamp(fundo / Math.max(seg, 0.6), 0, 1) * passa(0.3, 1.8, fundo), risco = passa(0.1, 0.65, aperto);
  const exec = clamp(0.3 * tempo + 0.24 * prof + 0.3 * linha * passa(0.4, 2, seg) + 0.16 * risco + (cuspido ? 0.12 : 0), 0, 1);
  return { exec, dif: 5 + 4.8 * passa(0.4, 3, seg), nome: cuspido && exec > 0.72 ? "Tubo perfeito, cuspido" : exec > 0.78 ? "Tubo perfeito" : cuspido ? "Cuspido pelo tubo" : seg < 1.1 ? "Passou no tubo" : prof > 0.45 ? "Tubaço profundo" : "Tubaço",
    pior: [[linha, "segure a linha firme lá dentro"], [prof, "afunde mais, perto da espuma"], [tempo, "fique mais tempo lá dentro"]].sort((a, b) => a[0] - b[0])[0] };
}
