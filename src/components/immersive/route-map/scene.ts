/**
 * Scroll-driven 3D route map ("chain" version) — port of the
 * `hexalog-route-map-chain` prototype (three r147 UMD) to three r187 modules.
 *
 * Loaded only via dynamic `import()` from RouteMapChain.tsx. The scene owns its
 * own <canvas> (appended to `host`) so a fresh WebGL context is used every time
 * it is (re)created, and everything is released in `dispose()`.
 */
import * as THREE from "three";
import { Water } from "three/addons/objects/Water.js";
import { createHifi, drawLogo, type Draw } from "./hifi";
import { LEG_END, LEG_START, S8, STEP_COUNT } from "./timeline";

export type RouteMapSceneOptions = {
  /** Element the canvas is appended to (absolutely filled). */
  host: HTMLElement;
  /** The tall section; p = how far it has scrolled through its pinned range. */
  way: HTMLElement;
  /** Overlay title, faded out over the intro. */
  title: HTMLElement | null;
  /** Bottom chain strip, faded in at the end of the intro. */
  chain: HTMLElement | null;
  /** Eight stage labels painted on the map pins. */
  labels: string[];
  /** Called whenever the active stage changes (-1 = intro, 0–7 = stage). */
  onStep: (active: number) => void;
  /** Called if the WebGL context is lost after creation. */
  onContextLost?: () => void;
  signal?: AbortSignal;
};

export type RouteMapScene = { dispose: () => void };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Resolved Geist family list (next/font exposes it as --font-geist). */
function resolveFont(el: HTMLElement) {
  const v = getComputedStyle(el).getPropertyValue("--font-geist").trim();
  return v ? `${v}, ui-sans-serif, system-ui, sans-serif` : "ui-sans-serif, system-ui, sans-serif";
}

