/* BOMBEAR É RITMO: cada aperto de ↑ é UMA bomba (comprime, solta o peso, estica).
   O empurrão está no COMEÇO do aperto. Segurar a tecla só mantém um restinho: pra ganhar velocidade de verdade é preciso soltar e apertar no tempo da parede.
   Boa bomba = apertar com a prancha alta ou começando a descer, soltar embaixo, e repetir no compasso (~1,2 s). */
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, passa = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const BOMBA = { pulso: 0.62, compasso: 1.2, resto: 0.04 };
export const novaBomba = () => ({ on: false, t: 0, q: 0, ultima: -99, ritmo: 0, seguidas: 0, relogio: 0, boa: 0, folego: 1 });
/* quão certo foi o momento do aperto: v = altura na parede (0 pé, 1 crista), th = direção (+ subindo, − descendo), intervalo = desde a bomba anterior */
export function qualidadeDaBomba(v, th, intervalo) {
  const lugar = passa(0.16, 0.42, v) * (1 - 0.6 * passa(0.86, 1, v)), peso = 1 - 0.75 * passa(0.12, 0.6, Math.sin(th));   // subindo forte não dá pra soltar o peso
  const cadencia = intervalo > 4 ? 0.8 : passa(0.35, 0.85, intervalo) * (1 - 0.35 * passa(2, 3.2, intervalo));             // martelar a tecla não rende
  return clamp(lugar * peso, 0, 1) * cadencia;
}
/* devolve o empurrão (0…1+) deste instante. forte = 1 quando a bomba é perfeita; BOMBA.resto quando está só segurando */
export function atualizarBomba(b, { ligada, v, th }, dt) {
  b.relogio += dt; b.boa = Math.max(0, b.boa - dt);
  if (ligada && !b.on) {
    b.on = true; b.t = 0; b.q = qualidadeDaBomba(v, th, b.relogio - b.ultima); b.ultima = b.relogio;
    if (b.q > 0.55) { b.seguidas++; b.boa = 0.7; b.ritmo = clamp(b.ritmo + 0.34 * b.q, 0, 1); } else { b.seguidas = 0; b.ritmo *= 0.6; }
  }
  if (!ligada) b.on = false;
  b.ritmo = clamp(b.ritmo - dt * (b.on && b.t > 1 ? 0.5 : 0.16), 0, 1);                                                      // segurar demais mata o ritmo
  if (!b.on) return 0;
  b.t += dt;
  const pulso = 1 - passa(BOMBA.pulso * 0.7, BOMBA.pulso * 1.5, b.t);
  return Math.max(BOMBA.resto, pulso * (0.3 + 0.95 * b.q));
}
/* a dica visual: agora é uma boa hora de apertar? */
export const horaDaBomba = (b, v, th) => !b.on && qualidadeDaBomba(v, th, b.relogio - b.ultima) > 0.7;
