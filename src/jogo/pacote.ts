// Lê os pacotes feitos por cenario/gente.html: um cabeçalho em JSON e os dados crus logo depois.
import * as THREE from 'three';
type Lista<T> = { new (b: ArrayBuffer, de: number, n: number): T; readonly BYTES_PER_ELEMENT: number };
export interface Pacote<C> {
  cab: C;
  /** Um pedaço dos dados, já no tipo de lista pedido. */
  le: <T>(k: string, T: Lista<T>) => T;
}
export async function pacote<C>(url: string): Promise<Pacote<C>> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  const b = await r.arrayBuffer(),
    n = new Uint32Array(b, 0, 1)[0] ?? 0,
    cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as C & {
      onde: Record<string, [number, number]>;
    },
    o = 4 + n;
  return {
    cab,
    le: (k, T) => {
      const [i, t] = cab.onde[k] ?? [0, 0];
      return new T(b, o + i, t / T.BYTES_PER_ELEMENT);
    },
  };
}
export async function textura(bytes: Uint8Array<ArrayBuffer>, vira = false): Promise<THREE.Texture> {
  const t = new THREE.Texture(
    await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), {
      imageOrientation: vira ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
    }),
  );
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}
