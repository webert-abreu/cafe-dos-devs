// Os carros, feitos de formas simples: um casco liso, a cabine de vidro, rodas e luzes. A frente aponta para +z.
// Cada vértice leva a cor e o acabamento: 0 fosco, 1 lataria, 2 vidro, -1 farol, -2 lanterna, -3 luz sempre acesa.
import * as THREE from 'three';
import type { Veiculo } from './rotas.js';
import type { Trio } from './tipos.js';
const PI = Math.PI,
  pot = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e,
  lin = (c: string) => new THREE.Color(c).toArray(),
  mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Os valores no ponto t de uma lista [t, ...valores]. */
const entre = (pts: number[][], t: number) => {
  let i = 1;
  while (i < pts.length - 1 && pts[i]![0]! < t) i++;
  const a = pts[i - 1]!,
    b = pts[i]!,
    k = Math.min(1, Math.max(0, (t - a[0]!) / (b[0]! - a[0]!))),
    s = k * k * (3 - 2 * k);
  return a.slice(1).map((v: number, e: number) => mix(v, b[e + 1]!, s));
};

function grade(n: number, m: number, f: (i: number, j: number) => number[]) {
  // malha n x m a partir de f(i, j) -> [x, y, z], fechada em j
  const p: number[] = [],
    ix = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) p.push(...f(i / n, j / m));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j,
        b = i * m + ((j + 1) % m),
        c = a + m,
        d = b + m;
      ix.push(a, b, c, b, d, c);
    }
  // as faces têm de olhar para fora do anel; se a malha foi montada no outro sentido, inverte
  const q = (i: number) => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]),
    meio = new THREE.Vector3();
  let fora = 0;
  for (let k = 0; k < p.length / 3; k++) meio.add(q(k));
  meio.multiplyScalar(3 / p.length);
  for (let k = 0; k < ix.length; k += 3) {
    const a = q(ix[k]!),
      v = q(ix[k + 1]!)
        .sub(a)
        .cross(q(ix[k + 2]!).sub(a));
    fora += v.dot(a.sub(meio));
  }
  if (fora < 0) for (let k = 0; k < ix.length; k += 3) [ix[k], ix[k + 1]] = [ix[k + 1]!, ix[k]!];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
