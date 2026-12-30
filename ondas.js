/* =================== OCEANO: a física da onda, sem desenho nenhum ===================
   Só contas (nada de Three.js nem de tela): dá pra testar no Node e a mesma resposta serve pro desenho, pra prancha e pra sala online.
   Unidades: metros, segundos e radianos. z cresce em direção à praia (z = 8 é a linha média da arrebentação, 160 é a areia).

   Cada fenômeno usa o modelo que serve pra ele:
     mar de vento ........ espectro JONSWAP com pista limitada (Hasselmann 1973)
     viagem da onda ...... teoria linear: w² = g·k·tanh(k·h)
     altura na quebra .... Komar e Gaughan (1972)
     onde quebra ......... índice de Weggel (1972): depende da altura, do período e do declive
     como quebra ......... número de Iribarren (Battjes 1974): deslizante, mergulhante, colapsante, ascendente
     curva no fundo ...... refração de Snell
     corrida da espuma ... ângulo de descascamento (Walker 1974) */

export const G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* ---------- semente: a mesma semente dá sempre o mesmo mar ---------- */
export function sorteio(s) {                                // mulberry32
  let a = s >>> 0;
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function misturar(...ns) { let h = 2166136261; for (const n of ns) { h = Math.imul(h ^ (n >>> 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; } return h >>> 0; }
export function lerSemente(txt) {                           // aceita número ou palavra ("final2026")
  txt = String(txt ?? "").trim(); if (!txt) return null;
  if (/^\d{1,9}$/.test(txt)) return Number(txt);
  let h = 2166136261; for (const c of txt.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0;
}

/* ---------- a onda viajando ---------- */
export function dispersao(T, h) {                           // comprimento, velocidade e velocidade do grupo, em qualquer profundidade
  const w = 2 * Math.PI / T, k0 = w * w / G; let k = k0 / Math.sqrt(Math.tanh(Math.max(k0 * h, 1e-6)));   // chute de Eckart
  for (let i = 0; i < 3; i++) { const th = Math.tanh(k * h), f = G * k * th - w * w, d = G * th + G * k * h * (1 - th * th); k -= f / d; }
  const kh = k * h, n = 0.5 * (1 + (kh > 20 ? 0 : 2 * kh / Math.sinh(2 * kh))), c = w / k;
  return { k, L: 2 * Math.PI / k, c, cg: n * c, n };
}
export const L0 = T => G * T * T / (2 * Math.PI);
export function empolamento(T, h) { return Math.sqrt(L0(T) / T / 2 / dispersao(T, h).cg); }                 // Ks: a onda freia e a energia se junta na altura
export function refracao(ang0, T, h) { return Math.asin(clamp(Math.sin(ang0) * dispersao(T, h).c / (L0(T) / T), -1, 1)); }   // a onda vira de frente pra praia
export const alturaFora = (Hb, T) => Math.pow(Hb / (0.56 * Math.pow(L0(T), 0.2)), 1.25);                    // Komar-Gaughan ao contrário: que altura ela tinha lá fora
export const periodoTipico = H => 6.8 * Math.sqrt(H);       // onda maior costuma vir com período maior (0,75 m: 6 s · 2,6 m: 11 s · 5 m: 15 s)

/* ---------- onde e como ela quebra ---------- */
export function indiceQuebra(m, H, T, vento = 0) {          // altura ÷ profundidade na hora da quebra. Terral segura a onda (quebra mais no raso); maral derruba antes
  const e = Math.exp(-19.5 * m), a = 43.75 * (1 - Math.exp(-19 * m)), b = 1.56 / (1 + e);
  return clamp((b - a * H / (G * T * T)) * (1 + 0.08 * clamp(vento, -1, 1)), 0.6, 1.45);
}
export const iribarren = (m, H, T) => m / Math.sqrt(H / L0(T));
export const nomeQuebra = xi => xi < 0.4 ? "deslizante" : xi < 2 ? "mergulhante" : xi < 2.6 ? "colapsante" : "ascendente";
// quanto o lip se projeta (0 = só esfarela · 1 = tubo). Passando de 2 a base desaba antes do lip: o tubo some de novo
export function ocoDeXi(xi) { return suave((xi - 0.1) / 0.8) * (1 - 0.65 * suave((xi - 1.9) / 1)); }
export function xiDeOco(c) { if (c >= 0.999) return 0.95; let a = 0.1, b = 0.9; for (let i = 0; i < 40; i++) { const q = (a + b) / 2; if (ocoDeXi(q) < c) a = q; else b = q; } return (a + b) / 2; }
export const fatorVento = t => t >= 0 ? 0.94 + 0.12 * t : 0.94 + 0.18 * t;   // terral ajuda a ficar oca, maral esfarela. 1 = brisa terral de sempre
export function anguloQuebra(vOnda, vEspuma) { return Math.atan2(vOnda, Math.max(vEspuma, 0.01)); }          // 90° = parada · 30° = fecha tudo
// a onda chegou torta: o lado pra onde ela aponta corre mais, o outro abre mais devagar
export function fatorLado(alfa, angQuebra, lado) { return clamp(Math.tan(alfa) / Math.tan(clamp(alfa - lado * angQuebra, 0.35, 1.45)), 0.82, 1.2); }

/* ---------- o fundo ----------
   m = declive na frente da bancada (0,1 = sobe 1 m a cada 10) · topo = água em cima dela · fora = água antes dela · vala = o fundo entre ela e a praia
   recorte = quanto o desenho do fundo corre pro lado (mais alto = espuma mais rápida) · oco = o declive extra das seções · fecha = quanto o swell longo faz a onda fechar
   compr = tamanho da parede · larg = grossura da onda · varia = diferença de uma onda pra outra */
export const PICOS = {
  santos: { nome: "Quebra-Mar", sub: "o de sempre", m: 0.08, topo: 0.8, fora: 8, vala: 2.6, recorte: 1, oco: 1, fecha: 0.25, compr: 1, larg: 1, varia: 1, picoA: 0.45, tipos: {}, mar: {},
    dica: "Areia com pedra na ponta. Um pouco de tudo." },
  mansa: { nome: "Praia mansa", sub: "pra aprender", m: 0.045, topo: 0.8, fora: 6, vala: 1.9, recorte: 0.86, oco: 0.72, fecha: 0.35, compr: 1.15, larg: 1.12, varia: 0.7, picoA: 0.5, tipos: { Cheia: 4, "Parede longa": 2, Tubular: 0.2, Laje: 0, Fechadeira: 0 }, mar: { grande: 0, medio: 0.5, pequeno: 2 },
    dica: "O fundo sobe devagar: a crista só esfarela e dá tempo de tudo. Mas não segura mar grande." },
  banco: { nome: "Banco de areia", sub: "cavada, pico em A", m: 0.1, topo: 0.8, fora: 4.6, vala: 3.4, recorte: 1.05, oco: 1.18, fecha: 0.6, compr: 0.8, larg: 0.96, varia: 1.7, picoA: 0.8, tipos: { Cavada: 3, Tubular: 1.4, Mista: 1.5, Cheia: 0.4 }, mar: { grande: 0.6 },
    dica: "A onda sente o banco de repente e fica em pé. Cada uma vem diferente; com swell longo, fecha." },
  ponta: { nome: "Ponta de pedra", sub: "parede comprida", m: 0.07, topo: 0.8, fora: 9, vala: 2.4, recorte: 0.92, oco: 0.98, fecha: -0.12, compr: 1.45, larg: 1.02, varia: 0.45, picoA: 0, tipos: { "Parede longa": 6, Mista: 1.5, Cavada: 1.2, Fechadeira: 0, Laje: 0.2 }, mar: {},
    dica: "O fundo corre de lado: ela descasca certinha por muito tempo. Quanto mais longo o swell, melhor." },
  laje: { nome: "Laje rasa", sub: "tubo, só avançado", m: 0.17, topo: 0.9, fora: 5.5, vala: 1.8, recorte: 1.08, oco: 1.4, fecha: 0.2, compr: 0.72, larg: 0.92, varia: 0.7, picoA: 0.15, tipos: { Laje: 6, Tubular: 3, Cheia: 0, "Parede longa": 0, Mista: 0.3 }, mar: { pequeno: 0.4 },
    dica: "Sai do fundo pro raso num degrau: ela levanta de uma vez e joga o lip longe. Drop seco." },
  fora: { nome: "Laje de fora", sub: "grande e potente", m: 0.09, topo: 1.6, fora: 14, vala: 5, recorte: 1.06, oco: 1.1, fecha: 0.1, compr: 1.15, larg: 1.05, varia: 0.8, picoA: 0.2, tipos: { Cavada: 2, Tubular: 1.5, Cheia: 0.8 }, mar: { pequeno: 0, medio: 0.5, grande: 5 },
    dica: "Água funda até em cima da bancada: só o mar grande quebra, e vem com força." },
};
export const MARES = { seca: -0.6, meia: 0, cheia: 0.6 };   // a maré de Santos varia pouco mais de um metro
export const SWELLS = { curto: 0.78, medio: 1, longo: 1.27 };   // período em relação ao típico daquela altura
export const Z_MEIO = 8, FACE_MEIO = 2.6;                   // a onda de 2 metros quebra na linha média; maior quebra mais pra fora, menor mais pra dentro
for (const P of Object.values(PICOS)) P.h8 = FACE_MEIO / indiceQuebra(P.m, FACE_MEIO, periodoTipico(FACE_MEIO), 0.5);

// profundidade em z. A mesma conta existe no shader da água (GLSL_FUNDO): mudou aqui, muda lá
export function profundidade(z, P, mare = 0) {
  const zT = Z_MEIO + (P.h8 - P.topo) / P.m;                // onde a bancada termina de subir
  const h = z < zT ? clamp(P.h8 + P.m * (Z_MEIO - z), P.topo, P.fora) : Math.min(P.topo + (P.vala - P.topo) * suave((z - zT) / 24), Math.max((160 - z) * 0.035, 0.3));
  return Math.max(h + mare * clamp((160 - z) / 30, 0, 1), 0.3);
}
export const GLSL_FUNDO = `
  uniform vec4 uPerfil; uniform vec4 uPerfil2;               // (h8, declive, topo, fora) (vala, mare, zTopo, -)
  float fundoY(float z) {
    float h = z < uPerfil2.z ? clamp(uPerfil.x + uPerfil.y * (${Z_MEIO.toFixed(1)} - z), uPerfil.z, uPerfil.w) : min(mix(uPerfil.z, uPerfil2.x, smoothstep(0.0, 24.0, z - uPerfil2.z)), max((160.0 - z) * 0.035, 0.3));
    return -max(max(h + uPerfil2.y * clamp((160.0 - z) / 30.0, 0.0, 1.0), 0.3), 1.6 * (1.0 - smoothstep(110.0, 150.0, z)));
  }`;
// o fundo que aparece na tela: nunca mais raso que 1,6 m no pico, senão o joelhinho enterrava o surfista na areia
export const fundoVisivel = (z, P, mare) => -Math.max(profundidade(z, P, mare), 1.6 * suave((150 - z) / 40));
export const perfilShader = (P, mare) => [[P.h8, P.m, P.topo, P.fora], [P.vala, mare, Z_MEIO + (P.h8 - P.topo) / P.m, 0]];

// anda do fundo pra praia até achar água rasa demais pra essa altura
export function ondeQuebra(H, T, P, mare = 0, vento = 0) {
  const hb = H / indiceQuebra(P.m, H, T, vento), zT = Z_MEIO + (P.h8 - P.topo) / P.m;
  let z = -26; while (z < Math.min(zT, 34) && profundidade(z, P, mare) > hb) z += 0.25;
  return { z, hb };
}
// 0 = ainda é ondulação · 1 = no ponto de quebrar. O fundo é que manda: rampa suave levanta a onda aos poucos, degrau levanta de uma vez
export function empinou(z, z0, zq, P, mare = 0) {
  const reto = clamp((z - z0) / Math.max(zq - z0, 1), 0, 1), h0 = profundidade(z0, P, mare), hq = profundidade(zq, P, mare);
  if (h0 - hq < 0.4) return reto;
  return clamp((h0 - profundidade(z, P, mare)) / (h0 - hq), 0, 1) * 0.85 + reto * 0.15;   // o pouquinho reto: no fundo plano ela ainda se arruma
}
// velocidade em relação à da quebra: na água funda anda mais, freia quando sente o fundo
export function ritmoNoFundo(z, zq, H, T, P, mare = 0) {
  if (z >= zq) return 1;
  const c = q => { const h = profundidade(q, P, mare); return dispersao(T, h).c * Math.sqrt(1 + Math.min(H / h, 1.2)); };
  return clamp(c(z) / c(zq), 1, 1.6);
}

/* ---------- uma onda inteira: tudo que muda nela por causa do mar ---------- */
export function fisicaDaOnda({ face, faceTipica = face, rT = 1, P, mare = 0, vento = 0.5, ang = 0, peel = 1, lado = 1, r = () => 0.5 }) {
  const q = a => 1 + (r() - 0.5) * 2 * a * P.varia, T = periodoTipico(faceTipica) * rT * q(0.04), rt = T / periodoTipico(faceTipica);
  const xiR = P.oco * rt * Math.sqrt(faceTipica / face) * fatorVento(vento) * (1 - 0.2 * mare) * q(0.07);   // número de Iribarren em relação ao da onda de sempre
  const hb = ondeQuebra(face, T, P, mare, vento).hb, angQ = refracao(ang, T, hb), alfa = clamp(0.98 / Math.sqrt(P.recorte), 0.6, 1.25);
  const corre = clamp(P.recorte * (1 + P.fecha * (rt - 1)) * q(0.05), 0.75, 1.25) * peel;
  return { T, rT: rt, xiR, hb, angQ, fA: corre * fatorLado(alfa, angQ, lado), fB: corre * fatorLado(alfa, angQ, -lado),
    larg: P.larg * clamp(1 - 0.1 * (xiR - 1), 0.9, 1.1), costas: clamp(1 + 0.6 * (rt - 1), 0.85, 1.15), pot: clamp(1 + 0.2 * (rt - 1), 0.94, 1.06),
    fora: clamp(alturaFora(face, T) / face * 1.12, 0.6, 0.92), fase: r() * 40, sem: r() };
}

/* ---------- mar de vento: espectro JONSWAP com pista limitada ----------
   Devolve quanto cada ondulação da tabela cresce ou encolhe. O terral sopra da terra: tem pouca água pra correr e quase não levanta mar. */
export function espectro(bandas, vento, terral, fundo = 1) {
  const U = 2 + 12 * vento, X = terral > 0 ? lerp(3000, 500, Math.min(terral, 1)) : lerp(3000, 14000, Math.min(-terral, 1));
  const x = G * X / (U * U), fp = 3.5 * G / U * Math.pow(x, -0.33), al = 0.076 * Math.pow(x, -0.22);
  const S = f => { const s = f <= fp ? 0.07 : 0.09, r = Math.exp(-((f - fp) ** 2) / (2 * s * s * fp * fp)); return al * G * G * Math.pow(2 * Math.PI, -4) * Math.pow(f, -5) * Math.exp(-1.25 * Math.pow(fp / f, 4)) * Math.pow(3.3, r); };
  const f = bandas.map(b => Math.sqrt(G / (2 * Math.PI * b.L)));
  const out = bandas.map((b, i) => { const df = Math.abs((f[i + 1] ?? f[i] * 1.12) - (f[i - 1] ?? f[i] * 0.88)) / 2, a = Math.sqrt(2 * S(f[i]) * df); return clamp(Math.hypot(b.A * fundo, a) / (b.A * fundo), 0.4, 6); });
  let e = 0; bandas.forEach((b, i) => { e += b.A * b.k * out[i] * fundo; }); const lim = 0.42 / e;   // onda íngreme demais daria nó na malha
  return lim < 1 ? out.map(v => v * lim) : out;
}
