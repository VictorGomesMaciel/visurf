/* EQUILÍBRIO: uma reserva de prumo (1 = firme, 0 = caiu). Nada aqui é sorteado: todo desconto tem um motivo com nome,
   e é esse motivo que aparece quando ele balança ou cai. */
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, passa = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const CAUSAS = {
  borda: ["borda demais pra essa velocidade", "Solte a seta um pouco antes"],
  rabeta: ["a rabeta escapou", "Alivie a curva pra quilha engatar"],
  troca: ["trocou de borda rápido demais", "Passe pelo meio antes de virar pro outro lado"],
  lento: ["ficou sem velocidade", "Desça a parede ou bombeie no ritmo"],
  pouso: ["o pouso veio torto", "Termine o giro antes de encostar na água"],
  flat: ["caiu longe da parede", "Aterrisse na parte inclinada"],
  manobra: ["a manobra saiu mal feita", "Chegue mais rápido e mais reto"],
  espuma: ["a espuma bateu na prancha", "Fique um pouco mais à frente dela"],
  teto: ["encostou na parede do tubo", "Segure a linha no meio do tubo"],
};
export const novoPrumo = () => ({ v: 1, por: {}, causa: null, tCausa: -99, t: 0, aviso: false, baque: 0, lado: 0, tLado: -99 });
function tirar(p, causa, q) { if (q <= 0 || causa === "lento" && p.v < 0.22) return;      // devagar ele bambeia, mas isso sozinho não derruba
  p.v = Math.max(0, p.v - q); p.por[causa] = (p.por[causa] || 0) + q; if (!p.causa || p.por[causa] >= (p.por[p.causa] || 0)) { p.causa = causa; } p.tCausa = p.t; }
/* um erro pontual (pouso torto, manobra fraca): desconta de uma vez */
export function baque(p, causa, q) { p.baque = Math.max(p.baque, q); tirar(p, causa, q); }
export function firmar(p, q) { p.v = clamp(p.v + q, 0, 1); }
/* o que acontece a cada passo:
   sobra = borda pedida além da que a velocidade segura (rad) · beta = derrapagem · vel = velocidade ÷ trim · borda = quanto a borda está cravada, com sinal
   rel = metros à frente da espuma · agachado = 0…1 (corpo baixo segura mais) · manobra = no meio de uma manobra · raspa = 0…1 encostando no teto/chão do tubo */
export function atualizarPrumo(p, e, dt) {
  p.t += dt; p.baque = Math.max(0, p.baque - dt);
  const baixo = 1 - 0.25 * clamp(e.agachado, 0, 1); let gasto = 0; const g = (c, q) => { if (q > 0) { gasto += q; tirar(p, c, q * baixo * dt); } };
  if (!e.manobra) {
    g("borda", 1.3 * passa(0.3, 0.75, e.sobra));
    g("rabeta", 1.2 * passa(0.21, 0.55, Math.abs(e.beta)) * passa(0.5, 1.1, e.vel));
    const lado = Math.abs(e.borda) > 0.4 ? Math.sign(e.borda) : 0;      // jogou o peso todo de uma borda pra outra logo depois de já ter trocado: afobação
    if (lado && lado !== p.lado) { if (p.lado) { const pressa = 1 - passa(0.25, 0.6, p.t - p.tLado); if (pressa > 0) { gasto += 1; tirar(p, "troca", 0.16 * pressa * passa(0.75, 1.25, e.vel)); } } p.lado = lado; p.tLado = p.t; }
    g("lento", 0.22 * (1 - passa(0.28, 0.46, e.vel)));
  }
  g("espuma", 0.3 * (1 - passa(-0.5, 1.6, e.rel)));
  g("teto", 0.45 * e.raspa);
  if (gasto < 0.05) {                                         // linha limpa: o corpo se recompõe (a velocidade ajuda, como numa bicicleta)
    p.v = Math.min(1, p.v + dt * (0.26 + 0.2 * passa(0.5, 1, e.vel)));
    for (const k in p.por) { p.por[k] *= Math.exp(-0.6 * dt); if (p.por[k] < 0.02) { delete p.por[k]; if (p.causa === k) p.causa = null; } }
  }
  // avisa uma vez por susto, não a cada quadro
  const avisar = p.v < 0.42 && !p.aviso && !!p.causa; if (avisar) p.aviso = true; else if (p.v > 0.7) p.aviso = false;
  return { caiu: p.v <= 0, avisar, bambo: 1 - passa(0.15, 0.75, p.v) };
}
export const motivo = p => CAUSAS[p.causa] || ["perdeu o equilíbrio", "Recupere o prumo entre as manobras"];
/* POUSO: junta tudo o que foi medido na queda. resto = quanto faltou pra fechar o giro (rad) · v = altura na parede · alto = altura do voo (m) */
export function avaliarPouso({ resto, v, alto, limite = 0.95 }) {
  const giro = 1 - passa(0.16, limite, resto), lugar = passa(0.05, 0.4, v) * (1 - 0.25 * passa(0.88, 1, v)), peso = passa(0.4, 2.6, alto);
  const q = clamp(giro * (0.35 + 0.65 * lugar), 0, 1);
  if (q > 0.8) return { q, grau: "limpo", tira: 0, causa: null, vel: 1.06 };
  const causa = giro < lugar ? "pouso" : "flat";
  return { q, grau: q > 0.45 ? "ok" : "torto", tira: (0.8 - q) * (0.55 + 0.5 * peso), causa, vel: 0.7 + 0.36 * q };
}