interface Forma {
  L: number;
  w: number;
  roda: number;
  eixos: number[];
  /** posição, meia largura, alto e baixo do casco, de trás para a frente */
  casco: number[][];
  cabine: { y0: number; y1: number; f0: number; f1: number; t0: number; t1: number; w0: number; w1: number };
}
export interface Molde3D {
  geo: THREE.BufferGeometry;
  L: number;
  w: number;
  H: number;
}
const TIPOS: Record<'sedan' | 'suv' | 'hatch', Forma> = {
  sedan: {
    L: 4.75,
    w: 0.93,
    roda: 0.335,
    eixos: [1.42, -1.4],
    casco: [
      [0, 0.5, 0.7, 0.42],
      [0.03, 0.82, 0.74, 0.3],
      [0.1, 0.9, 0.84, 0.24],
      [0.3, 0.93, 0.96, 0.22],
      [0.5, 0.94, 0.99, 0.22],
      [0.78, 0.93, 1.01, 0.22],
      [0.93, 0.9, 1, 0.26],
      [0.98, 0.82, 0.94, 0.34],
      [1, 0.55, 0.84, 0.46],
    ],
    cabine: { y0: 0.92, y1: 1.45, f0: 1.02, f1: 0.22, t0: -1.78, t1: -1.05, w0: 0.85, w1: 0.64 },
  },
  suv: {
    L: 4.7,
    w: 0.96,
    roda: 0.37,
    eixos: [1.42, -1.42],
    casco: [
      [0, 0.55, 0.9, 0.46],
      [0.03, 0.86, 1, 0.34],
      [0.1, 0.94, 1.06, 0.28],
      [0.3, 0.96, 1.12, 0.26],
      [0.6, 0.96, 1.14, 0.26],
      [0.93, 0.95, 1.14, 0.3],
      [0.98, 0.88, 1.08, 0.38],
      [1, 0.6, 0.98, 0.5],
    ],
    cabine: { y0: 1.04, y1: 1.72, f0: 1.05, f1: 0.42, t0: -2.2, t1: -1.92, w0: 0.88, w1: 0.7 },
  },
  hatch: {
    L: 4.05,
    w: 0.88,
    roda: 0.31,
    eixos: [1.25, -1.2],
    casco: [
      [0, 0.5, 0.72, 0.42],
      [0.03, 0.78, 0.78, 0.3],
      [0.1, 0.86, 0.88, 0.24],
      [0.3, 0.88, 0.97, 0.22],
      [0.6, 0.88, 1, 0.22],
      [0.94, 0.86, 1.02, 0.26],
      [0.985, 0.78, 0.96, 0.34],
      [1, 0.55, 0.86, 0.46],
    ],
    cabine: { y0: 0.92, y1: 1.47, f0: 0.95, f1: 0.25, t0: -1.92, t1: -1.5, w0: 0.81, w1: 0.63 },
  },
};
export function carro(tipo: Veiculo = 'sedan', cor = '#8c1f1a'): Molde3D {
  const P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    A: number[] = [];
  const poe = (g0: THREE.BufferGeometry, c: number[], liso: number, m?: THREE.Matrix4) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (m) g.applyMatrix4(m);
    const lugar = g.getAttribute('position'),
      n = lugar.count;
    P.push(...lugar.array);
    N.push(...g.getAttribute('normal').array);
    for (let i = 0; i < n; i++) {
      C.push(...c);
      A.push(liso);
    }
  };
  const em = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z),
    caixa = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      c: number[],
      l: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => poe(new THREE.BoxGeometry(w, h, d), c, l, em(x, y, z, rx, ry, rz));
  const lata = lin(cor),
    preto = lin('#0d0d0f'),
    borracha = lin('#0a0a0b'),
    vidro = lin('#0b1016'),
    cromo = lin('#b9bcc0'),
    farol = [2.6, 2.3, 1.7],
    lanterna = [1.5, 0.06, 0.03];
  const rodas = (eixos: number[], w: number, R: number, l = 0.2) => {
    for (const z of eixos)
      for (const s of [-1, 1]) {
        poe(
          new THREE.CylinderGeometry(R + 0.055, R + 0.055, 0.05, 26).rotateZ(PI / 2),
          preto,
          0,
          em(s * (w - 0.018), R + 0.01, z),
        );
        poe(new THREE.CylinderGeometry(R, R, l, 26).rotateZ(PI / 2), borracha, 0, em(s * (w - l / 2 + 0.03), R, z));
        poe(
          new THREE.CylinderGeometry(R * 0.66, R * 0.6, 0.03, 18).rotateZ((-s * PI) / 2),
          cromo.map(v => v * 0.55),
          1,
          em(s * (w + 0.03), R, z),
        );
        poe(
          new THREE.CylinderGeometry(R * 0.2, R * 0.2, 0.035, 12).rotateZ(PI / 2),
          preto,
          0,
          em(s * (w + 0.04), R, z),
        );
      }
  };
  if (tipo === 'onibus' || tipo === 'furgao') {
    const O = tipo === 'onibus',
      L = O ? 10.4 : 6.2,
      w = O ? 1.24 : 1.05,
      H = O ? 2.95 : 2.75,
      R = O ? 0.46 : 0.38,
      y0 = 0.34,
      branco = lin(O ? '#e6e8ea' : cor),
      azul = lin('#16509c');
    const bloco = (z0: number, z1: number, a: number, b: number, W: number, c: number[], l: number, q = 9) =>
        poe(
          grade(14, 32, (i: number, j: number) => {
            const e = i < 0.5 ? Math.min(1, i * 7) : Math.min(1, (1 - i) * 7),
              k = 0.93 + 0.07 * Math.sqrt(1 - (1 - e) ** 2),
              t = j * 2 * PI,
              z = mix(z0, z1, i < 0.143 ? i * 0.7 : i > 0.857 ? 1 - (1 - i) * 0.7 : 0.1 + ((i - 0.143) / 0.714) * 0.8);
            return [pot(Math.cos(t), 2 / q) * W * k, (a + b) / 2 + ((pot(Math.sin(t), 2 / q) * (b - a)) / 2) * k, z];
          }),
          c,
          l,
        ),
      tampa = (z: number, a: number, b: number, W: number, c: number[], l: number) =>
        caixa(W * 1.8, (b - a) * 0.9, 0.04, 0, (a + b) / 2, z, c, l);
    if (O) {
      bloco(-L / 2, L / 2, y0, H, w, branco, 1);
      for (const s of [-1, 1]) {
        tampa(s * (L / 2 - 0.02), y0, H, w, branco, 1);
        caixa(0.02, 0.95, L * 0.9, s * w, 1.95, 0, vidro, 2);
        caixa(0.024, 0.22, L * 0.94, s * w, 1.24, 0, azul, 1);
        for (let i = 0; i < 8; i++) caixa(0.03, 0.98, 0.07, s * w, 1.95, -L * 0.4 + i * L * 0.115, preto, 0);
      }
      caixa(w * 1.72, 1.25, 0.05, 0, 1.75, L / 2 + 0.005, vidro, 2);
      caixa(w * 1.3, 0.24, 0.05, 0, 2.62, L / 2 + 0.012, [1.5, 0.75, 0.12], -3);
      caixa(w * 1.5, 0.8, 0.05, 0, 2.05, -L / 2 - 0.005, vidro, 2);
      caixa(0.02, 1.8, 0.9, w + 0.005, 1.35, L * 0.39, vidro, 2);
      caixa(
        1.5,
        0.22,
        2.4,
        0,
        H + 0.08,
        -1.6,
        branco.map(v => v * 0.8),
        0,
      );
      rodas([L * 0.3, -L * 0.27], w, R, 0.28);
    } else {
      bloco(-L / 2, L / 2 - 1.75, 0.5, H, w, lin('#dfe2e4'), 1);
      tampa(-L / 2 + 0.01, 0.5, H, w, lin('#cfd3d6'), 1);
      tampa(L / 2 - 1.77, 0.5, H, w, lin('#dfe2e4'), 1);
      for (const s of [-1, 1]) caixa(0.02, 0.95, 2.9, s * w * 1.002, 1.7, -0.95, lata, 1);
      bloco(L / 2 - 1.85, L / 2, y0, 1.32, w * 0.93, lata, 1);
      tampa(L / 2 - 0.02, y0, 1.3, w * 0.93, lata, 1);
      poe(
        new THREE.CylinderGeometry(0.62 * Math.SQRT2, 0.94 * Math.SQRT2, 0.78, 4, 1).rotateY(PI / 4).scale(1, 1, 0.86),
        vidro,
        2,
        em(0, 1.68, L / 2 - 1.02),
      );
      caixa(1.3, 0.06, 1.1, 0, 2.08, L / 2 - 1.05, lata, 1);
      caixa(w * 1.9, 0.16, L * 0.95, 0, 0.46, 0, preto, 0);
      rodas([L * 0.33, -L * 0.3], w * 0.97, R, 0.26);
    }
    for (const s of [-1, 1]) {
      caixa(0.3, 0.16, 0.05, s * w * 0.72, O ? 0.82 : 0.86, L / 2 + 0.02, farol, -1);
      caixa(0.16, 0.34, 0.05, s * w * 0.84, O ? 1.05 : 0.78, -L / 2 - 0.02, lanterna, -2);
    }
    return fecha({ L, w, H });
  }
  const T = TIPOS[tipo === 'taxi' ? 'sedan' : tipo],
    { L, w } = T,
    c = T.cabine;
  poe(
    grade(44, 40, (i: number, j: number) => {
      const u = i,
        [k, alto, baixo] = entre(T.casco, u) as Trio,
        a = j * 2 * PI,
        s = Math.sin(a),
        y = (alto + baixo) / 2 + (pot(s, 0.46) * (alto - baixo)) / 2,
        cint = 1 - 0.05 * Math.max(0, (y - 0.62) / 0.45) - 0.06 * Math.max(0, (0.45 - y) / 0.25);
      return [pot(Math.cos(a), 0.42) * k * cint, y, (u - 0.5) * -L];
    }),
    lata,
    1,
  );
  for (const [t, s] of [
    [0, 1],
    [1, -1],
  ] as const) {
    const [k, alto, baixo] = T.casco[t ? T.casco.length - 1 : 0]!.slice(1) as Trio;
    caixa(k * 1.7, (alto - baixo) * 0.82, 0.05, 0, (alto + baixo) / 2, s * (L / 2 - 0.02), lata, 1);
  }
  // cabine: anéis do cinto até o teto; o teto é da cor do carro
  const anel = (v: number, j: number, folga = 0) => {
    const a = j * 2 * PI,
      e = v ** 1.15,
      f = mix(c.f0, c.f1, e),
      t = mix(c.t0, c.t1, e),
      W = mix(c.w0, c.w1, e ** 1.3) + folga,
      z = pot(Math.sin(a), 0.34);
    return [pot(Math.cos(a), 0.34) * W, mix(c.y0, c.y1, v), (f + t) / 2 + z * ((f - t) / 2 + folga)];
  };
  poe(
    grade(8, 48, (i: number, j: number) => anel(i * 0.9, j)),
    vidro,
    2,
  );
  poe(
    grade(8, 48, (i: number, j: number) => {
      const v = 0.88 + i * 0.12,
        [x, , z] = anel(Math.min(1, v), j, 0.012) as Trio,
        k = i < 0.4 ? 1 : 1 - ((i - 0.4) / 0.6) ** 2.2,
        zc = (c.f1 + c.t1) / 2;
      return [
        x * k,
        mix(c.y0, c.y1, 0.88) + (c.y1 - c.y0) * 0.15 * Math.sin((Math.min(1, i * 1.15) * PI) / 2),
        zc + (z - zc) * k,
      ];
    }),
    lata,
    1,
  );
  for (const s of [-1, 1])
    for (const [j, l] of [
      [0.118, 0.055],
      [0.0, 0.06],
      [0.382, 0.075],
    ] as const) {
      const q = s > 0 ? j : 0.5 - j,
        a = new THREE.Vector3(...anel(0.0, (q + 1) % 1, 0.012)),
        b = new THREE.Vector3(...anel(0.9, (q + 1) % 1, 0.012));
      if (j === 0) {
        a.z -= 0.1;
        b.z = a.z;
      }
      const d = b.clone().sub(a);
      poe(
        new THREE.BoxGeometry(0.03, d.length(), l),
        lata,
        1,
        new THREE.Matrix4().compose(
          a.clone().add(b).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
          new THREE.Vector3(1, 1, 1),
        ),
      );
    }
  rodas(T.eixos, w, T.roda);
  const yF = T.casco[1]![2]! - 0.1,
    zF = L / 2 - 0.05;
  for (const s of [-1, 1]) {
    caixa(0.36, 0.13, 0.1, s * w * 0.66, yF, zF, farol, -1, 0, s * 0.3);
    caixa(0.34, 0.13, 0.09, s * w * 0.66, T.casco.at(-2)![2]! - 0.12, -zF - 0.005, lanterna, -2, 0, -s * 0.25);
    caixa(0.2, 0.12, 0.1, s * (w + 0.02), c.y0 + 0.08, c.f0 - 0.22, lata, 1);
    caixa(0.012, 0.025, 0.16, s * (w + 0.002), 0.84, 0.1, cromo, 1);
    caixa(0.012, 0.025, 0.16, s * (w + 0.002), 0.84, -0.85, cromo, 1);
    caixa(0.006, 0.5, 0.012, s * (w * 0.985), 0.66, -0.42, preto, 0);
    caixa(0.006, 0.5, 0.012, s * (w * 0.985), 0.66, 0.72, preto, 0);
  }
  caixa(w * 0.86, 0.17, 0.06, 0, yF - 0.03, zF + 0.035, preto, 0);
  caixa(w * 1.3, 0.1, 0.06, 0, 0.4, zF - 0.0, preto, 0);
  caixa(0.32, 0.11, 0.02, 0, 0.56, -zF - 0.07, lin('#e9c64a'), 0);
  caixa(w * 1.3, 0.1, 0.06, 0, 0.38, -zF, preto, 0);
  if (tipo === 'taxi') {
    caixa(0.62, 0.16, 0.2, 0, c.y1 + 0.1, (c.f1 + c.t1) / 2, [2.2, 1.8, 1], -3);
    caixa(0.66, 0.03, 0.24, 0, c.y1 + 0.015, (c.f1 + c.t1) / 2, preto, 0);
    for (const s of [-1, 1])
      for (let i = 0; i < 14; i++)
        for (const k of [0, 1])
          if ((i + k) % 2) caixa(0.008, 0.055, 0.11, s * (w * 0.995), 0.735 + k * 0.055, 0.82 - i * 0.11, preto, 0);
  }
  return fecha({ L, w, H: c.y1 });
  function fecha(info: { L: number; w: number; H: number }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('liso', new THREE.Float32BufferAttribute(A, 1));
    return { geo: g, ...info };
  }
}
