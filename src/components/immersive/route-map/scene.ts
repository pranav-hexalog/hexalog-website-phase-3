/**
 * Scroll-driven 3D route map, "golden hour" version: port of
 * `hexalog-immersive-final/prototypes/01-route-map-golden-hour.html`
 * (three r147 UMD) to three r187 modules.
 *
 * One shipment goes Shenzhen factory → consolidation → sea freight → customs at
 * Nhava Sheva → Bhiwandi DC → value-add → branded van → Mumbai doorstep, then
 * the camera pulls out and the closing summary fades in.
 *
 * Loaded only via dynamic `import()` from RouteMapChain.tsx. The scene owns its
 * own <canvas> (appended to `host`) so a fresh WebGL context is used every time
 * it is (re)created, and everything is released in `dispose()`.
 */
import * as THREE from "three";
import { Water } from "three/addons/objects/Water.js";
import { createHifi, drawLogo, type Draw } from "./hifi";
import { END_END, END_START, LEG_END, LEG_START, S8, STEP_COUNT } from "./timeline";

/** DOM overlays the scene drives every frame (opacity, progress, summary). */
export type RouteMapOverlays = {
  title: HTMLElement | null;
  chain: HTMLElement | null;
  track: HTMLElement | null;
  /** Fill of the tracking card's progress bar (width %). */
  trackFill: HTMLElement | null;
  proof: HTMLElement | null;
  /** Closing summary; gets opacity and the `--e` (0–1) custom property. */
  summary: HTMLElement | null;
};

