/* MANOBRAS DO TOPO: a mesma tecla dá resultados diferentes conforme COMO ele chega na crista. Aqui se decide qual é e como ela se comporta.
   v0 = altura (0 pé, 1 crista) · th0 = ângulo de subida (rad) · vel = velocidade ÷ trim · freia = ↓ apertado (solta a rabeta) */
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const TOPO = {
  topturn:   { nome: "Top turn", dur: 1.12, solta: 0.25, lift: 0.35, th1: -0.72, spray: 0.6, vel: 1, minVel: 0 },
  snap:      { nome: "Snap", dur: 0.84, solta: 0.6, lift: 0.5, th1: -0.86, spray: 1.05, vel: 0.98, minVel: 0.55 },
  batida:    { nome: "Batida", dur: 1, solta: 0.45, lift: 1, th1: -0.98, spray: 1, vel: 1, minVel: 0.55 },
  reentry:   { nome: "Re-entry", dur: 1.04, solta: 0.4, lift: 1.35, th1: -1.02, spray: 1.25, vel: 1.04, minVel: 0.8 },
  tailslide: { nome: "Tail slide", dur: 1.16, solta: 0.95, lift: 0.8, th1: -0.86, spray: 1.3, vel: 0.97, minVel: 0.8 },
};
export function qualTopo({ v0, th0, vel, freia }) {
  if (freia && vel >= TOPO.tailslide.minVel) return "tailslide";
  if (v0 > 0.86 && th0 > 1.02 && vel >= TOPO.reentry.minVel) return "reentry";
  if (th0 < 0.6 || vel < 0.55) return "topturn";
  return v0 < 0.84 ? "snap" : "batida";
}
/* TAIL SLIDE: a rabeta só volta se ele SOLTAR o ↓ no meio do giro (janela). Segurou até o fim = a quilha não engata.
   u = progresso 0…1 em que soltou (null = não soltou). Devolve 0…1 de controle */
export function engateDaRabeta(u) { if (u === null) return 0; const d = Math.abs(u - 0.6); return clamp(1.15 - d * 2.2, 0.15, 1); }
/* PULO DO AÉREO: Espaço no instante certo = pop. antes = segundos entre o aperto e a crista */
export const popDoAereo = antes => clamp(1.1 - Math.max(0, antes - 0.09) * 1.15, 0.62, 1.1);
/* GIRO NO AR: tem massa. A rotação pega embalo, encolhido (grab) roda mais rápido e, ao soltar, ela morre aos poucos em vez de travar */
export function velGiro(w, g, grab, dt) { const alvo = g * 6.6 * (grab ? 1.22 : 1); return w + (alvo - w) * (1 - Math.exp(-(g ? 9 : 7.5) * dt)); }
export const VARIAL_T = 0.46;                                // a prancha roda 360 debaixo dos pés nesse tempo; caiu antes = sem prancha no pé