export async function createRouteMapScene(o: RouteMapSceneOptions): Promise<RouteMapScene> {
  const T = THREE;
  const { host, way, signal } = o;
  const mobile = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const font = resolveFont(host);
  // Make sure Geist is ready before it is painted into canvas textures.
  await Promise.all([
    document.fonts.load(`600 38px ${font}`),
    document.fonts.load(`bold 92px ${font}`),
  ]).catch(() => undefined);

  const disposers: (() => void)[] = [];
  let disposed = false;
  const aborted = () => disposed || signal?.aborted === true;

  /* ---------------------------------------------------------- renderer */
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .6s ease";
  const renderer = new T.WebGLRenderer({
    canvas,
    // The composer renders into its own target and SMAA handles AA, so the
    // default framebuffer doesn't need MSAA.
    antialias: false,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  host.appendChild(canvas);
  const onLost = (e: Event) => {
    e.preventDefault();
    if (!disposed) o.onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  disposers.push(() => canvas.removeEventListener("webglcontextlost", onLost));

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping; // the grade pass tone-maps
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap; // PCFSoftShadowMap was removed in r18x

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.5, 60000);
  const HF = createHifi(font);

  const fail = (): never => {
    dispose();
    throw new DOMException("Route map creation aborted", "AbortError");
  };

  // kit-level helpers (seeded separately from HF.r, as in the prototype)
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => {
    let u = 0;
    for (let i = 0; i < 4; i++) u += rnd();
    return u / 2 - 1;
  };
  const ctex = (w: number, h: number, draw: Draw, srgb = true) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    HF.textures.add(t);
    return t;
  };
  const glowTex = ctex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,.5)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  const mkGlow = (hexc: number, size: number, pos: [number, number, number], parent: THREE.Object3D) => {
    const sp = new T.Sprite(
      new T.SpriteMaterial({ map: glowTex, color: hexc, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }),
    );
    sp.scale.set(size, size, 1);
    sp.position.set(...pos);
    parent.add(sp);
    return sp;
  };
  const std = (c: THREE.ColorRepresentation, r = 0.6, m = 0.1) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const B = (sz: [number, number, number], p: [number, number, number], m: THREE.Material, parent: THREE.Object3D) => {
    const me = new T.Mesh(new T.BoxGeometry(...sz), m);
    me.position.set(...p);
    me.castShadow = me.receiveShadow = true;
    parent.add(me);
    return me;
  };

  /* ------------------------------------------------------ environment */
  scene.environment = HF.skyEnv(renderer, { elev: 26, az: 210, turb: 4 });
  // r187's PMREM uses GGX importance sampling (r147 used a Gaussian blur), so
  // the sun lobe stays brighter on glossy paint; 0.8 matches the prototype
  // frame-for-frame within a few RGB levels.
  scene.environmentIntensity = 0.8;
  scene.background = new T.Color("#e9e3f7");
  scene.fog = new T.Fog(0xd9d0f0, 4200, 9500);
  // r147 used "legacy" lights, which multiplied punctual/hemisphere light
  // intensities by π internally. r155+ is physically based, so scale by π to
  // keep the prototype's exposure.
  scene.add(new T.HemisphereLight(0xffffff, 0xb8a8d8, 0.4 * Math.PI));
  const sun = new T.DirectionalLight(0xfff2e0, 1.7 * Math.PI);
  sun.castShadow = true;
  const shadowSize = mobile ? 2048 : 4096;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.normalBias = 1.2;
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 1.5; // approximates the old PCFSoft kernel
  scene.add(sun);
  scene.add(sun.target);

  /* ------------------------------------------------------------ terrain */
  const hsh = (x: number, z: number) => {
    const q = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return q - Math.floor(q);
  };
  const vn = (x: number, z: number) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz);
  };
  const fb = (x: number, z: number) => {
    let v = 0;
    let a = 0.5;
    let f = 1;
    for (let k = 0; k < 4; k++) {
      v += a * vn(x * f, z * f);
      f *= 2.1;
      a *= 0.5;
    }
    return v;
  };
  // two coasts: origin land in the west, the sea, destination land in the east
  const MX0 = -1800;
  const MX1 = 950;
  const MW = MX1 - MX0;
  const MCX = -425;
  const MD = 1500;
  const qz = (z: number) => ss(1 - Math.abs(z - 190) / 90);
  const oc = (z: number) => lerp(-1050 + (fb(z / 170, 9) - 0.5) * 110, -1046, qz(z));
  const dc = (z: number) => lerp(-545 + (fb(z / 160, 3) - 0.5) * 120, -548, qz(z));
  const isWater = (x: number, z: number) => x > oc(z) && x < dc(z);
  const hgt = (x: number, z: number) =>
    isWater(x, z) ? -14 : 1.2 + Math.pow(fb(x / 220 + 7, z / 220 + 2), 2.2) * (38 * ss((x + 520) / 200) + 24 * ss((-1110 - x) / 200));
  const PTS: [number, number][] = [
    [-1320, 30], [-1265, 85], [-1200, 135], [-1130, 172], [-1066, 192], [-1000, 212], [-900, 236], [-800, 242],
    [-700, 226], [-612, 200], [-530, 178], [-470, 140], [-400, 90], [-330, 30], [-250, -40], [-170, 10],
    [-80, 60], [-10, 80], [80, 40], [150, -30], [230, -60], [310, -20], [380, 30], [450, 40],
  ];
  const CKI = [0, 2, 7, 11, 14, 17, 20, 23];
  const PORT_O = 4;
  const PORT_D = 10;
  const LABELS = o.labels;
  const curve = new T.CatmullRomCurve3(PTS.map(([x, z]) => new T.Vector3(x, Math.max(hgt(x, z), -1.6) + 0.6, z)));
  const CL = curve.getLength();
  // arc-length position of each control point
  const uOf = (() => {
    const N = 4000;
    const pts = curve.getSpacedPoints(N);
    return (i: number) => {
      const [x, z] = PTS[i];
      let b = 0;
      let bd = 1e9;
      for (let k = 0; k <= N; k++) {
        const d = (pts[k].x - x) ** 2 + (pts[k].z - z) ** 2;
        if (d < bd) {
          bd = d;
          b = k;
        }
      }
      return b / N;
    };
  })();
  const U = CKI.map(uOf);
  const UO = uOf(PORT_O);
  const UD = uOf(PORT_D);
  const SAMP = curve.getSpacedPoints(400);
  const nearRoute = (x: number, z: number, r: number) => SAMP.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < r * r);

  await yieldToMain();
  if (aborted()) fail();

  // map texture
  const mapTex = ctex(1100, 600, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = MX0 + (i / w) * MW;
        const z = (j / h - 0.5) * MD;
        const k = (j * w + i) * 4;
        let c: number[];
        if (isWater(x, z)) c = [110, 96, 200];
        else {
          const e = hgt(x, z);
          const t = Math.min(1, e / 38);
          c = [lerp(188, 118, t), lerp(176, 100, t), lerp(226, 186, t)];
          if (Math.abs((e % 6) - 3) < 0.25) c = c.map((v) => v - 14);
        }
        im.data[k] = c[0];
        im.data[k + 1] = c[1];
        im.data[k + 2] = c[2];
        im.data[k + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    g.strokeStyle = "rgba(255,255,255,.85)";
    g.lineWidth = 2;
    const X = (x: number) => ((x - MX0) / MW) * w;
    const Z = (z: number) => (z / MD + 0.5) * h;
    for (let r = 0; r < 60; r++) {
      const west = r < 20;
      let x = west ? -1760 + rnd() * 680 : -500 + rnd() * 1400;
      let z = -700 + rnd() * 1400;
      g.beginPath();
      g.moveTo(X(x), Z(z));
      for (let k = 0; k < 6; k++) {
        const nx = x + (rnd() - 0.4) * 120;
        const nz = z + (rnd() - 0.5) * 120;
        if (isWater(nx, nz)) break;
        x = nx;
        z = nz;
        g.lineTo(X(x), Z(z));
      }
      g.stroke();
    }
  });

  await yieldToMain();
  if (aborted()) fail();

  const mg = new T.PlaneGeometry(MW, MD, 360, 200);
  mg.rotateX(-Math.PI / 2);
  mg.translate((MX0 + MX1) / 2, 0, 0);
  {
    const pa = mg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, Math.max(-14, hgt(pa.getX(i), pa.getZ(i))));
  }
  mg.computeVertexNormals();
  const map = new T.Mesh(
    mg,
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0,
      map: mapTex,
      normalMap: HF.clone(HF.noiseN, 70, 40),
      normalScale: new T.Vector2(0.5, 0.5),
    }),
  );
  map.receiveShadow = true;
  scene.add(map);

  const waterRes = mobile ? 256 : 512;
  const sea = new Water(new T.PlaneGeometry(7000, 5000), {
    textureWidth: waterRes,
    textureHeight: waterRes,
    waterNormals: HF.waterN,
    sunDirection: new T.Vector3(-0.4, 0.7, 0.5).normalize(),
    sunColor: 0xffffff,
    waterColor: 0x4a3fa8,
    distortionScale: 2,
    fog: true,
  });
  {
    // r147 → r187: Water's Fresnel base and albedo mix changed; restore the
    // prototype's (brighter, more reflective) look.
    const m = sea.material as THREE.ShaderMaterial;
    m.fragmentShader = m.fragmentShader
      .replace("float rf0 = 0.02;", "float rf0 = 0.3;")
      .replace(
        "reflectionSample + specularLight, reflectance );",
        "( vec3( 0.1 ) + reflectionSample * 0.9 + reflectionSample * specularLight ), reflectance );",
      );
    m.needsUpdate = true;
  }
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(MCX, -2.4, 0);
  scene.add(sea);
  camera.near = 6;
  camera.far = 11000;
  camera.updateProjectionMatrix();

  // roads on land only, sampled from the route so they line up
  const sub = (a: number, b: number) =>
    new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => curve.getPointAt(lerp(a, b, i / 59))));
  const roadM = std(0x8a80b0, 0.7);
  for (const [a, b] of [
    [0, UO],
    [UD, 1],
  ]) {
    const r = new T.Mesh(new T.TubeGeometry(sub(a, b), 300, 2.4, 6, false), roadM);
    r.receiveShadow = true;
    scene.add(r);
  }
  const routeG = new T.TubeGeometry(curve, 700, 3.2, 8, false);
  const route = new T.Mesh(routeG, new T.MeshBasicMaterial({ color: 0xffd728 }));
  route.position.y = 0.4;
  scene.add(route);

  /* ---------------------------------------------------------- landmarks */
  const frameAt = (u: number, side: number, off: number) => {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(Math.min(u, 0.999));
    const n = new T.Vector3(-t.z, 0, t.x).normalize();
    const q = p.clone().addScaledVector(n, side * off);
    q.y = Math.max(0, hgt(q.x, q.z));
    return { pos: q, rot: Math.atan2(-t.z, t.x) };
  };
  const RES: [number, number, number][] = [];
  const place = (g: THREE.Object3D, u: number, side: number, off: number, r: number) => {
    const f = frameAt(u, side, off);
    g.position.copy(f.pos);
    g.rotation.y = f.rot;
    scene.add(g);
    RES.push([f.pos.x, f.pos.z, r]);
    return g;
  };
  const white = HF.mat(0xf3f1f8, 0.6, 0.1);
  const lavM = HF.mat(0xd9d0f0, 0.6, 0.1);
  const purM = HF.paint(0x6a2bb0, { metalness: 0.2, roughness: 0.45 });
  const deepM = HF.mat(0x2a1a52, 0.6, 0.2);
  const glassM = HF.glass();
  const yelM = HF.mat(0xffd728, 0.45, 0.2);
  const darkM = HF.mat(0x2a2830, 0.7, 0.2);
  const cardM = HF.mat(0xc9a26b, 0.85, 0);
  const prism = (w: number, h: number, d: number, m: THREE.Material) => {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(w, 0);
    s.lineTo(0, h);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    const me = new T.Mesh(g, m);
    me.castShadow = me.receiveShadow = true;
    return me;
  };
  const yard = (g: THREE.Object3D, x0: number, z0: number, nx: number, nz: number, lv: number) => {
    const s: [number, number, number][] = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const t = 1 + Math.floor(HF.r() * lv);
        for (let k = 0; k < t; k++) s.push([x0 + i * 12.6, 1.3 + k * 2.6, z0 + j * 2.7]);
      }
    const st = HF.stack(s, HF.PAL);
    g.add(st);
    return st;
  };

  // 01 Factory
  const CHIM = new T.Vector3();
  {
    const g = new T.Group();
    B([64, 14, 36], [0, 7, 0], white, g);
    for (let i = 0; i < 4; i++) {
      const t = prism(16, 8, 36, lavM);
      t.position.set(-32 + i * 16, 14, 0);
      g.add(t);
      const gl = new T.Mesh(new T.PlaneGeometry(36, 8), glassM);
      gl.position.set(-32 + i * 16 + 0.05, 18, 0);
      gl.rotation.y = -Math.PI / 2;
      g.add(gl);
    }
    const ch = new T.Mesh(new T.CylinderGeometry(2.2, 2.8, 44, 14), HF.mat(0xbcb3d9, 0.6, 0.2));
    ch.position.set(-26, 22, -20);
    ch.castShadow = true;
    g.add(ch);
    const cap = new T.Mesh(new T.CylinderGeometry(2.5, 2.5, 3, 14), purM);
    cap.position.set(-26, 42, -20);
    cap.castShadow = cap.receiveShadow = true;
    g.add(cap);
    B([20, 10, 16], [42, 5, 6], white, g);
    B([20.2, 1.4, 16.2], [42, 10.4, 6], purM, g);
    for (let i = 0; i < 3; i++) B([4, 3, 0.3], [36 + i * 6, 6, 14.2], glassM, g);
    const c1 = HF.container(0x8a36c4);
    c1.position.set(10, 1.3, 24);
    g.add(c1);
    const c2 = HF.container(0x2f5f96);
    c2.position.set(10, 1.3, 27);
    g.add(c2);
    place(g, U[0], 1, 50, 60);
    g.updateMatrixWorld(true);
    ch.getWorldPosition(CHIM);
    CHIM.y += 22;
  }
  // chimney smoke
  const puffT = ctex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,.9)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  const PUFF = Array.from({ length: 9 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puffT, color: 0xf4f2fa, transparent: true, depthWrite: false }));
    scene.add(s);
    return s;
  });
  // 02 Consolidation hub
  {
    const g = new T.Group();
    B([58, 12, 30], [0, 6, 0], white, g);
    B([58.4, 1.2, 30.4], [0, 12.4, 0], lavM, g);
    B([58.6, 1.6, 0.4], [0, 10, 15.3], purM, g);
    for (let i = 0; i < 5; i++) B([6, 7, 0.4], [-22 + i * 11, 3.5, 15.3], darkM, g);
    yard(g, -24, -34, 5, 5, 3);
    place(g, U[1], 1, 46, 62);
  }
  // origin port: cranes + yard
  for (let i = 0; i < 2; i++) {
    const c = HF.crane();
    c.scale.setScalar(0.55);
    c.rotation.y = -Math.PI / 2;
    c.position.set(-1058, 0, 150 + i * 84);
    scene.add(c);
  }
  {
    const g = new T.Group();
    yard(g, 0, 0, 4, 8, 3);
    g.position.set(-1130, 0, 215);
    g.rotation.y = 0.1;
    scene.add(g);
    RES.push([-1110, 225, 40]);
  }
  // destination port cranes
  for (let i = 0; i < 3; i++) {
    const c = HF.crane();
    c.scale.setScalar(0.55);
    c.rotation.y = Math.PI / 2;
    c.position.set(-536, 0, [118, 146, 236][i]);
    scene.add(c);
  }
  {
    const g = new T.Group();
    yard(g, 0, 0, 4, 7, 3);
    g.position.set(-500, 0, 236);
    g.rotation.y = -0.2;
    scene.add(g);
    RES.push([-480, 244, 36]);
  }
  // 04 Customs gate across the road
  const BAR = new T.Group();
  {
    const g = new T.Group();
    const cm = HF.mat(0xf3f1f8, 0.5, 0.2);
    B([16, 1.6, 40], [0, 11, 0], cm, g);
    B([16.2, 0.8, 40.2], [0, 10, 0], purM, g);
    for (const x of [-6.5, 6.5]) for (const z of [-17, 17]) B([1.2, 10, 1.2], [x, 5, z], cm, g);
    for (const z of [-23, 23]) {
      B([7, 6, 6], [0, 3, z], white, g);
      B([7.4, 0.8, 6.4], [0, 6.4, z], purM, g);
      B([0.2, 2.4, 4], [3.6, 3.6, z], glassM, g);
    }
    const stripe = HF.tex(
      HF.cv(256, 16, (c, _w, h) => {
        for (let i = 0; i < 8; i++) {
          c.fillStyle = i % 2 ? "#26124d" : "#ffd728";
          c.fillRect(i * 32, 0, 32, h);
        }
      }),
    );
    const arm = new T.Mesh(new T.BoxGeometry(0.7, 0.7, 30), HF.mat(0xffffff, 0.5, 0.1, { map: stripe }));
    arm.position.set(0, 0, 15);
    arm.castShadow = true;
    BAR.add(arm);
    BAR.position.set(-9, 2.4, -17);
    g.add(BAR);
    B([1.4, 3, 1.4], [-9, 1.5, -17], darkM, g);
    place(g, U[3], 0, 0, 0);
    RES.pop();
  }
  // 05 Warehousing: big DC with the logo on the roof
  {
    const g = new T.Group();
    B([92, 16, 52], [0, 8, 0], white, g);
    const rt = HF.tex(
      HF.cv(512, 288, (c, w, h) => {
        c.fillStyle = "#5b2aa0";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "rgba(255,255,255,.06)";
        for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 6, h);
        drawLogo(c, w * 0.5, h * 0.5, 0.32, 0.32);
      }),
    );
    const roof = new T.Mesh(new T.BoxGeometry(92.4, 1.2, 52.4), [purM, purM, HF.mat(0xffffff, 0.55, 0.15, { map: rt }), purM, purM, purM]);
    roof.position.y = 16.6;
    roof.castShadow = roof.receiveShadow = true;
    g.add(roof);
    for (let i = 0; i < 7; i++) B([7, 8, 0.4], [-36 + i * 12, 4, 26.2], darkM, g);
    for (let i = 0; i < 3; i++) {
      const t = HF.truck();
      t.g.scale.setScalar(1.6);
      t.g.rotation.y = Math.PI / 2;
      t.g.position.set(-30 + i * 24, 0, 44);
      g.add(t.g);
    }
    place(g, U[4], 1, 64, 80);
  }

  await yieldToMain();
  if (aborted()) fail();

  // 06 Value-add: prep building and pallets of cartons
  {
    const g = new T.Group();
    B([46, 11, 28], [0, 5.5, 0], white, g);
    B([46.4, 1.2, 28.4], [0, 11.6, 0], lavM, g);
    B([46.6, 1.8, 0.4], [0, 8.6, 14.2], yelM, g);
    for (let i = 0; i < 4; i++) B([5, 4, 0.3], [-15 + i * 10, 4, 14.2], glassM, g);
    const m = new T.Matrix4();
    const I = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), cardM, 160);
    let n = 0;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const px = -22 + i * 8;
        const pz = 24 + j * 7;
        for (let k = 0; k < 8; k++) {
          const a = k % 2;
          const b = Math.floor(k / 2) % 2;
          const c = Math.floor(k / 4);
          m.compose(new T.Vector3(px - 1.4 + a * 2.8, 1.6 + c * 2.6 + 0.4, pz - 1.4 + b * 2.8), new T.Quaternion(), new T.Vector3(2.6, 2.4, 2.6));
          I.setMatrixAt(n++, m);
        }
      }
    I.count = n;
    I.castShadow = I.receiveShadow = true;
    g.add(I);
    const palletM = HF.mat(0xa58a63, 0.9, 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) B([6, 0.5, 6], [-22 + i * 8, 0.25, 24 + j * 7], palletM, g);
    place(g, U[5], 1, 48, 58);
  }
  // 08 Doorstep: the customer's house, plus a parcel that lands at the door
  const PARCEL = new T.Group();
  {
    const g = new T.Group();
    B([20, 10, 16], [0, 5, 0], white, g);
    const r1 = prism(10, 7, 16.8, purM);
    r1.position.set(-10, 10, 0);
    g.add(r1);
    const r2 = prism(10, 7, 16.8, purM);
    r2.scale.x = -1;
    r2.position.set(10, 10, 0);
    g.add(r2);
    B([4, 7, 0.3], [0, 3.5, 8.1], deepM, g);
    B([8, 0.6, 4], [0, 0.3, 10], lavM, g);
    for (const x of [-6, 6]) B([4, 3, 0.3], [x, 6, 8.1], glassM, g);
    B([2.4, 2, 2.4], [0, 1.6, 10.6], cardM, PARCEL);
    B([2.5, 0.3, 0.5], [0, 2.1, 10.6], HF.mat(0xffd728, 0.6), PARCEL);
    g.add(PARCEL);
    place(g, U[7], 1, 30, 34);
  }
  // towns (instanced, kept off the road and landmarks)
  const facade = HF.tex(
    HF.cv(128, 256, (g, w, h) => {
      g.fillStyle = "#f2f0f6";
      g.fillRect(0, 0, w, h);
      for (let y = 8; y < h - 6; y += 14)
        for (let x = 6; x < w - 6; x += 14) {
          g.fillStyle = HF.r() < 0.3 ? "#ffe2a8" : "#6f6a86";
          g.fillRect(x, y, 8, 8);
        }
    }),
  );
  const free = (x: number, z: number, pad = 0) =>
    !isWater(x, z) && !nearRoute(x, z, 14 + pad) && !RES.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
  {
    const TOWNS = [
      [-1360, -70, 70, 80, 4, 13],
      [-1230, 10, 40, 60, 3, 10],
      [-1160, 300, 30, 60, 3, 9],
      [-440, 40, 60, 70, 3, 12],
      [-280, -140, 60, 70, 3, 10],
      [-40, 170, 60, 70, 3, 12],
      [230, -60, 230, 125, 6, 30],
      [120, 120, 60, 70, 3, 14],
    ];
    const m = new T.Matrix4();
    const cc = new T.Color();
    const I = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), HF.mat(0xffffff, 0.55, 0.2, { map: facade }), 900);
    let n = 0;
    for (const [cx, cz, k, sp, h0, h1] of TOWNS) {
      let tries = 0;
      for (let i = 0; i < k && n < 900 && tries < k * 4; tries++) {
        const a = rnd() * 6.28;
        const d = Math.abs(gauss()) * sp;
        const x = cx + Math.cos(a) * d;
        const z = cz + Math.sin(a) * d;
        if (!free(x, z, sp > 100 ? 10 : 0)) continue;
        const big = sp > 100;
        const hh = big ? h0 + rnd() * (h1 - h0) * (1 - d / (sp * 1.6)) : h0 + rnd() * (h1 - h0);
        const sx = 5 + rnd() * 8;
        m.compose(new T.Vector3(x, hgt(x, z) + hh / 2, z), new T.Quaternion(), new T.Vector3(sx, Math.max(3, hh), 5 + rnd() * 8));
        I.setMatrixAt(n, m);
        I.setColorAt(n, cc.set(["#ffffff", "#d9d0f0", "#b9b0d6", "#8f91ff"][Math.floor(rnd() * 4)]));
        n++;
        i++;
      }
    }
    I.count = n;
    I.castShadow = I.receiveShadow = true;
    scene.add(I);
  }
  // houses around the doorstep
  {
    const hb = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), white, 60);
    const hr = new T.InstancedMesh(new T.ConeGeometry(0.75, 1, 4, 1).rotateY(Math.PI / 4), purM, 60);
    const m = new T.Matrix4();
    const q = new T.Quaternion();
    const eul = new T.Euler();
    let n = 0;
    let tries = 0;
    while (n < 44 && tries < 600) {
      tries++;
      const a = rnd() * 6.28;
      const d = 30 + rnd() * 110;
      const x = 450 + Math.cos(a) * d;
      const z = 40 + Math.sin(a) * d;
      if (!free(x, z, 2)) continue;
      const w = 9 + rnd() * 4;
      const hh = 6 + rnd() * 2;
      q.setFromEuler(eul.set(0, rnd() * 0.5, 0));
      const y = hgt(x, z);
      m.compose(new T.Vector3(x, y + hh / 2, z), q, new T.Vector3(w, hh, w * 0.8));
      hb.setMatrixAt(n, m);
      m.compose(new T.Vector3(x, y + hh + 3, z), q, new T.Vector3(w * 1.15, 6, w * 0.95));
      hr.setMatrixAt(n, m);
      RES.push([x, z, 7]);
      n++;
    }
    hb.count = hr.count = n;
    for (const I of [hb, hr]) {
      I.castShadow = I.receiveShadow = true;
      scene.add(I);
    }
  }
  // trees
  {
    const I = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), HF.mat(0x8478bd, 0.85, 0), 900);
    const TR = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.6, 1, 6), HF.mat(0x5a4a7d, 0.8, 0), 900);
    const m = new T.Matrix4();
    const q = new T.Quaternion();
    let n = 0;
    let tries = 0;
    while (n < 900 && tries < 8000) {
      tries++;
      const x = MX0 + 40 + rnd() * (MW - 80);
      const z = -700 + rnd() * 1400;
      if (!free(x, z, 4)) continue;
      const s = 3 + rnd() * 2.6;
      const y = hgt(x, z);
      m.compose(new T.Vector3(x, y + 2, z), q, new T.Vector3(1.4, 4, 1.4));
      TR.setMatrixAt(n, m);
      m.compose(new T.Vector3(x, y + 4 + s, z), q, new T.Vector3(s, s * 1.25, s));
      I.setMatrixAt(n++, m);
    }
    TR.count = n;
    TR.castShadow = true;
    scene.add(TR);
    I.count = n;
    I.castShadow = I.receiveShadow = true;
    scene.add(I);
  }

  await yieldToMain();
  if (aborted()) fail();

  // checkpoint pins
  const hexG = new T.CylinderGeometry(7, 7, 4, 6);
  const pins = CKI.map((pi, k) => {
    const [x, z] = PTS[pi];
    const y = Math.max(hgt(x, z), -2.4);
    const g = new T.Group();
    g.position.set(x, y, z);
    scene.add(g);
    const tall = k === 2 ? 40 : 24;
    const stick = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, tall, 8), std(0x26124d, 0.5));
    stick.position.y = tall / 2;
    g.add(stick);
    if (k === 2) {
      const buoy = new T.Mesh(new T.CylinderGeometry(4, 5, 3, 16), HF.paint(0xffd728));
      buoy.position.y = 0.6;
      g.add(buoy);
    }
    const headM = HF.paint(0xb9b0d6, { emissive: 0x000000 });
    const head = new T.Mesh(hexG, headM);
    head.position.y = tall + 2;
    head.rotation.x = Math.PI / 2;
    head.castShadow = true;
    g.add(head);
    const label = LABELS[k] ?? "";
    const lt = ctex(640, 128, (c, w) => {
      c.font = `600 38px ${font}`;
      const tw = c.measureText(label).width;
      const bw = Math.min(w - 8, tw + 150);
      c.fillStyle = "rgba(38,18,77,.92)";
      c.beginPath();
      c.roundRect((w - bw) / 2, 24, bw, 80, 40);
      c.fill();
      c.textBaseline = "middle";
      c.fillStyle = "#ffd728";
      c.font = `600 30px ${font}`;
      c.fillText("0" + (k + 1), (w - bw) / 2 + 34, 64);
      c.fillStyle = "#f6f4ff";
      c.font = `600 38px ${font}`;
      c.fillText(label, (w - bw) / 2 + 96, 66);
    });
    const sp = new T.Sprite(new T.SpriteMaterial({ map: lt, transparent: true, depthTest: false }));
    sp.scale.set(80, 16, 1);
    sp.position.set(0, tall + 20, 0);
    sp.renderOrder = 10;
    g.add(sp);
    const ringM = new T.MeshBasicMaterial({ color: 0xffd728, transparent: true, opacity: 0, side: T.DoubleSide });
    const ring = new T.Mesh(new T.RingGeometry(8, 10, 6), ringM);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 1.2;
    g.add(ring);
    return { headM, head, ring, ringM, sp };
  });

  // vehicles: truck to the origin port, ship across, truck from the destination port
  const mkTruck = () => {
    const g = new T.Group();
    scene.add(g);
    const t = HF.truck();
    t.g.scale.setScalar(2.4);
    g.add(t.g);
    mkGlow(0xfff4dc, 7, [18.2, 3.4, 2.1], g);
    mkGlow(0xfff4dc, 7, [18.2, 3.4, -2.1], g);
    return { g, w: t.wheels };
  };
  const TA = mkTruck();
  const TB = mkTruck();
  const SH = HF.ship();
  SH.g.scale.setScalar(0.45);
  scene.add(SH.g);
  const SD = 64 / CL;
  // cargo plane for the air leg
  const PLANE = new T.Group();
  {
    const pw = HF.paint(0xf4f3f8);
    const pp = HF.paint(0x6a2bb0);
    PLANE.add(new T.Mesh(new T.CapsuleGeometry(2.2, 24, 6, 14).rotateZ(Math.PI / 2), pw));
    const w = new T.Mesh(new T.BoxGeometry(6, 0.5, 40), pw);
    w.position.set(1, -0.6, 0);
    PLANE.add(w);
    const tl = new T.Mesh(new T.BoxGeometry(3.4, 0.4, 13), pw);
    tl.position.set(-12, 0.6, 0);
    PLANE.add(tl);
    const fin = new T.Mesh(new T.BoxGeometry(4.4, 7, 0.5), pp);
    fin.position.set(-12.4, 4, 0);
    PLANE.add(fin);
    for (const z of [-8, 8]) {
      const e = new T.Mesh(new T.CylinderGeometry(1, 1, 4, 10).rotateZ(Math.PI / 2), pp);
      e.position.set(2.4, -2, z);
      PLANE.add(e);
    }
    PLANE.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = true;
    });
    PLANE.scale.setScalar(1.3);
    scene.add(PLANE);
  }
  // keep the pin labels out of the water reflection
  {
    const ob = sea.onBeforeRender;
    sea.onBeforeRender = function (this: THREE.Object3D, ...a: Parameters<THREE.Object3D["onBeforeRender"]>) {
      for (const p of pins) p.sp.visible = false;
      ob.apply(this, a);
      for (const p of pins) p.sp.visible = true;
    };
  }

  const post = HF.post(renderer, scene, camera, {
    bloom: 0.3,
    bloomT: 1.4,
    smaa: true,
    grade: { uExp: 0.74, uVig: 0.45, uLift: [0, 0, 0.012], uGrain: 0.025, uSat: 1.2, uGain: [1.02, 0.99, 0.97] },
  });
  disposers.push(() => post.dispose());

  /* ------------------------------------------------------------- render */
  const V3 = new T.Vector3();
  let narrow = false;
  let lastAct = -2;
  const putOn = (obj: THREE.Object3D, u: number, lift = 0.2) => {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(Math.min(u, 0.999));
    obj.position.copy(p);
    obj.position.y += lift;
    obj.rotation.y = Math.atan2(-t.z, t.x);
    return p;
  };
  const shadowCam = sun.shadow.camera;
  const seaUniforms = (sea.material as THREE.ShaderMaterial).uniforms;
  const routeIndexCount = routeG.index!.count;

  function render(p: number, time: number) {
    let u = U[0];
    for (let i = 1; i < STEP_COUNT; i++) {
      const [a, b] = S8[i];
      const w = b - a;
      if (p >= a) u = lerp(U[i - 1], U[i], ss(seg(p, a + LEG_START * w, a + LEG_END * w)));
    }
    putOn(TA.g, Math.min(u, UO));
    putOn(TB.g, Math.max(u, UD));
    for (const w of TA.w) w.rotation.z = -Math.min(u, UO) * CL * 0.4;
    for (const w of TB.w) w.rotation.z = -Math.max(u, UD) * CL * 0.4;
    const su = clamp(u, UO + SD, UD - SD);
    putOn(SH.g, su, 0);
    SH.g.position.y = -2.4 + Math.sin(time * 1.3) * 0.25;
    SH.g.rotation.z = Math.sin(time * 0.9) * 0.008;
    const pos = curve.getPointAt(u);
    // plane: crosses during the freight step
    {
      const [a, b] = S8[2];
      const t = seg(p, a, b + 0.03);
      PLANE.visible = t > 0 && t < 1;
      if (PLANE.visible) {
        const x = lerp(-1180, -420, t);
        const z = lerp(150, 190, t) + Math.sin(t * 3.1) * 25;
        PLANE.position.set(x, 60 + Math.sin(t * Math.PI) * 70, z);
        PLANE.rotation.set(Math.sin(t * 3.1) * 0.12, -Math.cos(t * 3.1) * 0.06, Math.cos(t * Math.PI) * 0.12);
      }
    }
    // customs barrier lifts as the truck reaches the gate
    {
      const d = Math.abs(Math.max(u, UD) - U[3]) * CL;
      BAR.rotation.x = -lerp(0, 1.35, ss(1 - (d - 20) / 50));
    }
    PARCEL.visible = u > U[7] - 0.004;
    PARCEL.scale.setScalar(ss(seg(u, U[7] - 0.004, U[7])));
    PUFF.forEach((s, i) => {
      const k = (time * 0.12 + i / PUFF.length) % 1;
      s.position.set(CHIM.x + k * 30, CHIM.y + k * 55, CHIM.z - k * 8);
      const sc = 8 + k * 26;
      s.scale.set(sc, sc, 1);
      s.material.opacity = 0.7 * (1 - k) * ss(k * 6);
    });
    routeG.setDrawRange(0, Math.floor((routeIndexCount * u) / 6) * 6);
    pins.forEach((pin, k) => {
      const reached = u >= U[k] - 0.002;
      pin.headM.color.set(reached ? 0xffd728 : 0xb9b0d6);
      pin.headM.emissive.set(reached ? 0x6a5000 : 0x000000);
      pin.head.rotation.z = time * 0.8 * (reached ? 1 : 0.2);
      const near = Math.abs(u - U[k]) < 0.012;
      pin.ringM.opacity = near ? (0.5 + 0.5 * Math.sin(time * 4)) * 0.8 : 0;
      pin.ring.scale.setScalar(1 + ((time * 0.8) % 1) * 0.6);
    });
    const z = ss(seg(p, 0.05, 0.2));
    const R = narrow ? lerp(3400, 640, z) : lerp(2500, 400, z);
    const ang = lerp(-0.08, -0.45, z) + p * 0.45;
    const tgt = V3.set(lerp(MCX, pos.x, z), 0, lerp(0, pos.z, z));
    camera.position.set(tgt.x + Math.sin(ang) * R * 0.55, R * 0.62, tgt.z + Math.cos(ang) * R * 0.6);
    camera.lookAt(tgt);
    camera.fov = narrow ? 40 : 32;
    camera.near = lerp(40, 6, z);
    {
      const sz = lerp(1150, 460, z);
      shadowCam.left = -sz;
      shadowCam.right = sz;
      shadowCam.top = sz * 0.6;
      shadowCam.bottom = -sz * 0.6;
      shadowCam.near = 10;
      shadowCam.far = 2400;
      shadowCam.updateProjectionMatrix();
      sun.target.position.copy(tgt);
      sun.position.set(tgt.x - 300, 500, tgt.z + 300);
    }
    seaUniforms.time.value = time * 0.4;
    {
      const W = renderer.domElement.width;
      const H = renderer.domElement.height;
      camera.setViewOffset(W, H, 0, H * (narrow ? 0.1 : 0.07) * z, W, H);
    }
    camera.updateProjectionMatrix();
    if (o.title) o.title.style.opacity = String(1 - ss(seg(p, 0.1, 0.16)));
    if (o.chain) o.chain.style.opacity = String(ss(seg(p, 0.09, 0.14)));
    let act = -1;
    for (let i = 0; i < STEP_COUNT; i++) if (p >= S8[i][0] - 0.004) act = i;
    if (act !== lastAct) {
      lastAct = act;
      o.onStep(act);
    }
  }

  /* --------------------------------------------------------------- loop */
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    narrow = w / h < 0.9;
    post.setSize(w, h, renderer.getPixelRatio());
  };
  // Scroll-driven progress: p = how far the section has scrolled through its
  // pinned range, smoothed (prototype: cur += (target − cur) × .12 per frame).
  let target = 0;
  let cur = 0;
  let frozen: number | null = null;
  let visible = false;
  let raf = 0;
  let last = performance.now();
  const t0 = last;
  const read = () => {
    const r = way.getBoundingClientRect();
    const stageH = canvas.clientHeight || innerHeight;
    target = clamp(-r.top / Math.max(1, r.height - stageH));
  };
  const frame = (p: number, time: number) => {
    render(p, time);
    post.render(time);
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!visible) return;
    read();
    // frame-rate independent version of the prototype's 0.12-per-frame easing
    cur += (target - cur) * (1 - Math.pow(1 - 0.12, dt * 60));
    if (Math.abs(target - cur) < 1e-5) cur = target;
    frame(frozen ?? cur, (now - t0) / 1000);
  };
  const tick = (now: number) => {
    last = now;
    loop(now);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  disposers.push(() => ro.disconnect());
  const io = new IntersectionObserver((e) => {
    visible = e[e.length - 1].isIntersecting;
  });
  io.observe(way);
  disposers.push(() => io.disconnect());

  resize();
  read();
  cur = target;
  // Compile every program up front (parallel where supported) so the first
  // visible frame doesn't hitch.
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    /* fall through: programs compile lazily on first render */
  }
  if (aborted()) fail();
  frame(cur, 0);
  canvas.style.opacity = "1";
  raf = requestAnimationFrame(tick);
  disposers.push(() => cancelAnimationFrame(raf));

  if (process.env.NODE_ENV !== "production") {
    // Dev-only test hook (mirrors the prototype's window.__hx.render(p)).
    const w = window as unknown as { __hx?: unknown };
    w.__hx = {
      render: (p: number) => {
        frozen = clamp(p);
        frame(frozen, (performance.now() - t0) / 1000);
      },
      release: () => {
        frozen = null;
      },
    };
    disposers.push(() => {
      delete w.__hx;
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (let i = disposers.length - 1; i >= 0; i--) {
      try {
        disposers[i]();
      } catch {
        /* keep tearing down */
      }
    }
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      if (m.material) for (const mm of Array.isArray(m.material) ? m.material : [m.material]) mats.add(mm);
      if ((obj as THREE.InstancedMesh).isInstancedMesh) (obj as THREE.InstancedMesh).dispose();
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    HF.textures.forEach((t) => t.dispose());
    scene.environment?.dispose();
    scene.clear();
    if (o.title) o.title.style.opacity = "";
    if (o.chain) o.chain.style.opacity = "";
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return { dispose };
}
