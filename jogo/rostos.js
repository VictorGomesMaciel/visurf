// ROSTOS: cada pessoa tem a cabeça, a pele e o cabelo próprios (biblioteca Microsoft Rocketbox, MIT; ver modelos/rocketbox).
// O corpo continua um só: aqui a cabeça dele é cortada no pescoço e a da pessoa entra no lugar, presa nos mesmos ossos.
import * as THREE from "three";
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
const D = "modelos/rocketbox/rostos/", CAB = 1532, _c = {}, _a = new THREE.Vector3();
export function lerRosto(id) {                              // <id>.bin (malha) + <id>.jpg (pele) + <id>_r.jpg (relevo) + <id>_c.webp (mechas); carrega uma vez só
  return _c[id] ??= (async () => {
    const tl = new THREE.TextureLoader(), tex = async (n, cor) => { const t = await tl.loadAsync(D + n + "?v=3"); t.flipY = false; t.anisotropy = 8; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; };
    const r = await fetch(D + id + ".bin?v=3"); if (!r.ok) throw new Error("rosto " + id + ": " + r.status);
    const b = await r.arrayBuffer(), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, CAB))), n = h.n; let o = 4 + CAB;
    const P = new Float32Array(b, o, n * 3); o += n * 12; const N = new Int8Array(b, o, n * 4); o += n * 4; const U = new Float32Array(b, o, n * 2); o += n * 8;
    const SI = new Uint8Array(b, o, n * 4); o += n * 4; const SW = new Uint8Array(b, o, n * 4); o += n * 4; const I = new Uint16Array(b, o, h.ni[0] + h.ni[1]);
    const [pele, relevo, mechas] = await Promise.all([tex(id + ".jpg", true), tex(id + "_r.jpg"), h.ni[1] ? tex(id + "_c.webp", true) : null]);
    const cab = new Float32Array(n), cor = new Float32Array(n), bal = new Float32Array(n); let y1 = -9, y0 = 9;
    for (let i = 0; i < n; i++) { cab[i] = N[i * 4 + 3] / 127; cor[i] = P[i * 3 + 1] - corteEm(h, P[i * 3], P[i * 3 + 2]); y1 = Math.max(y1, P[i * 3 + 1]); if (cab[i] > 0.5) y0 = Math.min(y0, P[i * 3 + 1]); }
    const yH = h.yc + (h.yc > 1.48 ? 0.075 : 0.07), comprido = y0 < yH - 0.03;
    if (comprido) for (let i = 0; i < n; i++) bal[i] = cab[i] * Math.min(1, Math.max(0, (yH + 0.03 - P[i * 3 + 1]) / (yH + 0.03 - y0))) ** 2;
    const g = new THREE.BufferGeometry(), at = (k, a, s, nr) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nr));
    at("position", P, 3); at("aBind", P, 3); at("normal", N, 4, true); at("uv", U, 2); at("skinIndex", SI, 4); at("skinWeight", SW, 4, true); at("aCab", cab, 1); at("aCorte", cor, 1); at("aBal", bal, 1);
    const parte = (a, q) => { const x = new THREE.BufferGeometry(); for (const k in g.attributes) x.setAttribute(k, g.attributes[k]); x.setIndex(new THREE.BufferAttribute(I.subarray(a, a + q), 1)); return x; };
    return { h, yH, y0, y1, comprido, pele, relevo, mechas, rosto: parte(0, h.ni[0]), fios: h.ni[1] ? parte(h.ni[0], h.ni[1]) : null };
  })().catch(e => { delete _c[id]; throw e; });
}
function corteEm(h, x, z) {                                 // altura do corte do pescoço nesse lado
  const n = h.corte.length, f = (Math.atan2(x, z - h.cz) / 6.28319 + 0.5) * n - 0.5, i = Math.floor(f); return h.yc + lerp(h.corte[(i + n) % n], h.corte[(i + 1 + n) % n], f - i);
}
export function cortarCabeca(geo, h) {                      // o corpo sem a cabeça dele (sobra um dedo por baixo do pescoço novo)
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const b = geo.attributes.aBind, n = b.count, c = new Float32Array(n), ix = geo.index.array, fica = [];
  for (let i = 0; i < n; i++) c[i] = Math.abs(b.getX(i)) < 0.15 ? b.getY(i) - corteEm(h, b.getX(i), b.getZ(i)) : -1;
  for (let i = 0; i < ix.length; i += 3) if (Math.min(c[ix[i]], c[ix[i + 1]], c[ix[i + 2]]) < 0.016) fica.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setAttribute("aCorte", new THREE.BufferAttribute(c, 1)); g.setIndex(fica); g.userData = geo.userData; return g;
}
export function balancar(mat, uBal, chave) {                // as pontas do cabelo comprido balançam (a mola fica no jogo)
  const antes = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { antes?.call(mat, sh, r); sh.uniforms.uBal = uBal;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aBal; uniform vec3 uBal;").replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += uBal * aBal; transformed.y += dot(uBal.xz, uBal.xz) * 0.9 * aBal;"); };
  const k = mat.customProgramCacheKey?.() ?? ""; mat.customProgramCacheKey = () => chave ?? k + "-bal"; return mat;
}
function pele(corpo, yH) {
  const g = corpo.geometry, b = g.attributes.aBind, no = g.attributes.normal, cq = g.attributes.aCoq, nm = new THREE.Matrix3().getNormalMatrix(corpo.matrixWorld), G = new Map(), n = V3(), T = 0.03, topo = { y: -9, x0: 9, x1: -9, z0: 9, z1: -9 }, ch = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791;
  const usado = new Uint8Array(b.count); if (g.index) for (const i of g.index.array) usado[i] = 1; else usado.fill(1);      // pontos que sobraram de peças tiradas (coque) não contam
  for (let i = 0; i < b.count; i++) { const x = b.getX(i), y = b.getY(i), z = b.getZ(i); if (!usado[i] || y < yH - 0.42 || Math.abs(x) > 0.26 || cq && cq.getX(i) > 0.5) continue;
    n.fromBufferAttribute(no, i).applyMatrix3(nm).normalize(); const k = ch(Math.floor(x / T), Math.floor(y / T), Math.floor(z / T)); (G.get(k) || G.set(k, []).get(k)).push([x, y, z, n.x, n.y, n.z]);
    if (y > yH + 0.11 && Math.abs(x) < 0.1) { topo.y = Math.max(topo.y, y); topo.x0 = Math.min(topo.x0, x); topo.x1 = Math.max(topo.x1, x); topo.z0 = Math.min(topo.z0, z); topo.z1 = Math.max(topo.z1, z); } }
  const perto = p => { const X = Math.floor(p.x / T), Y = Math.floor(p.y / T), Z = Math.floor(p.z / T); let m = 1e9, r = null;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const c = G.get(ch(X + i, Y + j, Z + k)); if (c) for (const q of c) { const d = (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2 + (q[2] - p.z) ** 2; if (d < m) { m = d; r = q; } } } return r; };
  const C = V3(0, topo.y - 0.092, (topo.z0 + topo.z1) / 2 - 0.004);
  const raio = d => { let s = 0, w = 0; for (let r = 0.075; r < 0.125; r += 0.012) { const q = perto(_a.copy(C).addScaledVector(d, r)); if (!q) continue; const vx = q[0] - C.x, vy = q[1] - C.y, vz = q[2] - C.z, l = Math.hypot(vx, vy, vz), co = (vx * d.x + vy * d.y + vz * d.z) / l; if (co < 0.93) continue; const k = (co - 0.92) ** 2; s += l * k; w += k; } return w ? s / w : 0.095; };
  return { perto, C, topo, raio };
}
function prender(osso, o) { const p = new THREE.Group(); p.matrixAutoUpdate = false; p.matrix.copy(osso.matrixWorld).invert(); p.add(o); osso.add(p); o.traverse(m => { m.frustumCulled = false; if (m.isMesh) m.castShadow = true; }); return p; }
export function porBone(osso, corpo, { copa = 0x15161a, frente = 0xe9e6df, aba = 0xc4202c }) {        // boné de tela: frente clara, tela escura, aba vermelha
  const { topo } = pele(corpo, osso.getWorldPosition(V3()).y), rx = (topo.x1 - topo.x0) / 2 + 0.013, rz = (topo.z1 - topo.z0) / 2 + 0.014, cz = (topo.z0 + topo.z1) / 2, y = topo.y - 0.063, G = new THREE.Group(), m = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide });
  const perfil = [[1, -0.016], [1.01, 0.008], [0.98, 0.032], [0.9, 0.052], [0.7, 0.068], [0.4, 0.077], [0.001, 0.079]].map(a => new THREE.Vector2(...a));
  const parte = (c, a0, a1) => { const o = new THREE.Mesh(new THREE.LatheGeometry(perfil, 24, a0, a1), m(c)); o.scale.set(rx, 1, rz); G.add(o); };
  parte(frente, -1.0, 2.0); parte(copa, 1.0, Math.PI * 2 - 2.0);
  { const P = [], I = [], M = 20, K = 8; for (let j = 0; j <= K; j++) for (let i = 0; i <= M; i++) { const a = lerp(-1.02, 1.02, i / M), t = j / K, e = 0.09 * Math.pow(Math.max(0, Math.cos(a * 1.5)), 0.6), x = Math.sin(a) * rx * lerp(1, 1.04, t), z = Math.cos(a) * rz + e * t; P.push(x, -0.012 - 0.024 * t - 9 * x * x * lerp(0.02, 0.3, t), z); }
    for (let j = 0; j < K; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i; I.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); G.add(new THREE.Mesh(g, m(aba, 0.7))); }
  const bt = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), m(aba)); bt.position.y = 0.08; G.add(bt);
  G.position.set(0, y, cz); G.rotation.x = -0.05; prender(osso, G); return G;
}
export function porChapeu(osso, corpo, { cor = 0x14161b }) {                                       // chapéu de pano com cordinha no queixo
  const yH = osso.getWorldPosition(V3()).y, { topo } = pele(corpo, yH), rx = (topo.x1 - topo.x0) / 2 + 0.014, rz = (topo.z1 - topo.z0) / 2 + 0.014, cz = (topo.z0 + topo.z1) / 2, G = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.92, side: THREE.DoubleSide });
  const copa = new THREE.LatheGeometry([[1.02, 0], [1.0, 0.025], [0.94, 0.046], [0.82, 0.06], [0.6, 0.067], [0.001, 0.069]].map(a => new THREE.Vector2(...a)), 28), aba = new THREE.RingGeometry(1, 1.55, 48, 6), p = aba.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), r = Math.hypot(x, z), a = Math.atan2(x, z), t = (r - 1) / 0.55; p.setXYZ(i, x, -0.034 * t - 0.008 * Math.sin(a * 3 + 1) * t + 0.006 * Math.cos(a * 5) * t, z); } aba.computeVertexNormals();
  for (const g of [copa, aba]) { const o = new THREE.Mesh(g, mat); o.scale.set(rx, 1, rz); G.add(o); }
  const pes = new THREE.Mesh(new THREE.CylinderGeometry(1.025, 1.03, 0.004, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.9, side: THREE.DoubleSide })); pes.scale.set(rx, 1, rz); pes.position.y = 0.012; G.add(pes);
  G.position.set(0, topo.y - 0.064, cz - 0.004); G.rotation.x = -0.13; prender(osso, G);
  const cd = new THREE.CatmullRomCurve3([V3(rx, topo.y - 0.09, cz), V3(rx * 0.98, yH + 0.05, cz + 0.02), V3(rx * 0.62, yH - 0.03, cz + 0.055), V3(0, yH - 0.05, cz + 0.078), V3(-rx * 0.62, yH - 0.03, cz + 0.055), V3(-rx * 0.98, yH + 0.05, cz + 0.02), V3(-rx, topo.y - 0.09, cz)]);
  prender(osso, new THREE.Mesh(new THREE.TubeGeometry(cd, 40, 0.0017, 5), mat)); return G;
}
export function porBrincos(osso, corpo, tam = 0.011, cor = 0xe2b04a) {
  const yH = osso.getWorldPosition(V3()).y, b = corpo.geometry.attributes.aBind, mat = new THREE.MeshStandardMaterial({ color: cor, metalness: 0.95, roughness: 0.24 });
  for (const s of [-1, 1]) { let m = -9, P = null; for (let i = 0; i < b.count; i++) { const y = b.getY(i) - yH, x = b.getX(i) * s; if (y < 0.03 || y > 0.055 || x < 0.05 || b.count && corpo.geometry.attributes.aCab?.getX(i) > 0.3) continue; const v = x - y * 1.2; if (v > m) { m = v; P = V3(b.getX(i), b.getY(i), b.getZ(i)); } } if (!P) continue;
    const o = new THREE.Mesh(new THREE.TorusGeometry(tam, tam * 0.16, 8, 22), mat); o.position.copy(P).add(V3(s * 0.002, -tam, 0)); o.rotation.y = Math.PI / 2 - s * 0.35; prender(osso, o); }
}
export function porCorrente(osso, corpo) {                  // corrente fina de ouro com a estrela vazada, por cima da roupa
  const b = corpo.geometry.attributes.aBind, ps = [], yB = 1.497, ouro = new THREE.MeshStandardMaterial({ color: 0xe0a93c, metalness: 0.95, roughness: 0.26, side: THREE.DoubleSide }), G = new THREE.Group();
  for (let i = 0; i < b.count; i++) if (b.getY(i) > 1.25 && b.getY(i) < 1.56 && Math.abs(b.getX(i)) < 0.2) ps.push([b.getX(i), b.getY(i), b.getZ(i)]);
  const pele = (x, y, sz) => { let z = -9, s = 0, w = 0; for (const p of ps) { const d = ((p[0] - x) ** 2 + (p[1] - y) ** 2) / 0.0002; if (d > 9 || p[2] * sz < -0.02 * sz && sz > 0) continue; const k = Math.exp(-d) * Math.exp(p[2] * sz * 220); s += k * p[2]; w += k; } return w ? s / w : z; };
  const pts = [], N = 15; for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1), x = 0.082 * Math.sin(a * Math.PI / 2) * (1 - 0.1 * a * a), y = yB - 0.06 + 0.092 * Math.abs(a) ** 1.7; pts.push(V3(x, y, pele(x, y, 1) + 0.022 - 0.04 * Math.max(0, Math.abs(a) - 0.62) / 0.38)); }
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0014, 5), ouro));
  const c = pele(0, yB - 0.078, 1) + 0.026, est = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.0052 : 0.0125, a = Math.PI / 2 + i * Math.PI / 5; est[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.TorusGeometry(0.0132, 0.0014, 8, 32), ouro), new THREE.Mesh(new THREE.ExtrudeGeometry(est, { depth: 0.0014, bevelEnabled: false }), ouro)); m.position.set(0, yB - 0.0765, c); m.rotation.x = -0.25; G.add(m);
  prender(osso, G); return G;
}
export function porEscuros(osso, corpo) {                   // óculos escuros que acompanham a curva do rosto
  const yH = osso.getWorldPosition(V3()).y, b = corpo.geometry.attributes.aBind, y = yH + 0.0985, G = new THREE.Group();
  const armacao = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.38, side: THREE.DoubleSide }), vidro = new THREE.MeshPhysicalMaterial({ color: 0x07080a, roughness: 0.07, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3, side: THREE.DoubleSide });
  let frente = -9, orelha = 0; for (let i = 0; i < b.count; i++) { const X = Math.abs(b.getX(i)), Y = b.getY(i), Z = b.getZ(i); if (Math.abs(Y - y) < 0.012 && X < 0.012) frente = Math.max(frente, Z); if (Math.abs(Y - y) < 0.012 && Z > 0.03 && Z < 0.055) orelha = Math.max(orelha, X); }  orelha = Math.min(orelha, 0.067);
  const z = x => frente + 0.008 - 5 * x * x, dx = 0.0332, meia = 0.027, alto = 0.0178, borda = (s, t, k) => { const c = Math.cos(t), n = Math.sin(t), q = 3.4, r = 1 / Math.pow(Math.abs(c) ** q + Math.abs(n) ** q, 1 / q), lx = c * r * meia * k; return V3(s * (dx + lx), y + n * r * alto * k * (n < 0 ? 1.06 - 0.16 * c : 1) + 0.07 * lx, z(dx + lx)); };
  for (const s of [-1, 1]) {
    const P = [], I = [], N = 40, K = 6; for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) borda(s, i / N * 6.28319, j / K).toArray(P, P.length);
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); G.add(new THREE.Mesh(g, vidro));
    G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => borda(s, i / 28 * 6.28319, 1.03)), true), 56, 0.0021, 6, true), armacao));
    const x1 = dx + meia + 0.002, xo = Math.max(orelha + 0.004, x1 + 0.003), h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(s * x1, y + 0.009, z(x1)), V3(s * (xo + 0.001), y + 0.009, z(x1) - 0.02), V3(s * xo, y + 0.006, 0.02), V3(s * (xo - 0.002), y - 0.002, -0.012), V3(s * (xo - 0.008), y - 0.02, -0.026)]), 26, 0.0024, 6), armacao); G.add(h);
  }
  const xp = dx - meia; G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-xp - 0.002, y + 0.006, z(xp)), V3(0, y + 0.01, z(0) + 0.001), V3(xp + 0.002, y + 0.006, z(xp))]), 12, 0.0026, 6), armacao));
  prender(osso, G); return G;
}
export function porRabo(osso, corpo, cor = 0x1d140e) {      // cabelo comprido preso num rabo de cavalo; devolve a malha e a ponta, pra balançar
  const yH = osso.getWorldPosition(V3()).y, b = corpo.geometry.attributes.aBind, y = yH + 0.105; let zb = 9; for (let i = 0; i < b.count; i++) if (Math.abs(b.getY(i) - y) < 0.015 && Math.abs(b.getX(i)) < 0.03) zb = Math.min(zb, b.getZ(i));
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const c = cv.getContext("2d"), k = new THREE.Color(cor), hex = f => "#" + k.clone().multiplyScalar(f).getHexString(); c.fillStyle = hex(1); c.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 260; i++) { const x = i * 37 % 128; c.strokeStyle = hex(0.45 + (i * 53 % 100) / 55); c.globalAlpha = 0.55; c.lineWidth = 0.6 + i % 3 * 0.5; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + i % 7 - 3, 20, x + i % 5 - 2, 44, x + i % 9 - 4, 64); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.anisotropy = 4;
  const curva = new THREE.CatmullRomCurve3([V3(0, y, zb + 0.014), V3(0, y + 0.006, zb - 0.02), V3(0, y - 0.018, zb - 0.045), V3(0, y - 0.075, zb - 0.052), V3(0.004, y - 0.14, zb - 0.036), V3(0.006, y - 0.19, zb - 0.03)]), P = [], U = [], B = [], I = [], N = 22, M = 18;
  for (let j = 0; j <= N; j++) { const f = j / N, p = curva.getPointAt(f), d = curva.getTangentAt(f), lado = V3(1, 0, 0), cima = V3().crossVectors(d, lado).normalize(), r = f < 0.12 ? lerp(0.017, 0.011, f / 0.12) : lerp(0.011, 0.02, Math.min(1, (f - 0.12) / 0.25)) * (1 - Math.max(0, (f - 0.55) / 0.45) ** 1.7 * 0.94);
    for (let i = 0; i <= M; i++) { const a = i / M * 6.28319, on = 1 + 0.1 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 9 + f * 5); P.push(p.x + Math.cos(a) * r * on * 1.12 * lado.x, p.y + Math.sin(a) * r * on * 0.85 * cima.y, p.z + Math.sin(a) * r * on * 0.85 * cima.z); U.push(i / M, f * 1.6); B.push(Math.max(0, f - 0.12) ** 1.6); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i; I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("aBal", new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); g.computeVertexNormals();
  const u = { value: V3() }, malha = new THREE.Mesh(g, balancar(new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.7 }), u, "rabo-rosto")), G = new THREE.Group(); G.add(malha);
  const el = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0036, 8, 20), new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.9 })); el.position.copy(curva.getPointAt(0.12)); el.lookAt(curva.getPointAt(0.12).add(curva.getTangentAt(0.12))); G.add(el);
  prender(osso, G); return { malha, u, ponta: V3(0.006, y - 0.19, zb - 0.03) };
}
export function porCachos(osso, corpo, cor = 0x17100b, n = 380, seed = 7) {      // cachinhos soltos por cima do cabelo raspado, seguindo a cabeça
  const yH = osso.getWorldPosition(V3()).y, g = corpo.geometry, b = g.attributes.aBind, cab = g.attributes.aCab, ix = g.index.array, R = () => (seed = seed * 16807 % 2147483647) / 2147483647, T = [], a = V3(), c = V3(), d = V3(), no = V3(); let soma = 0, topo = -9;
  for (let i = 0; i < b.count; i++) if (cab.getX(i) > 0.5) topo = Math.max(topo, b.getY(i));
  for (let i = 0; i < ix.length; i += 3) { const [p, q, r] = [ix[i], ix[i + 1], ix[i + 2]]; if (Math.min(cab.getX(p), cab.getX(q), cab.getX(r)) < 0.6 || Math.min(b.getY(p), b.getY(q), b.getY(r)) < yH + 0.13) continue;
    a.fromBufferAttribute(b, p); c.fromBufferAttribute(b, q).sub(a); d.fromBufferAttribute(b, r).sub(a); no.crossVectors(c, d); const ar = no.length(); if (ar < 1e-8) continue; soma += ar; T.push([soma, a.clone(), c.clone(), d.clone(), no.clone().divideScalar(ar)]); }
  if (!T.length) return null;
  class Mola extends THREE.Curve { getPoint(t, o = V3()) { const z = t * 9.4, r = 0.0058 * (1 - 0.35 * t); return o.set(Math.cos(z) * r, t * 0.0125 - 0.002, Math.sin(z) * r); } }
  const im = new THREE.InstancedMesh(new THREE.TubeGeometry(new Mola(), 13, 0.0021, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, envMapIntensity: 0.6 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), gira = new THREE.Quaternion(), cima = V3(0, 1, 0), k = new THREE.Color(), base = new THREE.Color(cor);
  const C = V3(0, topo - 0.09, 0); { let s = 0; for (const t of T) s += t[1].z; C.z = s / T.length; }
  for (let i = 0; i < n; i++) { const x = R() * soma, t = T.find(t => t[0] >= x); let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } a.copy(t[1]).addScaledVector(t[2], u).addScaledVector(t[3], v); no.copy(t[4]); if (no.dot(d.subVectors(a, C)) < 0) no.negate();
    const e = (0.75 + 0.6 * R()) * lerp(0.6, 1, Math.min(1, Math.max(0, (a.y - yH - 0.13) / 0.05))); no.x += (R() - 0.5) * 0.9; no.y += (R() - 0.5) * 0.7; no.z += (R() - 0.5) * 0.9; no.normalize(); q.setFromUnitVectors(cima, no).multiply(gira.setFromAxisAngle(cima, R() * 6.28)); m.compose(a, q, d.setScalar(e)); im.setMatrixAt(i, m); im.setColorAt(i, k.copy(base).multiplyScalar(0.7 + 0.9 * R())); }
  prender(osso, im); return im;
}
// CABELO COMPRIDO mecha por mecha: nasce na risca, desce acompanhando a cabeça e cai por cima dos ombros
export function porCabelao(osso, cabeca, corpo, { cor = 0x17100c, raiz = cor, pontas = cor, risca = 0.012, comp = 0.3, onda = 0.004, aberto = 62, ate = 179, n = [24, 22, 16], seed = 5 } = {}) {
  const yH = osso.getWorldPosition(V3()).y, { C, raio, topo } = pele(cabeca, yH), R = () => (seed = seed * 16807 % 2147483647) / 2147483647, ss = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const F = new Map(), b = corpo.geometry.attributes.aBind, q = 0.02; for (let i = 0; i < b.count; i++) { const x = b.getX(i), y = b.getY(i), z = b.getZ(i); if (y < yH - 0.45 || y > yH - 0.02 || Math.abs(x) > 0.2) continue; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const k = (Math.round(x / q) + a) * 1000 + Math.round(y / q) + c, o = F.get(k); if (!o) F.set(k, [z, z]); else { o[0] = Math.min(o[0], z); o[1] = Math.max(o[1], z); } } }
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 512; const c = cv.getContext("2d"); c.lineCap = "round";
  for (let k = 0; k < 4; k++) for (let i = 0; i < 190; i++) { const m = k * 64 + 32, e = (R() + R() - 1), x0 = m + e * 27, fim = 512 * (1 - Math.abs(e) * 0.22 - R() * 0.16), l = 0.76 + R() * 0.42, g = Math.min(255, 205 * l) | 0; c.strokeStyle = `rgb(${g},${g},${g})`; c.lineWidth = 0.8 + R() * 1.7; c.beginPath(); c.moveTo(x0, -4); c.bezierCurveTo(x0 + R() * 6 - 3, fim * 0.35, x0 + R() * 8 - 4, fim * 0.7, m + (x0 - m) * 0.72 + R() * 6 - 3, fim); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
  const P = [], N = [], U = [], K = [], B = [], I = [], cA = new THREE.Color(raiz), cM = new THREE.Color(cor), cB = new THREE.Color(pontas), cc = new THREE.Color(), dir = V3(), d0 = V3(), d1 = V3(), eixo = V3(), pos = [], M = 20, LADOS = 3;
  const mecha = (s, fi, cam) => {                           // fi = direção em que a mecha cai (0 = frente, 180 = nuca)
    const a = fi * Math.PI / 180, tr = ss(fi, aberto, 175), pz = lerp(1.0, -0.75, tr) + (R() - 0.5) * 0.16 - cam * 0.05, fol = 0.002 + cam * 0.0045 + R() * 0.002, L = comp * (0.86 + 0.2 * R()) * (cam === 2 ? 0.88 : 1), f0 = R() * 6.28, col = Math.floor(R() * 4) / 4, cl = 0.8 + R() * 0.28, larg = 0.0165 + R() * 0.006;
    d0.set(risca / 0.09 + s * 0.02, 1, pz).normalize(); d1.set(s * Math.sin(a), -0.06, Math.cos(a)).normalize(); pos.length = 0; const nn = [];
    const NC = 9; for (let j = 0; j <= NC; j++) { const f = j / NC, w = Math.acos(Math.min(1, d0.dot(d1))), si = Math.sin(w); dir.copy(d0).multiplyScalar(Math.sin((1 - f) * w) / si).addScaledVector(d1, Math.sin(f * w) / si).normalize(); const r = raio(dir) + fol * (0.35 + 0.65 * ss(f, 0, 0.25)) + 0.006 * ss(f, 0.25, 0.8); pos.push(V3().copy(C).addScaledVector(dir, r)); nn.push(dir.clone()); }
    const u = pos[NC].clone(), h = V3(d1.x, 0, d1.z).normalize(), nb = M - NC; let zAnt = u.z; for (let j = 1; j <= nb; j++) { const f = j / nb, y = u.y - L * f, x = u.x * lerp(1, 0.94, ss(f, 0, 0.3)) + s * 0.012 * ss(f, 0.45, 1) + Math.sin(f * 9 + f0) * onda * f, frente = fi < 100, o = F.get(Math.round(x / q) * 1000 + Math.round(y / q)); let z = u.z + Math.cos(f * 8 + f0) * onda * f; if (o) z = frente ? Math.max(z, o[1] + 0.012 + cam * 0.005) : Math.min(z, o[0] - 0.012 - cam * 0.005); z = lerp(zAnt, z, 0.55); zAnt = z; pos.push(V3(x, y, z)); nn.push(h.clone().lerp(V3(s * 0.3, 0.25, frente ? 1 : -1).normalize(), 0.5 * ss(f, 0.3, 0.8)).normalize()); }
    const base = P.length / 3, tg = V3(), lado = V3(), p = V3();
    for (let j = 0; j <= M; j++) { tg.subVectors(pos[Math.min(M, j + 1)], pos[Math.max(0, j - 1)]).normalize(); lado.crossVectors(tg, nn[j]).normalize(); const f = j / M, l = larg * (0.7 + 0.5 * ss(f, 0, 0.35)) * (1 - 0.35 * ss(f, 0.75, 1)), y = pos[j].y; cc.copy(cA).lerp(cM, ss(f, 0.05, 0.4)).lerp(cB, ss(f, 0.45, 1)).multiplyScalar(cl * 1.5);
      for (let i = 0; i <= LADOS; i++) { const e = i / LADOS * 2 - 1; p.copy(pos[j]).addScaledVector(lado, e * l).addScaledVector(nn[j], -0.0035 * e * e); P.push(p.x, p.y, p.z); const n = nn[j]; N.push(n.x + lado.x * e * 0.45, n.y + 0.15, n.z + lado.z * e * 0.45); U.push(col + (0.02 + 0.21 * (e + 1) / 2), f * 0.985); K.push(cc.r, cc.g, cc.b); B.push(Math.min(1, Math.max(0, (yH + 0.03 - y) / (comp + 0.05))) ** 2); } }
    for (let j = 0; j < M; j++) for (let i = 0; i < LADOS; i++) { const k = base + j * (LADOS + 1) + i; I.push(k, k + 1, k + LADOS + 1, k + 1, k + LADOS + 2, k + LADOS + 1); }
  };
  for (const s of [-1, 1]) for (let cam = 0; cam < 3; cam++) { for (let i = 0; i < n[cam]; i++) mecha(s, lerp(aberto + cam * 4, ate, (i + R() * 0.5) / n[cam]), cam); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [["position", P, 3], ["normal", N, 3], ["uv", U, 2], ["color", K, 3], ["aBal", B, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I);
  const u = { value: V3() }, malha = new THREE.Mesh(g, balancar(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.72, envMapIntensity: 0.4 }), u, "cabelao-rosto")), G = new THREE.Group(); G.add(malha); prender(osso, G);
  return { malha, u, ponta: V3(0, yH + 0.03 - comp, C.z - 0.06) };
}
// BARBÃO: fios de verdade por cima da barba da foto; acompanham o maxilar e crescem pra baixo no queixo
export function porBarba(osso, cabeca, imagem, { cor = 0x1d140e, comp = 0.025, n = 3600, seed = 9 } = {}) {
  const yH = osso.getWorldPosition(V3()).y, g = cabeca.geometry, b = g.attributes.aBind, no = g.attributes.normal, uv = g.attributes.uv, ix = g.index.array, R = () => (seed = seed * 16807 % 2147483647) / 2147483647, ss = (x, a, c) => { x = Math.min(1, Math.max(0, (x - a) / (c - a))); return x * x * (3 - 2 * x); };
  const W = 512, cf = document.createElement("canvas"); cf.width = cf.height = W; const xf = cf.getContext("2d", { willReadFrequently: true }); xf.drawImage(imagem, 0, 0, W, W); const px = xf.getImageData(0, 0, W, W).data, luz = (u, v) => { const k = (Math.min(W - 1, Math.max(0, v * W | 0)) * W + Math.min(W - 1, Math.max(0, u * W | 0))) * 4; return (px[k] * 0.3 + px[k + 1] * 0.55 + px[k + 2] * 0.15) / 255; };
  const T = [], A = V3(), B = V3(), C = V3(), N = V3(); let soma = 0;
  for (let i = 0; i < ix.length; i += 3) { const [p, q, r] = [ix[i], ix[i + 1], ix[i + 2]]; if (uv.getX(p) < 0.37 && uv.getY(p) > 0.6) continue; A.fromBufferAttribute(b, p); if (A.y < yH - 0.065 || A.y > yH + 0.09 || A.z < -0.01) continue; B.fromBufferAttribute(b, q).sub(A); C.fromBufferAttribute(b, r).sub(A); const ar = N.crossVectors(B, C).length(); if (ar < 1e-9) continue; soma += ar; T.push([soma, p, q, r]); }
  const area = (x, y, z) => {                              // quanto de barba tem neste ponto (0 a 1)
    const a = Math.abs(x), teto = a > 0.034 ? lerp(0.03, 0.07, ss(a, 0.042, 0.07)) : 0.053, labio = Math.hypot(a / 0.031, (y - 0.0265) / 0.0155);
    return (1 - ss(y, teto - 0.01, teto + 0.004)) * ss(labio, 0.95, 1.25) * ss(y, -0.046, -0.03) * ss(z, lerp(0.045, 0.0, ss(y, -0.02, 0.03)), lerp(0.07, 0.025, ss(y, -0.02, 0.03))); };
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128; const c = cv.getContext("2d"); c.lineCap = "round";
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const x = k * 32 + 4 + R() * 24, l = 150 + R() * 105 | 0, f = 128 * (0.6 + R() * 0.38); c.strokeStyle = `rgb(${l},${l},${l})`; c.lineWidth = 1.6 + R() * 1.6; c.beginPath(); c.moveTo(x, -3); c.bezierCurveTo(x + R() * 14 - 7, f * 0.35, x + R() * 14 - 7, f * 0.7, Math.min(k * 32 + 30, Math.max(k * 32 + 2, x + R() * 12 - 6)), f); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const P = [], Nn = [], U = [], K = [], I = [], M = 4, k0 = new THREE.Color(cor), pele = luz(0.5, 0.2), p = V3(), d = V3(), nr = V3(), lado = V3(), cai = V3(); let feitos = 0;
  for (let e = 0; e < n * 14 && feitos < n; e++) {
    const s = R() * soma; let lo = 0, hi = T.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (T[m][0] < s) lo = m + 1; else hi = m; } const [, i0, i1, i2] = T[lo]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, m3 = f => f(i0) * w + f(i1) * u + f(i2) * v;
    p.set(m3(i => b.getX(i)), m3(i => b.getY(i)), m3(i => b.getZ(i))); const y = p.y - yH, a = Math.abs(p.x), tem = area(p.x, y, p.z), esc = luz(m3(i => uv.getX(i)), m3(i => uv.getY(i))) / pele; if (R() > tem * (y > -0.005 ? 1 - ss(esc, 0.55, 0.85) * 0.95 : 1)) continue;
    nr.set(m3(i => no.getX(i)), m3(i => no.getY(i)), m3(i => no.getZ(i))).normalize();
    const bigode = y > 0.036 && a < 0.036, queixo = ss(-y, -0.02, 0.022), L = (bigode ? 0.0065 : lerp(0.0105, comp, queixo * (1 - 0.6 * ss(a, 0.02, 0.05)))) * (0.75 + 0.5 * R()), larg = (0.0021 + R() * 0.0014) * (bigode ? 0.8 : lerp(0.6, 1, queixo)), base = P.length / 3, cl = 0.75 + R() * 0.7, col = Math.floor(R() * 4) / 4;
    cai.set(bigode ? Math.sign(p.x) * 0.9 : Math.sign(p.x) * 0.1 * (1 - queixo) - p.x * 9 * queixo, -1, 0.12).normalize(); d.copy(cai).addScaledVector(nr, 0.75 - cai.dot(nr)).normalize(); d.x += (R() - 0.5) * 0.5; d.z += (R() - 0.5) * 0.4; d.normalize(); lado.crossVectors(d, nr).normalize(); if (lado.lengthSq() < 0.5) lado.set(1, 0, 0); lado.applyAxisAngle(d, (R() - 0.5) * 1.6); p.addScaledVector(nr, -0.0015);
    for (let j = 0; j <= M; j++) { const f = j / M; for (const x of [-1, 1]) { P.push(p.x + lado.x * x * larg, p.y + lado.y * x * larg, p.z + lado.z * x * larg); Nn.push(nr.x + lado.x * x * 0.3, nr.y + 0.1, nr.z + lado.z * x * 0.3); U.push(col + (x > 0 ? 0.24 : 0.01), f); const z = cl * (0.8 + 0.5 * f); K.push(k0.r * z, k0.g * z, k0.b * z); } p.addScaledVector(d, L / M); d.lerp(cai, 0.32).normalize(); }
    for (let j = 0; j < M; j++) { const q = base + j * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } feitos++;
  }
  const geo = new THREE.BufferGeometry(); for (const [k, a, q] of [["position", P, 3], ["normal", Nn, 3], ["uv", U, 2], ["color", K, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); geo.setIndex(I);
  const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.4 })); prender(osso, o); return o;
}