export type RouteMapSceneOptions = {
  /** Element the canvas is appended to (absolutely filled). */
  host: HTMLElement;
  /** The tall section; p = how far it has scrolled through its pinned range. */
  way: HTMLElement;
  overlays: RouteMapOverlays;
  /** Eight stage labels painted on the map pins. */
  labels: string[];
  /** Eight place names painted under the labels. */
  places: string[];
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

/** Golden-hour palette (prototype `P`). */
const P = {
  elev: 9,
  az: 250,
  turb: 7,
  bg: "#f0d6bd",
  fog: 15256496,
  sun: 16760704,
  sunI: 2.5,
  sunOff: [-700, 280, 160] as const,
  hemiS: 16768184,
  hemiG: 5065310,
  hemiI: 0.42,
  water: 3823216,
  grade: { uExp: 0.8, uVig: 0.48, uLift: [0.01, 0, 0] as [number, number, number], uGrain: 0.022, uSat: 1.12, uGain: [1.07, 0.99, 0.9] as [number, number, number] },
};

type V3t = [number, number, number];

export async function createRouteMapScene(o: RouteMapSceneOptions): Promise<RouteMapScene> {
  const T = THREE;
  const { host, way, signal, overlays: els } = o;
  const mobile = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const font = resolveFont(host);
  // Make sure Geist is ready before it is painted into canvas textures.
  await Promise.all([
    document.fonts.load(`600 40px ${font}`),
    document.fonts.load(`700 150px ${font}`),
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

  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.5));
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
  const checkpoint = async () => {
    await yieldToMain();
    if (aborted()) fail();
  };

  // kit-level helpers (seeded separately from HF.r, as in the prototype)
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => {
    let u = 0;
    for (let i = 0; i < 4; i++) u += rnd();
    return u / 2 - 1;
  };
  const track = <X extends THREE.Texture>(t: X) => {
    HF.textures.add(t);
    return t;
  };
  const ctex = (w: number, h: number, draw: Draw, srgb = true) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return track(t);
  };
  const std = (c: THREE.ColorRepresentation, r = 0.6, m = 0.1, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
  const B = (sz: V3t, p: V3t, m: THREE.Material, parent: THREE.Object3D) => {
    const me = new T.Mesh(new T.BoxGeometry(...sz), m);
    me.position.set(...p);
    me.castShadow = me.receiveShadow = true;
    parent.add(me);
    return me;
  };

  /* ------------------------------------------------------ environment */
  scene.environment = HF.skyEnv(renderer, { elev: P.elev, az: P.az, turb: P.turb });
  // r187's PMREM keeps the sun lobe brighter on glossy paint than r147 did.
  scene.environmentIntensity = 0.8;
  scene.background = new T.Color(P.bg);
  scene.fog = new T.Fog(P.fog, 5200, 12000);
  // r147 "legacy" lights multiplied intensities by π internally; r155+ is
  // physically based, so scale by π to keep the prototype's exposure.
  scene.add(new T.HemisphereLight(P.hemiS, P.hemiG, P.hemiI * Math.PI));
  const sun = new T.DirectionalLight(P.sun, P.sunI * Math.PI);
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
  const MX0 = -1800;
  const MX1 = 950;
  const MW = MX1 - MX0;
  const MCX = -425;
  const MD = 1500;
  const qz = (z: number) => ss(1 - Math.abs(z - 190) / 90);
  const oc = (z: number) => lerp(-1050 + (fb(z / 170, 9) - 0.5) * 110, -1046, qz(z));
  const dc = (z: number) => lerp(-545 + (fb(z / 160, 3) - 0.5) * 120, -548, qz(z));
  const isWater = (x: number, z: number) => x > oc(z) && x < dc(z);
  const PTS: [number, number][] = [
    [-1320, 30], [-1265, 85], [-1200, 135], [-1130, 172], [-1066, 192], [-1000, 212], [-900, 236], [-800, 242],
    [-700, 226], [-612, 200], [-530, 178], [-470, 140], [-400, 90], [-330, 30], [-250, -40], [-170, 10],
    [-80, 60], [-10, 80], [80, 40], [150, -30], [230, -60], [310, -20], [380, 30], [450, 40],
  ];
  const CKI = [0, 2, 7, 11, 14, 17, 20, 23];
  const PORT_O = 4;
  const PORT_D = 10;
  // keep the ground flat along the route and around every stop, so buildings sit on level pads
  const LANDSEG: [[number, number], [number, number]][] = [];
  for (let i = 0; i < PTS.length - 1; i++) {
    if (i >= PORT_O && i < PORT_D) continue;
    LANDSEG.push([PTS[i], PTS[i + 1]]);
  }
  const dSeg = (x: number, z: number, [a, b]: [[number, number], [number, number]]) => {
    const vx = b[0] - a[0];
    const vz = b[1] - a[1];
    const t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz), 0, 1);
    return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t);
  };
  const flatK = (x: number, z: number) => {
    let m = 1;
    for (const s of LANDSEG) m = Math.min(m, ss((dSeg(x, z, s) - 26) / 60));
    for (const i of CKI) {
      const [cx, cz] = PTS[i];
      m = Math.min(m, ss((Math.hypot(x - cx, z - cz) - 95) / 70));
    }
    return m;
  };
  const hgt = (x: number, z: number) =>
    isWater(x, z) ? -14 : 1.2 + Math.pow(fb(x / 220 + 7, z / 220 + 2), 2.2) * (38 * ss((x + 520) / 200) + 24 * ss((-1110 - x) / 200)) * flatK(x, z);
  /** [cx, cz, count, spread, minH, maxH] */
  const TOWNS: [number, number, number, number, number, number][] = [
    [-1380, -90, 70, 80, 4, 14], [-1250, -10, 40, 60, 3, 10], [-1180, 320, 30, 60, 3, 9], [-430, 30, 60, 70, 3, 12],
    [-280, -150, 60, 70, 3, 10], [-40, 180, 60, 70, 3, 12], [230, -70, 230, 130, 6, 30], [110, 130, 60, 70, 3, 14],
  ];
  const urbanK = (x: number, z: number) => {
    let m = 0;
    for (const [cx, cz, , sp] of TOWNS) m = Math.max(m, ss(1 - Math.hypot(x - cx, z - cz) / (sp * 1.25)));
    return m;
  };
  const LABELS = o.labels;
  const PLACES = o.places;
  const curve = new T.CatmullRomCurve3(PTS.map(([x, z]) => new T.Vector3(x, Math.max(hgt(x, z), -1.6) + 0.6, z)));
  const CL = curve.getLength();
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
  await checkpoint();

  // natural ground: patchwork fields, darker hills, sandy coast, grey towns
  const FIELDS = [[112, 138, 78], [128, 150, 88], [146, 154, 96], [104, 130, 72], [160, 154, 104], [120, 142, 84]];
  const mapTex = await (async () => {
    const w = mobile ? 1000 : 1400;
    const h = mobile ? 543 : 760;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    const im = g.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      // the per-pixel ground is the heaviest part of the build: yield every few rows
      if (j % 60 === 59) await checkpoint();
      for (let i = 0; i < w; i++) {
        const x = MX0 + (i / w) * MW;
        const z = (j / h - 0.5) * MD;
        const k = (j * w + i) * 4;
        let col: number[];
        if (isWater(x, z)) {
          const dd = Math.min(x - oc(z), dc(z) - x);
          col = dd < 10 ? [92, 150, 160] : [48, 98, 124];
        } else {
          const e = hgt(x, z);
          const t = Math.min(1, e / 36);
          const row = Math.floor(z / 30);
          const cx = Math.floor((x + row * 13) / 44);
          const hh = hsh(cx, row);
          const f = FIELDS[Math.floor(hh * FIELDS.length)];
          const edge = (((x + row * 13) % 44) + 44) % 44 < 1.6 || ((z % 30) + 30) % 30 < 1.4;
          const hill = [92, 118, 70];
          col = f.map((v, q) => lerp(v, hill[q], t * 0.8) + (fb(x / 9, z / 9) - 0.5) * 14);
          if (edge) col = col.map((v) => v - 18);
          const coast = Math.min(Math.abs(x - oc(z)), Math.abs(x - dc(z)));
          const sand = [210, 198, 160];
          if (coast < 14) col = col.map((v, q) => lerp(sand[q], v, coast / 14));
          const ur = urbanK(x, z);
          const town = [176, 172, 164];
          if (ur > 0) col = col.map((v, q) => lerp(v, town[q] + (hh - 0.5) * 10, ur * 0.9));
        }
        im.data[k] = col[0];
        im.data[k + 1] = col[1];
        im.data[k + 2] = col[2];
        im.data[k + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    const X = (x: number) => ((x - MX0) / MW) * w;
    const Z = (z: number) => (z / MD + 0.5) * h;
    g.lineCap = "round";
    for (let r = 0; r < 46; r++) {
      const west = r < 16;
      let x = west ? -1760 + rnd() * 680 : -500 + rnd() * 1400;
      let z = -700 + rnd() * 1400;
      g.strokeStyle = "rgba(98,98,102,.55)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(X(x), Z(z));
      const ang = rnd() * 6.28;
      for (let k = 0; k < 7; k++) {
        const nx = x + Math.cos(ang + (rnd() - 0.5) * 0.6) * 70;
        const nz = z + Math.sin(ang + (rnd() - 0.5) * 0.6) * 70;
        if (isWater(nx, nz)) break;
        x = nx;
        z = nz;
        g.lineTo(X(x), Z(z));
      }
      g.stroke();
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return track(t);
  })();
  {
    const mg = new T.PlaneGeometry(MW, MD, 360, 200);
    mg.rotateX(-Math.PI / 2);
    mg.translate((MX0 + MX1) / 2, 0, 0);
    const pa = mg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, Math.max(-14, hgt(pa.getX(i), pa.getZ(i))));
    mg.computeVertexNormals();
    const map = new T.Mesh(
      mg,
      std(0xffffff, 0.95, 0, { map: mapTex, normalMap: HF.clone(HF.noiseN, 90, 50), normalScale: new T.Vector2(0.35, 0.35) }),
    );
    map.receiveShadow = true;
    scene.add(map);
  }
  await checkpoint();

  const waterRes = mobile ? 256 : 512;
  const sea = new Water(new T.PlaneGeometry(7000, 5000), {
    textureWidth: waterRes,
    textureHeight: waterRes,
    waterNormals: HF.waterN,
    sunDirection: new T.Vector3(...P.sunOff).normalize(),
    sunColor: P.sun,
    waterColor: P.water,
    distortionScale: 2.2,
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

  // country labels for the overview
  const groundLabel = (txt: string, x: number, z: number) => {
    const t = ctex(1024, 256, (c, w, h) => {
      c.font = `700 150px ${font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "rgba(255,255,255,.92)";
      c.letterSpacing = "24px";
      c.fillText(txt, w / 2, h / 2);
    });
    const m = new T.Mesh(new T.PlaneGeometry(420, 105), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 70, z);
    m.renderOrder = 5;
    scene.add(m);
    return m;
  };
  const LBL = [groundLabel("CHINA", -1450, -330), groundLabel("INDIA", 120, -360)];

  // roads: asphalt with a centre line, only on land
  const sub = (a: number, b: number) =>
    new T.CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => curve.getPointAt(lerp(a, b, i / 79))));
  const roadT = HF.tex(
    HF.cv(64, 256, (g, w, h) => {
      g.fillStyle = "#5a5c61";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.75)";
      for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 1, y, 2, 32);
    }),
  );
  for (const [a, b] of [
    [0, UO],
    [UD, 1],
  ]) {
    const len = (b - a) * CL;
    const tt = HF.clone(roadT, len / 14, 1);
    tt.rotation = Math.PI / 2;
    const r = new T.Mesh(new T.TubeGeometry(sub(a, b), 400, 3.6, 8, false), std(0xffffff, 0.85, 0, { map: tt }));
    r.scale.y = 0.35;
    r.position.y = 0.6;
    r.receiveShadow = true;
    scene.add(r);
  }
  const routeG = new T.TubeGeometry(curve, 800, 2.2, 8, false);
  const route = new T.Mesh(routeG, new T.MeshBasicMaterial({ color: 0xffd728, transparent: true, opacity: 0.92 }));
  route.position.y = 1.6;
  scene.add(route);

  /* ------------------------------------------------------- building kit */
  const frameAt = (u: number, side: number, off: number) => {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(Math.min(u, 0.999));
    const n = new T.Vector3(-t.z, 0, t.x).normalize();
    const q = p.clone().addScaledVector(n, side * off);
    q.y = Math.max(1.2, hgt(q.x, q.z));
    return { pos: q, rot: Math.atan2(-t.z, t.x) };
  };
  /** Reserved circles [x, z, r] that towns and trees keep clear of. */
  const RES: [number, number, number][] = [];
  const place = (g: THREE.Group, u: number, side: number, off: number, r: number) => {
    const f = frameAt(u, side, off);
    g.position.copy(f.pos);
    g.rotation.y = f.rot;
    scene.add(g);
    RES.push([f.pos.x, f.pos.z, r]);
    return g;
  };
  const glassM = HF.glass();
  const darkM = HF.mat(0x2b2c31, 0.7, 0.2);
  const steelM = HF.mat(0xb9bcc2, 0.45, 0.6);
  const purM = HF.paint(0x5b2aa0, { metalness: 0.2, roughness: 0.45 });
  const yelM = HF.mat(0xffd728, 0.45, 0.2);
  const winT = HF.tex(
    HF.cv(128, 64, (g, w) => {
      g.fillStyle = "#e9e9ec";
      g.fillRect(0, 0, w, 64);
      g.fillStyle = "#33475c";
      for (let x = 4; x < w; x += 32) g.fillRect(x, 10, 26, 44);
      g.fillStyle = "rgba(255,255,255,.25)";
      for (let x = 4; x < w; x += 32) g.fillRect(x, 10, 26, 8);
    }),
  );
  const curtT = HF.tex(
    HF.cv(128, 128, (g, w, h) => {
      g.fillStyle = "#5f7590";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        g.fillStyle = "rgba(20,30,45,.55)";
        g.fillRect(0, y, w, 3);
      }
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = "rgba(220,230,240,.25)";
        g.fillRect(x, 0, 2, h);
      }
      for (let i = 0; i < 30; i++) {
        g.fillStyle = HF.r() < 0.5 ? "rgba(190,215,235,.35)" : "rgba(40,55,75,.3)";
        g.fillRect(((HF.r() * 8) | 0) * 16 + 2, ((HF.r() * 8) | 0) * 16 + 3, 14, 13);
      }
    }),
  );
  const officeT = HF.tex(
    HF.cv(128, 128, (g, w, h) => {
      g.fillStyle = "#ecebe7";
      g.fillRect(0, 0, w, h);
      for (let y = 8; y < h; y += 16)
        for (let x = 6; x < w; x += 16) {
          g.fillStyle = HF.r() < 0.18 ? "#f4e3b8" : "#4a5b6e";
          g.fillRect(x, y, 10, 9);
        }
    }),
  );
  const wallMat = (c: number, w: number) =>
    HF.mat(c, 0.62, 0.15, { normalMap: HF.clone(HF.corrN, Math.max(1, w / 5), 1), normalScale: new T.Vector2(0.7, 0.7) });
  const concM = (w: number, d: number) => HF.mat(0xffffff, 0.9, 0, { map: HF.clone(HF.concrete, w / 40, d / 40) });
  const parkT = HF.tex(
    HF.cv(256, 128, (g, w, h) => {
      g.fillStyle = "#6b6d72";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.8)";
      for (let x = 8; x < w; x += 24) {
        g.fillRect(x, 6, 2, 44);
        g.fillRect(x, h - 50, 2, 44);
      }
    }),
  );
  const pad = (g: THREE.Object3D, w: number, d: number, x = 0, z = 0, park = false) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), park ? HF.mat(0xffffff, 0.85, 0, { map: HF.clone(parkT, w / 48, 1) }) : concM(w, d));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.32, z);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  type BldOpts = {
    w: number;
    h: number;
    d: number;
    x?: number;
    z?: number;
    wall?: number;
    roof?: number;
    fascia?: THREE.Material | number | null;
    win?: number;
    docks?: number;
    units?: number;
    sky?: boolean;
  };
  // a proper building: walls, parapet roof, rooftop plant, skylights, optional fascia band, ribbon windows and loading docks
  const bld = (g: THREE.Object3D, opts: BldOpts) => {
    const { w, h, d, x = 0, z = 0, wall = 0xe4e4e2, roof = 0xc9cbcf, fascia = null, win = 0, docks = 0, units = 3, sky = true } = opts;
    const b = new T.Group();
    b.position.set(x, 0, z);
    g.add(b);
    B([w, h, d], [0, h / 2, 0], wallMat(wall, w), b);
    B([w + 0.8, 1.1, d + 0.8], [0, h + 0.55, 0], HF.mat(roof, 0.85, 0.05), b);
    B([w - 1.2, 0.2, d - 1.2], [0, h + 1.2, 0], HF.mat(roof, 0.8, 0.05), b);
    if (sky) for (let zz = -d / 2 + 5; zz < d / 2 - 4; zz += 9) B([w * 0.7, 0.5, 1.6], [0, h + 1.4, zz], HF.mat(0xbfd3e2, 0.2, 0.2), b);
    for (let i = 0; i < units; i++) B([3, 1.8, 2.6], [(HF.r() - 0.5) * (w - 8), h + 2.1, (HF.r() - 0.5) * (d - 8)], steelM, b);
    if (fascia !== null) B([w + 1, 1.8, d + 1], [0, h - 1.4, 0], typeof fascia === "number" ? HF.mat(fascia, 0.5, 0.2) : fascia, b);
    if (win) {
      const tw = HF.clone(winT, w / 9, 1);
      for (const s of [1, -1]) {
        const pl = new T.Mesh(new T.PlaneGeometry(w - 4, win), HF.mat(0xffffff, 0.3, 0.1, { map: tw }));
        pl.position.set(0, h * 0.62, s * (d / 2 + 0.06));
        if (s < 0) pl.rotation.y = Math.PI;
        b.add(pl);
      }
    }
    if (docks) {
      const sp = Math.min(9, (w - 6) / docks);
      for (let i = 0; i < docks; i++) {
        const dx = -((docks - 1) * sp) / 2 + i * sp;
        B([5, 5.6, 0.3], [dx, 2.8, d / 2 + 0.16], darkM, b);
        B([6, 0.35, 2.6], [dx, 6.3, d / 2 + 1.3], HF.mat(0xd8d9dc, 0.6, 0.2), b);
        B([5.6, 1.2, 1.6], [dx, 0.6, d / 2 + 0.8], HF.mat(0x9a9ca1, 0.9, 0), b);
      }
    }
    return b;
  };
  const office = (g: THREE.Object3D, opts: { w: number; h: number; d: number; x?: number; z?: number }) => {
    const { w, h, d, x = 0, z = 0 } = opts;
    const b = new T.Group();
    b.position.set(x, 0, z);
    g.add(b);
    B([w, h, d], [0, h / 2, 0], HF.mat(0xffffff, 0.45, 0.15, { map: HF.clone(officeT, w / 10, h / 10) }), b);
    B([w + 0.6, 0.8, d + 0.6], [0, h + 0.4, 0], HF.mat(0xbfc2c7, 0.8, 0.1), b);
    B([w * 0.4, 2, d * 0.3], [w * 0.15, h + 1.5, 0], steelM, b);
    return b;
  };
  const YARD_COLORS = ["#2f5f96", "#b03a2e", "#2f7d4f", "#d98c2b", "#6b6f76", "#8a36c4", "#1f4f7a"];
  const yard = (g: THREE.Object3D, x0: number, z0: number, nx: number, nz: number, lv: number) => {
    const s: V3t[] = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const t = 1 + Math.floor(HF.r() * lv);
        for (let k = 0; k < t; k++) s.push([x0 + i * 12.6, 1.6 + k * 2.6, z0 + j * 2.7]);
      }
    const st = HF.stack(s, YARD_COLORS);
    g.add(st);
    return st;
  };
  const prism = (w: number, h: number, d: number, m: THREE.Material) => {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(w, 0);
    s.lineTo(0, h);
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    const me = new T.Mesh(geo, m);
    me.castShadow = me.receiveShadow = true;
    return me;
  };
  const logoT = HF.tex(
    HF.cv(512, 512, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      drawLogo(c, w * 0.5, h * 0.5, 0.5, 0.5);
    }),
  );
  const wallSign = (g: THREE.Object3D, w: number, x: number, y: number, z: number, ry = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({ map: HF.decal("HEXALOG"), transparent: true }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    g.add(m);
    return m;
  };

  // 01 Factory (Shenzhen): two production halls with sawtooth glazing, blue roofs, tanks, chimney, office and car park
  const CHIM = new T.Vector3();
  {
    const g = new T.Group();
    pad(g, 130, 96, 0, 4);
    pad(g, 40, 22, 52, 40, true);
    const hall = (x: number, z: number, len: number) => {
      bld(g, { w: len, h: 12, d: 30, x, z, wall: 0xeeeeec, roof: 0x3f6f9e, units: 0, sky: false, win: 3 });
      for (let i = 0; i < len / 12; i++) {
        const t = prism(12, 6, 30.4, HF.mat(0x3f6f9e, 0.6, 0.2));
        t.position.set(x - len / 2 + i * 12, 13.1, z);
        g.add(t);
        const gl = new T.Mesh(new T.PlaneGeometry(30, 6), glassM);
        gl.position.set(x - len / 2 + i * 12 + 0.06, 16.1, z);
        gl.rotation.y = -Math.PI / 2;
        g.add(gl);
      }
    };
    hall(-14, -16, 72);
    hall(-20, 22, 60);
    office(g, { w: 22, h: 14, d: 14, x: 42, z: -18 });
    for (let i = 0; i < 3; i++) {
      const tk = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 12, 20), steelM);
      tk.position.set(40 + i * 8, 6, 6);
      tk.castShadow = true;
      g.add(tk);
    }
    const ch = new T.Mesh(new T.CylinderGeometry(2, 2.6, 40, 16), HF.mat(0xd9d9d9, 0.6, 0.2));
    ch.position.set(-50, 20, 0);
    ch.castShadow = true;
    g.add(ch);
    const bandM = HF.mat(0xc0392b, 0.6);
    for (const y of [30, 36]) {
      const band = new T.Mesh(new T.CylinderGeometry(2.25, 2.25, 2.4, 16), bandM);
      band.position.set(-50, y, 0);
      band.castShadow = band.receiveShadow = true;
      g.add(band);
    }
    const c1 = HF.container(0x2f5f96);
    c1.position.set(12, 1.6, 44);
    c1.rotation.y = 0.05;
    g.add(c1);
    place(g, U[0], 1, 64, 80);
    g.updateMatrixWorld(true);
    ch.getWorldPosition(CHIM);
    CHIM.y += 20;
  }
  const puffT = ctex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,.9)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  const PUFF = Array.from({ length: 9 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puffT, color: 0xeeeeee, transparent: true, depthWrite: false }));
    scene.add(s);
    return s;
  });

  // 02 Consolidation hub: cross-dock warehouse with docks on both faces and a container yard
  {
    const g = new T.Group();
    pad(g, 120, 90, 0, 4);
    bld(g, { w: 70, h: 11, d: 30, wall: 0xdfe2e6, roof: 0xb7bcc3, docks: 7, units: 4 });
    // (the prototype builds an invisible second block here; it draws no RNG, so it is skipped)
    for (let i = 0; i < 7; i++) {
      const dx = -27 + i * 9;
      B([5, 5.6, 0.3], [dx, 2.8, -15.16], darkM, g);
    }
    yard(g, -30, 30, 5, 4, 3);
    for (let i = 0; i < 2; i++) {
      const t = HF.truck();
      t.g.scale.setScalar(1.4);
      t.g.rotation.y = -Math.PI / 2;
      t.g.position.set(-18 + i * 18, 0, 36);
      g.add(t.g);
    }
    place(g, U[1], 1, 58, 72);
  }
  await checkpoint();

  // origin port: paved quay, cranes, stacks
  const quay = (x0: number, x1: number, z0: number, z1: number) => {
    const w = Math.abs(x1 - x0);
    const d = z1 - z0;
    const m = new T.Mesh(new T.BoxGeometry(w, 3, d), concM(w, d));
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    m.receiveShadow = true;
    scene.add(m);
  };
  quay(-1130, -1044, 110, 280);
  for (let i = 0; i < 2; i++) {
    const c = HF.crane();
    c.scale.setScalar(0.55);
    c.rotation.y = -Math.PI / 2;
    c.position.set(-1052, 1.5, 150 + i * 84);
    scene.add(c);
  }
  {
    const g = new T.Group();
    yard(g, 0, 0, 4, 10, 3);
    g.position.set(-1124, 0, 212);
    scene.add(g);
    RES.push([-1100, 225, 50]);
  }
  // destination port
  quay(-550, -470, 96, 262);
  for (let i = 0; i < 3; i++) {
    const c = HF.crane();
    c.scale.setScalar(0.55);
    c.rotation.y = Math.PI / 2;
    c.position.set(-540, 1.5, [112, 140, 236][i]);
    scene.add(c);
  }
  {
    const g = new T.Group();
    yard(g, 0, 0, 4, 8, 3);
    g.position.set(-512, 0, 226);
    g.rotation.y = -0.05;
    scene.add(g);
    RES.push([-490, 240, 40]);
  }

  // 04 Customs: gate across the road, booths, customs house with the flag
  const BAR = new T.Group();
  const FLAG = new T.Group();
  {
    const g = new T.Group();
    pad(g, 70, 90, 0, 0);
    const cm = HF.mat(0xf4f4f2, 0.5, 0.2);
    const navy = HF.mat(0x1f3f6e, 0.5, 0.2);
    B([18, 1.4, 44], [0, 11, 0], cm, g);
    B([18.3, 1.2, 44.3], [0, 9.9, 0], navy, g);
    for (const x of [-7.5, 7.5]) for (const z of [-19, 19]) B([1.1, 10, 1.1], [x, 5, z], steelM, g);
    for (const z of [-6, 6]) {
      B([4, 3.6, 4], [3, 1.8, z], cm, g);
      B([4.2, 0.5, 4.2], [3, 3.85, z], navy, g);
    }
    const stripe = HF.tex(
      HF.cv(256, 16, (c, _w, h) => {
        for (let i = 0; i < 8; i++) {
          c.fillStyle = i % 2 ? "#c0392b" : "#ffffff";
          c.fillRect(i * 32, 0, 32, h);
        }
      }),
    );
    const arm = new T.Mesh(new T.BoxGeometry(0.7, 0.7, 26), HF.mat(0xffffff, 0.5, 0.1, { map: stripe }));
    arm.position.set(0, 0, 13);
    arm.castShadow = true;
    BAR.add(arm);
    BAR.position.set(-9, 2.4, -14);
    g.add(BAR);
    B([1.4, 3, 1.4], [-9, 1.5, -14], darkM, g);
    office(g, { w: 30, h: 16, d: 16, x: 4, z: 36 });
    const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.4, 24, 8), steelM);
    pole.position.set(-16, 12, 32);
    pole.castShadow = true;
    g.add(pole);
    const ft = HF.tex(
      HF.cv(96, 64, (c, w, h) => {
        c.fillStyle = "#ff9933";
        c.fillRect(0, 0, w, h / 3);
        c.fillStyle = "#ffffff";
        c.fillRect(0, h / 3, w, h / 3);
        c.fillStyle = "#138808";
        c.fillRect(0, (2 * h) / 3, w, h / 3);
        c.strokeStyle = "#000080";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(w / 2, h / 2, 8, 0, 7);
        c.stroke();
      }),
    );
    const fl = new T.Mesh(new T.PlaneGeometry(9, 6), new T.MeshStandardMaterial({ map: ft, side: T.DoubleSide, roughness: 0.8 }));
    fl.position.set(4.5, 0, 0);
    FLAG.add(fl);
    FLAG.position.set(-16, 21, 32);
    g.add(FLAG);
    place(g, U[3], 0, 0, 0);
    RES.pop();
    RES.push([g.position.x, g.position.z, 55]);
  }

  // 05 Warehousing: Hexalog DC with purple fascia, docks, trucks, car park and the logo on the roof
  {
    const g = new T.Group();
    pad(g, 170, 130, 0, 6);
    pad(g, 60, 26, -54, -50, true);
    bld(g, { w: 110, h: 15, d: 60, wall: 0xe6e7ea, roof: 0xd3d5d9, fascia: purM, docks: 10, units: 6, sky: true });
    const rl = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ map: logoT, transparent: true }));
    rl.rotation.x = -Math.PI / 2;
    rl.position.set(0, 16.85, 0);
    g.add(rl);
    wallSign(g, 34, 0, 10.2, 30.6);
    office(g, { w: 24, h: 12, d: 14, x: 62, z: -16 });
    for (let i = 0; i < 4; i++) {
      const t = HF.truck();
      t.g.scale.setScalar(1.5);
      t.g.rotation.y = Math.PI / 2;
      t.g.position.set(-36 + i * 18, 0, 50);
      g.add(t.g);
    }
    place(g, U[4], 1, 82, 110);
  }
  await checkpoint();

  // 06 Value-add centre: smaller branded building with glazed front and vans
  const VANLIV = HF.tex(
    HF.cv(1024, 420, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#5b2aa0";
      c.beginPath();
      c.moveTo(0, h * 0.78);
      c.bezierCurveTo(w * 0.35, h * 0.74, w * 0.7, h * 0.6, w, h * 0.44);
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fill();
      c.fillStyle = "#ffd728";
      c.beginPath();
      c.moveTo(0, h * 0.74);
      c.bezierCurveTo(w * 0.35, h * 0.7, w * 0.7, h * 0.56, w, h * 0.4);
      c.lineTo(w, h * 0.44);
      c.bezierCurveTo(w * 0.7, h * 0.6, w * 0.35, h * 0.74, 0, h * 0.78);
      c.fill();
      drawLogo(c, w * 0.17, h * 0.36, 0.2, 0.2);
      c.fillStyle = "#26124d";
      c.font = `700 104px ${font}`;
      c.textBaseline = "middle";
      c.fillText("HEXALOG", w * 0.27, h * 0.38);
      c.font = `500 30px ${font}`;
      c.fillStyle = "#5b2aa0";
      c.fillText("Simplify · Supply · Succeed", w * 0.275, h * 0.56);
    }),
    true,
  );
  VANLIV.wrapS = VANLIV.wrapT = T.ClampToEdgeWrapping;
  const mkVan = () => {
    const g = new T.Group();
    const white = HF.paint(0xf6f6f8);
    const dark = HF.mat(0x1c1a22, 0.7, 0.2);
    const glass = HF.glass();
    const purple = HF.paint(0x5b2aa0);
    const add = <M extends THREE.Object3D>(m: M, p: V3t) => {
      m.position.set(...p);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const sh = new T.Shape();
    (
      [
        [-5.8, 0.95], [6.3, 0.95], [6.45, 2.5], [5.4, 3.05], [4.1, 5.0], [3.7, 5.45], [-5.8, 5.45],
      ] as [number, number][]
    ).forEach((q, i) => (i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])));
    const bg = new T.ExtrudeGeometry(sh, { depth: 3.9, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.28, bevelSegments: 6, curveSegments: 10 });
    bg.translate(0, 0, -1.95);
    add(new T.Mesh(bg, white), [0, 0, 0]);
    const liveryM = new T.MeshPhysicalMaterial({ map: VANLIV, transparent: true, clearcoat: 1, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [1, -1]) {
      const lv = add(new T.Mesh(new T.PlaneGeometry(8.8, 3.65), liveryM), [-1.2, 3.05, s * 2.27]);
      if (s < 0) lv.rotation.y = Math.PI;
      const sw = add(new T.Mesh(new T.PlaneGeometry(1.5, 1.25), glass), [4.15, 4.1, s * 2.27]);
      if (s < 0) sw.rotation.y = Math.PI;
      add(new T.Mesh(new T.BoxGeometry(0.12, 0.55, 0.45), dark), [4.75, 4.05, s * 2.62]);
      add(new T.Mesh(new T.BoxGeometry(0.5, 0.08, 0.35), dark), [4.6, 4.15, s * 2.42]);
      add(new T.Mesh(new T.BoxGeometry(0.06, 1.6, 0.06), HF.mat(0x9a9aa2, 0.4, 0.6)), [3.05, 3.4, s * 2.27]);
    }
    const ws = add(new T.Mesh(new T.PlaneGeometry(4.0, 2.4), glass), [4.78, 4.08, 0]);
    ws.rotation.y = Math.PI / 2;
    ws.rotateX(-0.62);
    const hood = add(new T.Mesh(new T.PlaneGeometry(4.2, 1.2), purple), [6.08, 2.86, 0]);
    hood.rotation.y = Math.PI / 2;
    hood.rotateX(-1.08);
    add(new T.Mesh(new T.BoxGeometry(0.4, 0.7, 4.7), dark), [6.6, 1.25, 0]);
    add(new T.Mesh(new T.BoxGeometry(0.4, 0.6, 4.7), dark), [-6.1, 1.2, 0]);
    const gr = add(new T.Mesh(new T.PlaneGeometry(2.6, 0.7), HF.mat(0x2a2830, 0.5, 0.5)), [6.76, 2.0, 0]);
    gr.rotation.y = Math.PI / 2;
    const headM = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 2 });
    const tailM = new T.MeshStandardMaterial({ color: 0xff2030, emissive: 0xff1020, emissiveIntensity: 1.6 });
    for (const s of [1, -1]) {
      add(new T.Mesh(new T.BoxGeometry(0.12, 0.38, 0.9), headM), [6.62, 2.3, s * 1.55]);
      add(new T.Mesh(new T.BoxGeometry(0.1, 1.1, 0.32), tailM), [-6.12, 3.2, s * 1.9]);
    }
    const rd = add(new T.Mesh(new T.PlaneGeometry(4.2, 4.1), HF.mat(0xe9e8ee, 0.5, 0.1)), [-6.13, 3.2, 0]);
    rd.rotation.y = -Math.PI / 2;
    add(new T.Mesh(new T.BoxGeometry(0.04, 3.9, 0.06), dark), [-6.16, 3.2, 0]);
    add(new T.Mesh(new T.BoxGeometry(9.6, 0.18, 4.3), HF.mat(0xd9d8de, 0.6, 0.2)), [-1.2, 5.85, 0]);
    for (const x of [4.3, -3.7])
      for (const s of [1, -1]) {
        const w = HF.wheel(1.05, 0.6);
        w.position.set(x, 1.05, s * 1.95);
        if (s < 0) w.rotation.y = Math.PI;
        g.add(w);
        const arch = add(new T.Mesh(new T.CylinderGeometry(1.35, 1.35, 0.3, 20, 1, true, 0, Math.PI), dark), [x, 1.15, s * 2.2]);
        arch.rotation.x = Math.PI / 2;
      }
    g.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
    });
    return g;
  };
  {
    const g = new T.Group();
    pad(g, 110, 90, 0, 4);
    bld(g, { w: 56, h: 11, d: 32, wall: 0xf1f1f0, roof: 0xcfd1d5, fascia: yelM, docks: 4, units: 3, win: 3 });
    wallSign(g, 22, 0, 8.2, 16.7);
    for (let i = 0; i < 3; i++) {
      const v = mkVan();
      v.scale.setScalar(1.1);
      v.rotation.y = Math.PI / 2;
      v.position.set(-30 + i * 9, 0, 32);
      g.add(v);
    }
    place(g, U[5], 1, 58, 72);
  }

  // 08 Doorstep: the customer's house with garden, plus the parcel
  const PARCEL = new T.Group();
  {
    const g = new T.Group();
    const gd = new T.Mesh(new T.PlaneGeometry(40, 34), HF.mat(0x6f9a4c, 0.95, 0));
    gd.rotation.x = -Math.PI / 2;
    gd.position.set(0, 0.35, 0);
    gd.receiveShadow = true;
    g.add(gd);
    B([20, 9, 15], [0, 4.5, 0], HF.mat(0xf3ead9, 0.8, 0), g);
    const r = prism(10, 6, 16.4, HF.mat(0xb3563d, 0.7, 0));
    r.position.set(-10, 9, 0);
    g.add(r);
    const r2 = r.clone();
    r2.scale.x = -1;
    r2.position.set(10, 9, 0);
    g.add(r2);
    B([3.6, 6.4, 0.3], [0, 3.2, 7.6], HF.mat(0x6b4f3a, 0.7, 0), g);
    B([8, 0.5, 4], [0, 0.6, 9.6], HF.mat(0xbfbab0, 0.9, 0), g);
    for (const x of [-6, 6]) B([3.6, 2.8, 0.3], [x, 5.4, 7.6], glassM, g);
    B([2.6, 2.2, 2.6], [0, 2, 10.4], HF.mat(0xc9a26b, 0.85, 0), PARCEL);
    B([2.7, 0.3, 0.6], [0, 2.6, 10.4], HF.mat(0xffd728, 0.6), PARCEL);
    g.add(PARCEL);
    place(g, U[7], 1, 30, 36);
  }
  await checkpoint();

  /* ------------------------------------------------------- towns, trees */
  const free = (x: number, z: number, pad2 = 0) =>
    !isWater(x, z) && !nearRoute(x, z, 16 + pad2) && !RES.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
  {
    const m = new T.Matrix4();
    const cc = new T.Color();
    const q = new T.Quaternion();
    const IF = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), HF.mat(0xffffff, 0.55, 0.15, { map: HF.clone(officeT, 1, 2) }), 900);
    const IT = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      HF.mat(0xffffff, 0.2, 0.4, { map: HF.clone(curtT, 1, 3), envMapIntensity: 1.3 }),
      200,
    );
    const IR = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), HF.mat(0xbfc2c7, 0.85, 0.05), 1100);
    let nf = 0;
    let nt = 0;
    let nr = 0;
    const FACADES = ["#f4f1ea", "#e6e1d6", "#dcd8d0", "#efe7da", "#d2d6dc"];
    for (const [cx, cz, k, sp, h0, h1] of TOWNS) {
      let tries = 0;
      for (let i = 0; i < k && tries < k * 5; tries++) {
        const a = rnd() * 6.28;
        const d = Math.abs(gauss()) * sp;
        const x = cx + Math.cos(a) * d;
        const z = cz + Math.sin(a) * d;
        if (!free(x, z, sp > 100 ? 8 : 0)) continue;
        const big = sp > 100;
        let hh = big ? h0 + rnd() * (h1 - h0) * (1 - d / (sp * 1.6)) : h0 + rnd() * (h1 - h0);
        const sx = 7 + rnd() * 9;
        const sz = 7 + rnd() * 9;
        const y = hgt(x, z);
        q.setFromEuler(new T.Euler(0, (rnd() - 0.5) * 0.2, 0));
        if (big && hh > 20 && nt < 200) {
          hh *= 1.5;
          m.compose(new T.Vector3(x, y + hh / 2, z), q, new T.Vector3(sx, hh, sz));
          IT.setMatrixAt(nt++, m);
        } else if (nf < 900) {
          hh = Math.max(4, hh);
          m.compose(new T.Vector3(x, y + hh / 2, z), q, new T.Vector3(sx, hh, sz));
          IF.setMatrixAt(nf, m);
          IF.setColorAt(nf, cc.set(FACADES[Math.floor(rnd() * 5)]));
          nf++;
        } else continue;
        m.compose(new T.Vector3(x, y + hh + 0.4, z), q, new T.Vector3(sx + 0.6, 0.8, sz + 0.6));
        IR.setMatrixAt(nr++, m);
        i++;
      }
    }
    IF.count = nf;
    IT.count = nt;
    IR.count = nr;
    for (const I of [IF, IT, IR]) {
      I.castShadow = I.receiveShadow = true;
      scene.add(I);
    }
  }
  // suburb around the doorstep: houses with terracotta or grey roofs
  {
    const hb = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), HF.mat(0xffffff, 0.85, 0), 70);
    const hr = new T.InstancedMesh(new T.ConeGeometry(0.75, 1, 4, 1).rotateY(Math.PI / 4), HF.mat(0xffffff, 0.7, 0), 70);
    const m = new T.Matrix4();
    const q = new T.Quaternion();
    const cc = new T.Color();
    const WALLS = ["#f3ead9", "#efe3cf", "#e8e2d8", "#f6f0e6"];
    let n = 0;
    let tries = 0;
    while (n < 60 && tries < 900) {
      tries++;
      const a = rnd() * 6.28;
      const d = 34 + rnd() * 130;
      const x = 450 + Math.cos(a) * d;
      const z = 40 + Math.sin(a) * d;
      if (!free(x, z, 2)) continue;
      const w = 10 + rnd() * 4;
      const hh = 6 + rnd() * 2;
      q.setFromEuler(new T.Euler(0, (rnd() - 0.5) * 0.3, 0));
      const y = hgt(x, z);
      m.compose(new T.Vector3(x, y + hh / 2, z), q, new T.Vector3(w, hh, w * 0.8));
      hb.setMatrixAt(n, m);
      hb.setColorAt(n, cc.set(WALLS[Math.floor(rnd() * 4)]));
      m.compose(new T.Vector3(x, y + hh + 2.6, z), q, new T.Vector3(w * 1.2, 5.2, w * 0.98));
      hr.setMatrixAt(n, m);
      hr.setColorAt(n, cc.set(rnd() < 0.7 ? "#b3563d" : "#7c7f86"));
      RES.push([x, z, 8]);
      n++;
    }
    hb.count = hr.count = n;
    for (const I of [hb, hr]) {
      I.castShadow = I.receiveShadow = true;
      scene.add(I);
    }
  }
  await checkpoint();
  // trees, in natural greens
  {
    const N = mobile ? 900 : 1400;
    const I = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), HF.mat(0xffffff, 0.85, 0), N);
    const TR = new T.InstancedMesh(new T.CylinderGeometry(0.4, 0.55, 1, 6), HF.mat(0x6b4f3a, 0.85, 0), N);
    const m = new T.Matrix4();
    const q = new T.Quaternion();
    const cc = new T.Color();
    const GREENS = ["#4f7a3a", "#5d8a45", "#3f6b33", "#6f9a4c", "#557f3e"];
    let n = 0;
    let tries = 0;
    while (n < N && tries < 12000) {
      tries++;
      const x = MX0 + 40 + rnd() * (MW - 80);
      const z = -720 + rnd() * 1440;
      if (!free(x, z, 4) || urbanK(x, z) > 0.6) continue;
      const cl = fb(x / 80, z / 80);
      if (cl < 0.42 && rnd() < 0.7) continue;
      const s = 2.6 + rnd() * 2.6;
      const y = hgt(x, z);
      m.compose(new T.Vector3(x, y + 2, z), q, new T.Vector3(1.2, 4, 1.2));
      TR.setMatrixAt(n, m);
      m.compose(new T.Vector3(x, y + 3.6 + s, z), q, new T.Vector3(s, s * 1.15, s));
      I.setMatrixAt(n, m);
      I.setColorAt(n, cc.set(GREENS[Math.floor(rnd() * 5)]));
      n++;
    }
    TR.count = I.count = n;
    TR.castShadow = true;
    I.castShadow = I.receiveShadow = true;
    scene.add(TR);
    scene.add(I);
  }

  /* -------------------------------------------- checkpoint pins (stops) */
  const hexG = new T.CylinderGeometry(6, 6, 3.4, 6);
  const pins = CKI.map((pi, k) => {
    const [x, z] = PTS[pi];
    const y = Math.max(hgt(x, z), -2.4);
    const g = new T.Group();
    g.position.set(x, y, z);
    scene.add(g);
    const tall = k === 2 ? 40 : 26;
    const stick = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, tall, 8), std(0x26124d, 0.5));
    stick.position.y = tall / 2;
    g.add(stick);
    if (k === 2) {
      const buoy = new T.Mesh(new T.CylinderGeometry(4, 5, 3, 16), HF.paint(0xffd728));
      buoy.position.y = 0.6;
      g.add(buoy);
    }
    const headM = HF.paint(0xffffff, { emissive: 0x000000 });
    const head = new T.Mesh(hexG, headM);
    head.position.y = tall + 2;
    head.rotation.x = Math.PI / 2;
    head.castShadow = true;
    g.add(head);
    const label = LABELS[k] ?? "";
    const placeName = PLACES[k] ?? "";
    const lt = ctex(768, 200, (c, w) => {
      c.font = `600 40px ${font}`;
      const lw = c.measureText(label).width + 96;
      c.font = `400 30px ${font}`;
      const tw = Math.max(lw, c.measureText(placeName).width) + 76;
      const bw = Math.min(w - 8, tw);
      c.fillStyle = "rgba(38,18,77,.94)";
      c.beginPath();
      c.roundRect((w - bw) / 2, 16, bw, 150, 30);
      c.fill();
      c.textBaseline = "middle";
      c.fillStyle = "#ffd728";
      c.font = `600 32px ${font}`;
      c.fillText("0" + (k + 1), (w - bw) / 2 + 36, 66);
      c.fillStyle = "#ffffff";
      c.font = `600 40px ${font}`;
      c.fillText(label, (w - bw) / 2 + 96, 68);
      c.fillStyle = "rgba(255,255,255,.7)";
      c.font = `400 30px ${font}`;
      c.fillText(placeName, (w - bw) / 2 + 36, 124);
    });
    const sp = new T.Sprite(new T.SpriteMaterial({ map: lt, transparent: true, depthTest: false, fog: false }));
    sp.scale.set(84, 22, 1);
    sp.position.set(0, tall + 22, 0);
    sp.renderOrder = 10;
    g.add(sp);
    const ringM = new T.MeshBasicMaterial({ color: 0xffd728, transparent: true, opacity: 0, side: T.DoubleSide });
    const ring = new T.Mesh(new T.RingGeometry(8, 10, 6), ringM);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 2;
    g.add(ring);
    return { g, head, headM, ring, ringM, sp };
  });

  /* ------------------------------------------ vehicles: truck → ship → truck → van */
  const mkTruck = () => {
    const g = new T.Group();
    scene.add(g);
    const t = HF.truck();
    t.g.scale.setScalar(2.2);
    g.add(t.g);
    return { g, w: t.wheels };
  };
  const TA = mkTruck();
  const TB = mkTruck();
  const VAN = new T.Group();
  {
    const v = mkVan();
    v.scale.setScalar(1.7);
    VAN.add(v);
  }
  scene.add(VAN);
  const SH = HF.ship();
  SH.g.scale.setScalar(0.45);
  scene.add(SH.g);
  const SD = 64 / CL;
  const VS = 14 / CL;
  const PLANE = new T.Group();
  {
    const pw = HF.paint(0xf4f3f8);
    const pp = HF.paint(0x5b2aa0);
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
    const engM = HF.mat(0x9a9ca2, 0.4, 0.6);
    for (const z of [-8, 8]) {
      const e = new T.Mesh(new T.CylinderGeometry(1, 1, 4, 10).rotateZ(Math.PI / 2), engM);
      e.position.set(2.4, -2, z);
      PLANE.add(e);
    }
    PLANE.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = true;
    });
    PLANE.scale.setScalar(1.3);
    scene.add(PLANE);
  }
  // keep the pin labels and country names out of the water reflection
  {
    const ob = sea.onBeforeRender;
    sea.onBeforeRender = function (this: THREE.Object3D, ...a: Parameters<THREE.Object3D["onBeforeRender"]>) {
      for (const p of pins) p.sp.visible = false;
      for (const l of LBL) l.visible = false;
      ob.apply(this, a);
      for (const p of pins) p.sp.visible = true;
      for (const l of LBL) l.visible = true;
    };
  }

  const post = HF.post(renderer, scene, camera, { bloom: 0.18, bloomT: 1.6, smaa: !mobile, grade: P.grade });
  disposers.push(() => post.dispose());

  /* ------------------------------------------------------------- render */
  const V3 = new T.Vector3();
  let narrow = false;
  let lastAct = -2;
  const putOn = (obj: THREE.Object3D, u: number, lift = 0.6) => {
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
  const setOpacity = (el: HTMLElement | null, v: number) => {
    if (el) el.style.opacity = v.toFixed(3);
  };

  function render(p: number, time: number) {
    let u = U[0];
    for (let i = 1; i < STEP_COUNT; i++) {
      const [a, b] = S8[i];
      const w = b - a;
      if (p >= a) u = lerp(U[i - 1], U[i], ss(seg(p, a + LEG_START * w, a + LEG_END * w)));
    }
    putOn(TA.g, Math.min(u, UO));
    putOn(TB.g, clamp(u, UD, U[5] - VS * 1.4));
    for (const w of TA.w) w.rotation.z = -Math.min(u, UO) * CL * 0.4;
    for (const w of TB.w) w.rotation.z = -clamp(u, UD, U[5]) * CL * 0.4;
    putOn(VAN, Math.max(u, U[5] + VS * 1.2));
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
      const d = Math.abs(clamp(u, UD, U[5]) - U[3]) * CL;
      BAR.rotation.x = -lerp(0, 1.35, ss(1 - (d - 20) / 50));
    }
    FLAG.rotation.y = Math.sin(time * 1.7) * 0.18;
    PARCEL.visible = u > U[7] - 0.004;
    PARCEL.scale.setScalar(Math.max(1e-3, ss(seg(u, U[7] - 0.004, U[7]))));
    PUFF.forEach((s, i) => {
      const k = (time * 0.12 + i / PUFF.length) % 1;
      s.position.set(CHIM.x + k * 30, CHIM.y + k * 55, CHIM.z - k * 8);
      const sc = 8 + k * 26;
      s.scale.set(sc, sc, 1);
      s.material.opacity = 0.6 * (1 - k) * ss(k * 6);
    });
    routeG.setDrawRange(0, Math.floor((routeIndexCount * u) / 6) * 6);
    pins.forEach((pin, k) => {
      const reached = u >= U[k] - 0.002;
      pin.headM.color.set(reached ? 0xffd728 : 0xffffff);
      pin.headM.emissive.set(reached ? 0x5a4400 : 0x000000);
      pin.head.rotation.z = time * 0.8 * (reached ? 1 : 0.2);
      const near = Math.abs(u - U[k]) < 0.012;
      pin.ringM.opacity = near ? (0.5 + 0.5 * Math.sin(time * 4)) * 0.8 : 0;
      pin.ring.scale.setScalar(1 + ((time * 0.8) % 1) * 0.6);
    });
    // camera: overview → follow the shipment → pull back out for the summary
    const end = ss(seg(p, END_START, END_END));
    const z = ss(seg(p, 0.05, 0.2)) * (1 - end);
    const R = narrow ? lerp(3400, 640, z) : lerp(2500, 400, z);
    const ang = lerp(-0.08, -0.45, z) + p * 0.45 * (1 - end);
    const tgt = V3.set(lerp(MCX, pos.x, z), 0, lerp(0, pos.z, z));
    camera.position.set(tgt.x + Math.sin(ang) * R * 0.55, R * 0.62, tgt.z + Math.cos(ang) * R * 0.6);
    camera.lookAt(tgt);
    camera.fov = narrow ? 40 : 32;
    camera.near = lerp(40, 6, z);
    for (const l of LBL) (l.material as THREE.MeshBasicMaterial).opacity = 1 - ss(seg(z, 0.05, 0.35));
    {
      const sz = lerp(1150, 460, z);
      shadowCam.left = -sz;
      shadowCam.right = sz;
      shadowCam.top = sz * 0.6;
      shadowCam.bottom = -sz * 0.6;
      shadowCam.near = 10;
      shadowCam.far = 2600;
      shadowCam.updateProjectionMatrix();
      sun.target.position.copy(tgt);
      sun.position.set(tgt.x + P.sunOff[0], P.sunOff[1], tgt.z + P.sunOff[2]);
    }
    seaUniforms.time.value = time * 0.4;
    {
      const W = renderer.domElement.width;
      const H = renderer.domElement.height;
      camera.setViewOffset(W, H, 0, H * (narrow ? 0.1 : 0.07) * z, W, H);
    }
    camera.updateProjectionMatrix();

    // overlays: a step is active once the vehicle has arrived
    const show = ss(seg(p, 0.09, 0.14)) * (1 - ss(seg(p, 0.95, 0.975)));
    setOpacity(els.title, 1 - ss(seg(p, 0.1, 0.16)));
    setOpacity(els.chain, show);
    setOpacity(els.track, show);
    if (els.trackFill) els.trackFill.style.width = (clamp((u - U[0]) / (U[7] - U[0])) * 100).toFixed(1) + "%";
    if (els.summary) {
      els.summary.style.opacity = ss(seg(end, 0, 0.35)).toFixed(3);
      els.summary.style.setProperty("--e", end.toFixed(3));
      els.summary.style.pointerEvents = end > 0.5 ? "auto" : "none";
      els.summary.style.visibility = end > 0.001 ? "visible" : "hidden";
    }
    let act = -1;
    if (p >= S8[0][0] - 0.004) act = 0;
    for (let i = 1; i < STEP_COUNT; i++) if (u >= U[i] - 0.0015) act = i;
    if (els.proof) els.proof.style.visibility = end > 0.3 || act < 0 ? "hidden" : "visible";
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
    for (const el of [els.title, els.chain, els.track, els.summary]) if (el) el.style.opacity = "";
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return { dispose };
}
