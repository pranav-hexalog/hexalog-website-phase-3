/**
 * "The Hexalog Way" freighter flight, golden-hour version: port of
 * `hexalog-immersive-final/prototypes/02-hexalog-way-freighter-v2.html`
 * (three r147 UMD) to npm `three` r187.
 *
 * A Hexalog A321 freighter takes off at golden hour, the camera flies into the
 * cockpit, the four steps arrive as head-up-display messages while the centre
 * screen shows a live Hexalog OMS view, then the flight cuts to the Mumbai
 * apron: the cargo door opens and a Hexalog ULD rolls onto the loader.
 *
 * Loaded only via dynamic `import()` from HexalogWayFlight. The scene owns its
 * canvas, so a disposed scene can be rebuilt later on a fresh WebGL context.
 *
 * r147 → r187: encodings → colorSpace; <encodings_fragment> →
 * <colorspace_fragment>; directional/hemisphere intensities × π (legacy
 * lights); PCFSoftShadowMap → PCFShadowMap.
 */
import * as T from "three";
import { ARRIVE, STEPS, clamp, lerp, seg, ss } from "./timeline";

export type FlightOverlays = {
  flash: HTMLElement | null;
  title: HTMLElement | null;
  hint: HTMLElement | null;
  /** HUD message box and its parts (written every frame). */
  msg: HTMLElement | null;
  msgNum: HTMLElement | null;
  msgDur: HTMLElement | null;
  msgTitle: HTMLElement | null;
  msgBody: HTMLElement | null;
  msgProof: HTMLElement | null;
  /** White cut to the apron in Mumbai. */
  cut: HTMLElement | null;
  /** Arrival panel with the CTAs. */
  arrival: HTMLElement | null;
};

export type FlightStep = { title: string; duration: string; body: string; proof: string; oms: [string, string] };

export type FlightSceneOptions = {
  /** Element the canvas is appended to (absolutely positioned, full size). */
  container: HTMLElement;
  /** The tall section; p = how far it has scrolled through its pinned range. */
  way: HTMLElement;
  overlays: FlightOverlays;
  steps: FlightStep[];
  /** Called if the WebGL context is lost after creation. */
  onContextLost?: () => void;
  signal?: AbortSignal;
};

export type FlightScene = { dispose: () => void };

const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function resolveFont(el: HTMLElement) {
  const v = getComputedStyle(el).getPropertyValue("--font-geist").trim();
  return v ? `${v}, ui-sans-serif, system-ui, sans-serif` : "ui-sans-serif, system-ui, sans-serif";
}

const LOGO: [string, [number, number][]][] = [
  ["#834DFB", [[207, 330], [501, 500], [501, 838], [207, 668]]],
  ["#4B2592", [[501, 500], [795, 330], [795, 668], [501, 838]]],
  ["#8F91FF", [[501, 160], [795, 330], [692, 389], [589, 330], [501, 381], [604, 440], [501, 500], [207, 330], [310, 271], [412, 330], [501, 279], [399, 219]]],
];
function drawLogo(g: CanvasRenderingContext2D, cx: number, cy: number, sx: number, sy: number) {
  for (const [c, P] of LOGO) {
    g.fillStyle = c;
    g.strokeStyle = c;
    g.lineWidth = 1;
    g.beginPath();
    P.forEach(([x, y], i) => (i ? g.lineTo(cx + (x - 501) * sx, cy + (y - 499) * sy) : g.moveTo(cx + (x - 501) * sx, cy + (y - 499) * sy)));
    g.closePath();
    g.fill();
    g.stroke();
  }
}

// The prototype's tone curve (ACES blended with a hue-preserving variant),
// injected once as three's CustomToneMapping.
const CUSTOM_TM = `float hxA(float x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 CustomToneMapping(vec3 color){color*=toneMappingExposure;vec3 a=clamp((color*(2.51*color+.03))/(color*(2.43*color+.59)+.14),0.,1.);float m=max(max(color.r,color.g),max(color.b,1e-4));return mix(a,color*(hxA(m)/m),.65);}`;
let toneMapPatched = false;
function patchToneMapping() {
  if (toneMapPatched) return;
  toneMapPatched = true;
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    "vec3 CustomToneMapping( vec3 color ) { return color; }",
    CUSTOM_TM,
  );
}

type V3t = [number, number, number];

export async function createFlightScene(o: FlightSceneOptions): Promise<FlightScene> {
  const { container, way, signal, overlays: els } = o;
  const steps = o.steps;
  const mobile = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const font = resolveFont(container);
  await Promise.all([document.fonts.load(`bold 44px ${font}`), document.fonts.load(`600 22px ${font}`)]).catch(() => undefined);
  patchToneMapping();

  const disposers: (() => void)[] = [];
  const textures = new Set<T.Texture>();
  let disposed = false;
  const aborted = () => disposed || signal?.aborted === true;
  const fail = (): never => {
    dispose();
    throw new DOMException("Flight scene creation aborted", "AbortError");
  };
  const checkpoint = async () => {
    await yieldToMain();
    if (aborted()) fail();
  };

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => {
    let u = 0;
    for (let i = 0; i < 4; i++) u += rnd();
    return u / 2 - 1;
  };

  /* ---------------------------------------------------------- renderer */
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .6s ease";
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  container.appendChild(canvas);
  const onLost = (e: Event) => {
    e.preventDefault();
    if (!disposed) o.onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  disposers.push(() => canvas.removeEventListener("webglcontextlost", onLost));
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.CustomToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, 0.5, 240000);
  const fog = new T.FogExp2(0x6a4a90, 0.000032);
  scene.fog = fog;

  const ctex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    textures.add(t);
    return t;
  };

  /* --------------------------------------------------------------- sky */
  const skyU = {
    uTop: { value: new T.Color() },
    uMid: { value: new T.Color() },
    uLow: { value: new T.Color() },
    uGlow: { value: new T.Color() },
    uHs: { value: new T.Color() },
    uFogC: { value: new T.Color() },
    uCloud: { value: 0 },
    uSun: { value: new T.Vector3(0.5, 0.05, 1).normalize() },
    uSunAmt: { value: 1 },
  };
  const skyMat = new T.ShaderMaterial({
    uniforms: skyU,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vD;void main(){vD=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 uTop,uMid,uLow,uGlow,uHs,uFogC,uSun;uniform float uSunAmt,uCloud;varying vec3 vD;
void main(){vec3 d=normalize(vD);float h=d.y;
float az=dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5));
vec3 hor=mix(uMid,uHs,smoothstep(-.25,1.,az));
vec3 c=h>0.?mix(hor,uTop,pow(clamp(h,0.,1.),.34)):mix(hor,uLow,clamp(-h*10.,0.,1.));
float band=exp(-pow((h-.06)/.05,2.))*smoothstep(.2,-.6,az)*.18*uSunAmt;c=mix(c,uTop*1.4,band);
float s=max(dot(d,uSun),0.);
c+=uGlow*(pow(s,6.)*.55+pow(s,60.)*.8)*uSunAmt;
c+=vec3(1.,.8,.55)*pow(s,2200.)*10.*uSunAmt;
c=mix(c,uFogC,uCloud);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(200000, 48, 24), skyMat);
  sky.renderOrder = -2;
  sky.frustumCulled = false;
  scene.add(sky);

  // stars (invisible in this golden-hour version, but they consume the RNG)
  for (let i = 0; i < 1600; i++) {
    rnd();
    rnd();
  }

  /* ------------------------------------------------------------- light */
  const sun = new T.DirectionalLight(0xffb48a, 2.4 * Math.PI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 600 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight(0xc2bcd8, 0x3a3026, 0.8 * Math.PI);
  scene.add(hemi);

  // environment map rendered from the sky shader
  const pmrem = new T.PMREMGenerator(renderer);
  const envScene = new T.Scene();
  const envSkyGeo = new T.SphereGeometry(500, 32, 16);
  envScene.add(new T.Mesh(envSkyGeo, skyMat));
  let envRT: T.WebGLRenderTarget | null = null;
  let envKey = -1;
  const updateEnv = (k: number) => {
    if (k === envKey) return;
    envKey = k;
    const old = envRT;
    envRT = pmrem.fromScene(envScene, 0, 1, 2000);
    scene.environment = envRT.texture;
    old?.dispose();
  };
  disposers.push(() => {
    envRT?.dispose();
    pmrem.dispose();
    envSkyGeo.dispose();
  });

  /* -------------------------------------------------- ground & airport */
  const hash = (x: number, z: number) => {
    const q = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return q - Math.floor(q);
  };
  const vnoise = (x: number, z: number) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), ux), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), ux), uz);
  };
  const fbm = (x: number, z: number) => {
    let v = 0;
    let a = 0.5;
    let f = 1;
    for (let k = 0; k < 5; k++) {
      v += a * vnoise(x * f, z * f);
      f *= 2.03;
      a *= 0.5;
    }
    return v;
  };
  let DESTX = 1e9;
  const hgt = (x: number, z: number) => {
    let h = Math.pow(Math.max(0, fbm(x / 11000 + 3.1, z / 11000 - 1.7) - 0.3) / 0.7, 1.7) * 3400;
    h *= lerp(0.06, 1, ss(Math.abs(z) / 17000));
    h *= ss((Math.hypot(x - 1500, z) - 3000) / 5000);
    h *= ss((Math.hypot(x - DESTX, z - 600) - 6000) / 9000);
    return h;
  };
  const groundTex = ctex(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ad9e80";
    g.fillRect(0, 0, w, h);
    const C = ["#b6a684", "#aa9e7c", "#c3ae88", "#9f977a", "#b9a37e", "#cab592", "#a8a183", "#bcaa8c"];
    for (let r = 0; r < h; r += 36 + (r % 3) * 8) {
      let x = 0;
      while (x < w) {
        const fw = 40 + rnd() * 120;
        g.fillStyle = C[Math.floor(rnd() * C.length)];
        g.fillRect(x, r, fw, 40);
        x += fw;
      }
    }
    g.strokeStyle = "rgba(96,80,60,.28)";
    g.lineWidth = 2;
    for (let r = 0; r < h; r += 40) {
      g.beginPath();
      g.moveTo(0, r);
      g.lineTo(w, r);
      g.stroke();
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = "rgba(112,100,76,.45)";
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 2 + rnd() * 6, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.06;
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() < 0.5 ? "#000" : "#fff";
      g.fillRect(rnd() * w, rnd() * h, 1, 1);
    }
    g.globalAlpha = 1;
  });
  // the prototype paints an unused texture here; keep its RNG draws (70×4 + 6000×3)
  for (let i = 0; i < 70 * 4 + 6000 * 3; i++) rnd();
  groundTex.wrapS = groundTex.wrapT = T.RepeatWrapping;
  groundTex.repeat.set(300, 300);
  const ground = new T.Mesh(new T.PlaneGeometry(500000, 500000), new T.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.x = 60000;
  ground.receiveShadow = true;
  scene.add(ground);

  const RWY_L = 3600;
  const RWY_X0 = -400;
  const rwyTex = ctex(4096, 64, (g, w, h) => {
    g.fillStyle = "#2c2a31";
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.12;
    for (let i = 0; i < 40000; i++) {
      g.fillStyle = rnd() < 0.5 ? "#000" : "#bbb";
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
    }
    g.globalAlpha = 1;
    g.fillStyle = "#e9e7f2";
    g.fillRect(0, 3, w, 2);
    g.fillRect(0, h - 5, w, 2);
    for (let x = 180; x < w - 120; x += 60) g.fillRect(x, h / 2 - 1, 34, 2);
    for (let i = 0; i < 8; i++) {
      g.fillRect(14, 8 + i * 6.2, 46, 3);
      g.fillRect(w - 60, 8 + i * 6.2, 46, 3);
    }
    g.save();
    g.translate(110, h / 2);
    g.rotate(Math.PI / 2);
    g.font = `bold 30px ${font}`;
    g.textAlign = "center";
    g.fillText("09", 0, 10);
    g.restore();
    g.globalAlpha = 0.25;
    g.fillStyle = "#111";
    for (let x = 120; x < 700; x += 8) g.fillRect(x, h / 2 - 12 + rnd() * 24, 10 + rnd() * 16, 1.5);
  });
  const runway = new T.Mesh(
    new T.PlaneGeometry(RWY_L, 45),
    new T.MeshStandardMaterial({ map: rwyTex, roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
  );
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(RWY_X0 + RWY_L / 2, 0.05, 0);
  runway.receiveShadow = true;
  scene.add(runway);
  const twyMat = new T.MeshStandardMaterial({ color: 0xa39b92, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const twy = new T.Mesh(new T.PlaneGeometry(RWY_L, 22), twyMat);
  twy.rotation.x = -Math.PI / 2;
  twy.position.set(RWY_X0 + RWY_L / 2, 0.04, -110);
  twy.receiveShadow = true;
  scene.add(twy);
  const apron = new T.Mesh(new T.PlaneGeometry(900, 160), twyMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(700, 0.04, -210);
  apron.receiveShadow = true;
  scene.add(apron);

  const winTex = ctex(256, 128, (g, w, h) => {
    g.fillStyle = "#1d1830";
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 6; y += 14)
      for (let x = 4; x < w - 4; x += 10) {
        g.fillStyle = rnd() < 0.62 ? (rnd() < 0.8 ? "#ffd98a" : "#cfc6ff") : "#2a2440";
        g.fillRect(x, y, 7, 8);
      }
  });
  const bMat = new T.MeshStandardMaterial({ color: 0x5a5e66, roughness: 0.8, metalness: 0.1 });
  const tMat = new T.MeshStandardMaterial({ color: 0x6a6e76, roughness: 0.6, metalness: 0.2, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.2, map: winTex });
  const terminal = new T.Mesh(new T.BoxGeometry(520, 26, 60), [bMat, bMat, bMat, bMat, tMat, tMat]);
  terminal.position.set(780, 13, -330);
  terminal.castShadow = terminal.receiveShadow = true;
  scene.add(terminal);
  const termRoof = new T.Mesh(new T.CylinderGeometry(40, 40, 540, 24, 1, false, 0, Math.PI), bMat);
  termRoof.rotation.z = Math.PI / 2;
  termRoof.scale.set(1, 1, 0.25);
  termRoof.position.set(780, 26, -330);
  scene.add(termRoof);
  {
    const tower = new T.Group();
    const tw1 = new T.Mesh(new T.CylinderGeometry(3.4, 4.6, 48, 20), bMat);
    tw1.position.y = 24;
    const tw2 = new T.Mesh(
      new T.CylinderGeometry(8.5, 6, 8, 10),
      new T.MeshStandardMaterial({ color: 0x2a2440, emissive: 0x9fd4ff, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.6 }),
    );
    tw2.position.y = 52;
    const tw3 = new T.Mesh(new T.CylinderGeometry(9.5, 9.5, 1.5, 10), bMat);
    tw3.position.y = 56.5;
    tower.add(tw1, tw2, tw3);
    tower.position.set(260, 0, -240);
    tower.traverse((m) => {
      if ((m as T.Mesh).isMesh) m.castShadow = true;
    });
    scene.add(tower);
    const hgM = new T.MeshStandardMaterial({ color: 0x6b7078, roughness: 0.45, metalness: 0.6 });
    for (let i = 0; i < 3; i++) {
      const hg = new T.Mesh(new T.CylinderGeometry(38, 38, 90, 28, 1, false, 0, Math.PI), hgM);
      hg.position.set(-260 + i * 120, 0, -260);
      hg.rotation.set(0, Math.PI / 2, Math.PI / 2);
      hg.castShadow = true;
      scene.add(hg);
    }
  }

  /* -------------------------------------------------------- flight path */
  const N = 3000;
  const FX = new Float32Array(N + 1);
  const FY = new Float32Array(N + 1);
  {
    let x = 0;
    const v0 = (2 * 1300) / 0.12;
    for (let i = 0; i <= N; i++) {
      const p = i / N;
      if (p <= 0.15) x = 1300 * Math.pow(seg(p, 0.03, 0.15), 2);
      else x += lerp(v0, 128000, ss(seg(p, 0.15, 0.45))) / N;
      FX[i] = x;
      FY[i] = 3.75 + 2900 * ss(seg(p, 0.125, 0.52)) - 2000 * ss(seg(p, 0.82, 1));
    }
  }
  const at = (arr: Float32Array, p: number) => {
    const f = clamp(p) * N;
    const i = Math.min(N - 1, Math.floor(f));
    return lerp(arr[i], arr[i + 1], f - i);
  };
  const flight = (p: number) => {
    const x = at(FX, p);
    const y0 = at(FY, p);
    const dx = at(FX, p + 0.002) - at(FX, Math.max(0, p - 0.002));
    const dy = at(FY, p + 0.002) - at(FY, Math.max(0, p - 0.002));
    const slope = p > 0.125 ? Math.atan2(dy, Math.max(dx, 1)) : 0;
    const pitch = slope + ((7 * ss(seg(p, 0.1, 0.125)) - 4.5 * ss(seg(p, 0.14, 0.32))) * Math.PI) / 180;
    const bank = (12 * Math.sin((p - 0.4) * Math.PI * 2 * 2.2) * ss(seg(p, 0.4, 0.5)) * (1 - ss(seg(p, 0.8, 0.86))) * Math.PI) / 180;
    const y = Math.max(y0, Math.sin(pitch) * 1 + 3.75 * Math.cos(pitch));
    return { x, y, pitch, bank };
  };
  await checkpoint();

  /* ------------------------------------------------------------ terrain */
  DESTX = FX[N] + 5200;
  {
    const seg_ = mobile ? [220, 130] : [340, 200];
    const g = new T.PlaneGeometry(170000, 100000, seg_[0], seg_[1]);
    g.rotateX(-Math.PI / 2);
    g.translate(DESTX / 2, 0, 0);
    const pa = g.attributes.position;
    const cols: number[] = [];
    const c1 = new T.Color("#a8997b");
    const c2 = new T.Color("#9d8d72");
    const c3 = new T.Color("#aa9f90");
    const c4 = new T.Color("#eef1f5");
    const tc = new T.Color();
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i);
      const z = pa.getZ(i);
      const h = hgt(x, z);
      pa.setY(i, h - 5);
      const t = h / 3400;
      if (t < 0.22) tc.copy(c1).lerp(c2, t / 0.22);
      else if (t < 0.55) tc.copy(c2).lerp(c3, (t - 0.22) / 0.33);
      else tc.copy(c3).lerp(c4, ss((t - 0.55) / 0.22));
      const n = 0.88 + hash(x * 0.003, z * 0.003) * 0.24;
      cols.push(tc.r * n, tc.g * n, tc.b * n);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const terr = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    terr.receiveShadow = true;
    scene.add(terr);
  }
  await checkpoint();

  /* ------------------------------------------- light points (airport, towns) */
  const lightMat = () =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
      uniforms: { uScale: { value: 600 }, uInt: { value: 1 }, uFar: { value: 120000 } },
      vertexShader: `attribute float size;attribute vec3 aCol;uniform float uScale,uInt,uFar;varying vec3 vC;varying float vA;
  void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
  gl_PointSize=clamp(size*uScale/d,1.4,26.);vC=aCol;vA=uInt*clamp(1.-d/uFar,0.,1.)*clamp(size*uScale/d/1.4,.35,1.);}`,
      fragmentShader: `varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);a*=a;gl_FragColor=vec4(vC*vA*a*1.6,1.);}`,
    });
  type Pts = { p: number[]; c: number[]; s: number[] };
  const mkPoints = (pts: Pts, mat: T.ShaderMaterial) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts.p, 3));
    g.setAttribute("aCol", new T.Float32BufferAttribute(pts.c, 3));
    g.setAttribute("size", new T.Float32BufferAttribute(pts.s, 1));
    const m = new T.Points(g, mat);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const tmpC = new T.Color();
  const col = (h: string) => {
    tmpC.set(h);
    return [tmpC.r, tmpC.g, tmpC.b];
  };
  const AP: Pts = { p: [], c: [], s: [] };
  const addL = (x: number, y: number, z: number, h: string, s: number) => {
    AP.p.push(x, y, z);
    AP.c.push(...col(h));
    AP.s.push(s);
  };
  for (let x = RWY_X0; x <= RWY_X0 + RWY_L; x += 60) {
    const last = x > RWY_X0 + RWY_L - 600;
    addL(x, 0.5, -23.5, last ? "#ffcf7a" : "#fff4dc", 1.6);
    addL(x, 0.5, 23.5, last ? "#ffcf7a" : "#fff4dc", 1.6);
  }
  for (let z = -21; z <= 21; z += 3) {
    addL(RWY_X0, 0.4, z, "#5dff9a", 1.4);
    addL(RWY_X0 + RWY_L, 0.4, z, "#ff5050", 1.4);
  }
  for (let x = RWY_X0 - 60; x > RWY_X0 - 900; x -= 60) for (let z = -12; z <= 12; z += 4) addL(x, 1, z, "#fff2d0", 1.5);
  for (let x = RWY_X0; x <= RWY_X0 + RWY_L; x += 45) {
    addL(x, 0.4, -99, "#4f7bff", 1.2);
    addL(x, 0.4, -121, "#4f7bff", 1.2);
  }
  for (let x = 320; x <= 1100; x += 70) addL(x, 18, -160, "#ffb45a", 5);
  addL(260, 58, -240, "#ff4040", 2.5);
  const apMat = lightMat();
  const apLights = mkPoints(AP, apMat);

  // towns: buildings only (their lights are off at golden hour)
  {
    const CP: number[] = [];
    const addCity = (x: number, z: number, h?: string, s?: number) => {
      CP.push(x, hgt(x, z) + 3, z);
      if (!h) {
        // colour + size draws of the prototype (kept for the RNG sequence)
        if (!(rnd() < 0.7)) rnd();
      }
      if (s === undefined) rnd();
    };
    const towns: [number, number, number, number][] = [];
    const xEnd = FX[N];
    for (let i = 0; i < 120; i++) towns.push([-6000 + rnd() * (xEnd + 4000), (rnd() - 0.5) * 50000, 300 + rnd() * 1800, 120 + Math.floor(rnd() * 520)]);
    towns.push([2600, -3200, 900, 500], [-2600, 2800, 1200, 700]);
    const DEST = [xEnd + 5200, 600];
    towns.push(
      [DEST[0], DEST[1], 3000, 12000],
      [DEST[0] - 2500, DEST[1] - 4200, 1500, 2500],
      [DEST[0] + 1800, DEST[1] + 4200, 1700, 2500],
      [DEST[0] + 5000, DEST[1], 2400, 3000],
    );
    for (const [tx, tz, r, n] of towns)
      for (let k = 0; k < n; k++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.abs(gauss()) * r * 1.3;
        addCity(tx + Math.cos(a) * d, tz + Math.sin(a) * d);
      }
    for (let i = 0; i < towns.length - 1; i++) {
      const A = towns[i];
      const Bt = towns[(i * 7 + 3) % towns.length];
      if (Math.hypot(A[0] - Bt[0], A[1] - Bt[1]) > 25000) continue;
      for (let t = 0; t < 1; t += 0.004) addCity(lerp(A[0], Bt[0], t), lerp(A[1], Bt[1], t), "#ffcf6a", 14);
    }
    await checkpoint();
    const nAll = CP.length / 3;
    const M = mobile ? 5000 : 9000;
    const stp = Math.max(1, Math.floor(nAll / M));
    const I = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 }), M);
    const m4b = new T.Matrix4();
    const qb = new T.Quaternion();
    const cb = new T.Color();
    const yAxis = new T.Vector3(0, 1, 0);
    const COLS = ["#ece7dd", "#dcd6cc", "#cdc7bd", "#b8664a", "#a9a49c"];
    let n = 0;
    for (let i = 0; i < nAll && n < M; i += stp) {
      const x = CP[i * 3];
      const y = CP[i * 3 + 1];
      const z = CP[i * 3 + 2];
      const w = 16 + rnd() * 40;
      const h = 6 + rnd() * 26;
      qb.setFromAxisAngle(yAxis, rnd() * 1.5);
      m4b.compose(new T.Vector3(x, y - 3 + h / 2, z), qb, new T.Vector3(w, h, w * (0.6 + rnd() * 0.8)));
      I.setMatrixAt(n, m4b);
      I.setColorAt(n, cb.set(COLS[Math.floor(rnd() * 5)]));
      n++;
    }
    I.count = n;
    I.receiveShadow = true;
    scene.add(I);
  }
  await checkpoint();

  /* ------------------------------------------------------------- clouds */
  const cloudTex = ctex(256, 256, (g, w, h) => {
    for (let i = 0; i < 60; i++) {
      const x = w / 2 + gauss() * 70;
      const y = h / 2 + gauss() * 28 + (rnd() < 0.5 ? -10 : 8);
      const r = 18 + rnd() * 42;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,255,.32)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(0.62, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,.5)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  });
  const cloudMat = new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: true, color: 0xffffff, opacity: 0.8 });
  const farCloudMat = cloudMat.clone();
  {
    const xEnd = FX[N];
    for (let i = 0; i < 150; i++) {
      const cx = 9000 + rnd() * (xEnd + 4000);
      const cy = 1300 + rnd() * 450;
      const cz = (rnd() - 0.5) * 16000;
      const W = 1400 + rnd() * 2600;
      for (let k = 0; k < 7; k++) {
        const s = new T.Sprite(cloudMat);
        const sc = W * (0.45 + rnd() * 0.5);
        s.scale.set(sc, sc * 0.42, 1);
        s.position.set(cx + gauss() * W * 0.5, cy + gauss() * 120 + (k < 2 ? 140 : 0), cz + gauss() * W * 0.5);
        scene.add(s);
      }
    }
    for (let i = 0; i < 26; i++) {
      const cx = -20000 + rnd() * 50000;
      const cy = 2200 + rnd() * 2400;
      const cz = -14000 - rnd() * 30000;
      const W = 6000 + rnd() * 9000;
      for (let k = 0; k < 5; k++) {
        const s = new T.Sprite(farCloudMat);
        const sc = W * (0.5 + rnd() * 0.5);
        s.scale.set(sc, sc * 0.22, 1);
        s.position.set(cx + gauss() * W * 0.5, cy + gauss() * 200, cz + gauss() * W * 0.3);
        scene.add(s);
      }
    }
  }
  const deckFS = `uniform vec3 uSun,uLit,uShade,uHaze;uniform float uFog,uDen,uOp;uniform vec2 uOff;varying vec3 vW;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),u.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec2 q=vW.xz/7000.+uOff;vec2 w=vec2(fbm(q+vec2(1.7,9.2)),fbm(q+vec2(8.3,2.8)));
 vec2 r=q+w*1.3;float n=fbm(r);
 float cov=smoothstep(uDen,uDen+.2,n);
 float n2=fbm(r+normalize(uSun.xz+1e-4)*.05);
 float lit=clamp((n-n2)*7.+.55,0.,1.);
 float thick=smoothstep(uDen,uDen+.35,n);
 vec3 col=mix(uShade,uLit,lit*(1.-thick*.3));
 if(cameraPosition.y<vW.y){col=mix(uShade*.75,uLit*1.05,lit*.45+.3);}
 float dist=length(vW-cameraPosition);
 col=mix(col,uHaze,1.-exp(-dist*uFog));
 gl_FragColor=vec4(col,cov*(1.-smoothstep(70000.,110000.,dist))*.97*uOp);}`;
  const decks = (
    [
      [1560, 0.55, 0, 0],
      [1770, 0.62, 3.3, 7.1],
    ] as const
  ).map(([y, den, ox, oy]) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(240000, 240000).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
        uniforms: {
          uSun: { value: skyU.uSun.value },
          uLit: { value: new T.Color() },
          uShade: { value: new T.Color() },
          uHaze: { value: new T.Color() },
          uFog: { value: 0.00003 },
          uOff: { value: new T.Vector2(ox, oy) },
          uDen: { value: den },
          uOp: { value: 1 },
        },
        vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: deckFS,
      }),
    );
    m.position.y = y;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  await checkpoint();

  /* ------------------------------------------------------------ the jet */
  const plane = new T.Group();
  scene.add(plane);
  const R = 2;
  const NS = 3;
  const TS = 3;
  const rFun = (x: number) =>
    x > 12 + NS ? R * Math.sqrt(Math.max(0, 1 - Math.pow((x - 12 - NS) / 7, 2.4))) : x < -8 - TS ? R * (1 - 0.88 * Math.pow((-8 - TS - x) / 11, 1.6)) : R;
  const fusGeo = (() => {
    const prof: T.Vector2[] = [];
    for (let i = 0; i <= 160; i++) {
      const x = -22 + (44 * i) / 160;
      prof.push(new T.Vector2(Math.max(rFun(x), i === 160 ? 0 : 0.001), x));
    }
    const g = new T.LatheGeometry(prof, 72);
    g.rotateZ(-Math.PI / 2);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i);
      const y = pa.getY(i);
      if (x < -12) {
        const r = Math.max(rFun(x), 0.001);
        pa.setY(i, y + 0.11 * Math.pow(-12 - x, 1.45) * (1 - y / r) * 0.5);
      }
      if (x > 16) pa.setY(i, y - 0.05 * (x - 16) * (1 + y / R) * 0.3);
    }
    g.computeVertexNormals();
    return g;
  })();
  const LW = 1024;
  const LH = 2048;
  const xc = (x: number) => ((22 - x) / 44) * LH;
  const livery = ctex(LW, LH, (g, w, h) => {
    g.fillStyle = "#f3f2fa";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#8a36c4";
    g.fillRect(0.024 * w, 0, 0.452 * w, h);
    g.fillStyle = "#ffd728";
    g.fillRect(0.008 * w, xc(18), 0.014 * w, xc(-18) - xc(18));
    g.fillRect(0.478 * w, xc(18), 0.014 * w, xc(-18) - xc(18));
    g.fillStyle = "#8a36c4";
    g.beginPath();
    g.moveTo(0, xc(-12));
    g.quadraticCurveTo(w * 0.5, xc(-14), w, xc(-12));
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = "#ffd728";
    g.beginPath();
    g.moveTo(0, xc(-11.6));
    g.quadraticCurveTo(w * 0.5, xc(-13.6), w, xc(-11.6));
    g.lineTo(w, xc(-12));
    g.quadraticCurveTo(w * 0.5, xc(-14), 0, xc(-12));
    g.fill();
    g.fillStyle = "#1b1430";
    for (const u of [0.54, 0.96]) {
      g.beginPath();
      g.roundRect(u * w - 14, xc(15.9) - 7, 28, 14, 6);
      g.fill();
    }
    g.strokeStyle = "#b8b2cc";
    g.lineWidth = 2;
    for (const u of [0.54, 0.96]) for (const x of [15.6, -18.2]) g.strokeRect(u * w - 26, xc(x) - 12, 52, 56);
    g.lineWidth = 4;
    g.strokeStyle = "#a9a2c2";
    g.beginPath();
    g.roundRect(0.49 * w, xc(13.2), 0.17 * w, xc(9.4) - xc(13.2), 10);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0.655 * w, xc(13.1));
    g.lineTo(0.655 * w, xc(9.5));
    g.stroke();
    g.fillStyle = "#a9a2c2";
    for (const k of [0.25, 0.5, 0.75]) g.fillRect(0.5 * w, lerp(xc(13.2), xc(9.4), k) - 3, 18, 6);
    g.fillStyle = "#120c22";
    g.beginPath();
    g.moveTo(0.6 * w, xc(18.15));
    g.lineTo(0.9 * w, xc(18.15));
    g.lineTo(0.86 * w, xc(19.75));
    g.lineTo(0.64 * w, xc(19.75));
    g.fill();
    g.strokeStyle = "#f3f2fa";
    g.lineWidth = 5;
    for (const u of [0.68, 0.75, 0.82]) {
      g.beginPath();
      g.moveTo(u * w, xc(18.1));
      g.lineTo(u * w, xc(19.8));
      g.stroke();
    }
    const lsx = ((((0.9 * 54) / 678) * 0.867 * 0.75) / 0.588) * 0.588;
    const lsy = ((0.9 * 81) / 678) * 0.75;
    for (const [u, rot] of [
      [0.905, -Math.PI / 2],
      [0.595, Math.PI / 2],
    ]) {
      g.save();
      g.translate(u * w, xc(1));
      g.rotate(rot);
      g.font = `bold 44px ${font}`;
      g.fillStyle = "#26124d";
      g.textAlign = "center";
      g.fillText("HEXALOG", 0, 0);
      const tw = g.measureText("HEXALOG").width;
      drawLogo(g, -tw / 2 - 44, -16, lsx, lsy);
      g.restore();
    }
    g.globalAlpha = 0.06;
    g.strokeStyle = "#000";
    g.lineWidth = 1;
    for (let x = -21; x < 21; x += 1.6) {
      g.beginPath();
      g.moveTo(0, xc(x));
      g.lineTo(w, xc(x));
      g.stroke();
    }
  });
  plane.add(new T.Mesh(fusGeo, new T.MeshStandardMaterial({ map: livery, metalness: 0.2, roughness: 0.32, envMapIntensity: 1.3 })));
  const purple = new T.MeshStandardMaterial({ color: 0x8a36c4, metalness: 0.3, roughness: 0.35 });
  const wingMat = new T.MeshStandardMaterial({ color: 0xd9d7e6, metalness: 0.45, roughness: 0.35 });
  const darkMat = new T.MeshStandardMaterial({ color: 0x1a1622, metalness: 0.4, roughness: 0.5 });
  const chrome = new T.MeshStandardMaterial({ color: 0xcfcbe0, metalness: 0.9, roughness: 0.2 });
  const fans: T.Group[] = [];
  const extr = (pts: [number, number][], depth: number, bev: number) => {
    const s = new T.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, steps: 1 });
  };
  const mirrorZ = (g: T.BufferGeometry, sgn: number) => {
    if (sgn < 0) {
      g.scale(1, 1, -1);
      g.computeVertexNormals();
    }
    return g;
  };
  for (const sgn of [1, -1]) {
    const wg = extr([[3, 1.4], [-4.8, 1.4], [-9.2, 17], [-6.9, 17]], 0.18, 0.14);
    wg.rotateX(Math.PI / 2);
    wg.translate(0, 0.09, 0);
    const w = new T.Mesh(mirrorZ(wg, sgn), wingMat);
    w.position.set(0, -1.15, 0);
    w.rotation.x = -sgn * 0.075;
    plane.add(w);
    const wl = new T.Mesh(extr([[-6.9, 0], [-9.2, 0], [-10.2, 2.4], [-9.3, 2.4]], 0.08, 0.04), purple);
    wl.position.set(0, -1.15 + 17 * 0.075, sgn * 17.05);
    wl.rotation.x = -sgn * 0.12;
    plane.add(wl);
    const sg = extr([[-15, 0.4], [-18, 0.4], [-19.6, 6.4], [-18.1, 6.4]], 0.1, 0.08);
    sg.rotateX(Math.PI / 2);
    const st = new T.Mesh(mirrorZ(sg, sgn), wingMat);
    st.position.set(-TS, 0.55, 0);
    st.rotation.x = -sgn * 0.09;
    plane.add(st);
    // engine
    const eng = new T.Group();
    const nac = new T.Mesh(
      new T.LatheGeometry(
        [[0.001, -2.4], [0.75, -2.4], [1.0, -1.6], [1.12, 0], [1.08, 1.4], [0.98, 2.1], [0.92, 2.1]].map((a) => new T.Vector2(a[0], a[1])),
        40,
      ),
      purple,
    );
    nac.rotation.z = -Math.PI / 2;
    const lip = new T.Mesh(new T.TorusGeometry(0.96, 0.09, 10, 40), chrome);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = 2.12;
    const fan = new T.Mesh(new T.CircleGeometry(0.92, 40), darkMat);
    fan.rotation.y = Math.PI / 2;
    fan.position.x = 1.95;
    const spin = new T.Mesh(new T.ConeGeometry(0.3, 0.6, 20), chrome);
    spin.rotation.z = -Math.PI / 2;
    spin.position.x = 2.2;
    const noz = new T.Mesh(new T.ConeGeometry(0.5, 1.3, 24), darkMat);
    noz.rotation.z = Math.PI / 2;
    noz.position.x = -2.9;
    const pyl = new T.Mesh(new T.BoxGeometry(3.4, 1, 0.28), wingMat);
    pyl.position.set(-0.6, 0.9, 0);
    const blades = new T.Group();
    const bladeGeo = new T.BoxGeometry(0.05, 0.8, 0.18);
    for (let b = 0; b < 20; b++) {
      const piv = new T.Group();
      const bl = new T.Mesh(bladeGeo, chrome);
      bl.position.y = 0.46;
      bl.rotation.y = 0.55;
      piv.add(bl);
      piv.rotation.x = (b / 20) * Math.PI * 2;
      blades.add(piv);
    }
    blades.position.x = 1.92;
    fans.push(blades);
    for (let k = 0; k < 3; k++) {
      const ff = new T.Mesh(new T.ConeGeometry(0.2, 2.6, 10), wingMat);
      ff.rotation.z = Math.PI / 2;
      ff.position.set(-5.2 - (4.5 + k * 3.8) * 0.26, -1.3 + (4.5 + k * 3.8) * 0.075, sgn * (4.5 + k * 3.8));
      plane.add(ff);
    }
    eng.add(nac, lip, fan, spin, noz, pyl, blades);
    eng.position.set(0.8, -2.45, sgn * 5.9);
    plane.add(eng);
  }
  {
    const finTex = ctex(512, 512, (g, w, h) => {
      g.fillStyle = "#f4f3fa";
      g.fillRect(0, 0, w, h);
      const k = ((3.4 / 7.6) * 512) / 678;
      drawLogo(g, w * 0.39, h * 0.55, (k * 7.6) / 8.4, k);
    });
    const fg = extr([[-11, 1.2], [-16.9, 8.8], [-19.4, 8.8], [-19.0, 1.2]], 0.22, 0.12);
    fg.translate(0, 0, -0.11);
    fg.computeBoundingBox();
    const b = fg.boundingBox!;
    finTex.repeat.set(1 / (b.max.x - b.min.x), 1 / (b.max.y - b.min.y));
    finTex.offset.set(-b.min.x / (b.max.x - b.min.x), -b.min.y / (b.max.y - b.min.y));
    const fin = new T.Mesh(fg, [
      new T.MeshStandardMaterial({ map: finTex, metalness: 0.2, roughness: 0.32 }),
      new T.MeshStandardMaterial({ color: 0xf4f3fa, metalness: 0.2, roughness: 0.32 }),
    ]);
    fin.position.x = -TS;
    plane.add(fin);
  }
  // gear
  const gear = new T.Group();
  {
    const wheel = new T.CylinderGeometry(0.6, 0.6, 0.45, 22);
    wheel.rotateX(Math.PI / 2);
    for (const z of [-3.6, 3.6]) {
      const st = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 2.2, 10), chrome);
      st.position.set(-1, -2.6, z);
      gear.add(st);
      for (const dz of [-0.32, 0.32]) {
        const wh = new T.Mesh(wheel, darkMat);
        wh.position.set(-1, -3.15, z + dz);
        gear.add(wh);
      }
    }
    const st = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.9, 10), chrome);
    st.position.set(13.6 + NS, -2.6, 0);
    gear.add(st);
    const nw = new T.CylinderGeometry(0.42, 0.42, 0.3, 18).rotateX(Math.PI / 2);
    for (const dz of [-0.2, 0.2]) {
      const wh = new T.Mesh(nw, darkMat);
      wh.position.set(13.6 + NS, -3.33, dz);
      gear.add(wh);
    }
    plane.add(gear);
    const fair = new T.Mesh(new T.SphereGeometry(1, 40, 20), wingMat);
    fair.scale.set(8.5, 1.05, 2.3);
    fair.position.set(-1.4, -1.55, 0);
    plane.add(fair);
  }
  plane.traverse((m) => {
    if ((m as T.Mesh).isMesh) m.castShadow = true;
  });
  // plane lights
  const glowTex = ctex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,.5)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  const mkGlow = (hexc: number, size: number, pos: V3t) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: hexc, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    s.scale.set(size, size, 1);
    s.position.set(...pos);
    plane.add(s);
    return s;
  };
  mkGlow(0xff3030, 2.4, [-9.3, 0.1, -17.2]);
  mkGlow(0x30ff70, 2.4, [-9.3, 0.1, 17.2]);
  const strobes = [mkGlow(0xffffff, 4, [-9.5, 0.1, -17.3]), mkGlow(0xffffff, 4, [-9.5, 0.1, 17.3]), mkGlow(0xffffff, 3, [-22.2, 0.9, 0])];
  const beacons = [mkGlow(0xff2020, 2.6, [0, 2.1, 0]), mkGlow(0xff2020, 2.6, [0, -2.1, 0])];
  const landing = [mkGlow(0xfff4dc, 5, [2.6, -1.4, 2.2]), mkGlow(0xfff4dc, 5, [2.6, -1.4, -2.2])];
  // r147 legacy spot (decay 1.2 over 700 units) ≈ a constant-falloff light inside its range
  const lspot = new T.SpotLight(0xfff0d8, 6, 700, 0.32, 0.6, 0);
  lspot.position.set(3, -1.6, 0);
  lspot.target.position.set(80, -6, 0);
  plane.add(lspot, lspot.target);

  /* ----------------------------- cargo: ULDs on the apron, loader, cargo door */
  const uldTex = ctex(256, 256, (g, w, h) => {
    g.fillStyle = "#5b2aa0";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.08)";
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 6, h);
    g.fillStyle = "#ffd728";
    g.fillRect(0, h - 22, w, 10);
    drawLogo(g, w / 2, h * 0.44, 0.22, 0.22);
  });
  const uldShape = new T.Shape();
  (
    [
      [0, 0], [1.56, 0], [1.56, 1.63], [-0.44, 1.63], [-0.44, 0.8], [0, 0.4],
    ] as [number, number][]
  ).forEach((q, i) => (i ? uldShape.lineTo(q[0], q[1]) : uldShape.moveTo(q[0], q[1])));
  const uldGeo = new T.ExtrudeGeometry(uldShape, { depth: 1.53, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  uldGeo.translate(-0.56, 0, -0.765);
  const uldMats = [
    new T.MeshStandardMaterial({ map: uldTex, roughness: 0.5, metalness: 0.35 }),
    new T.MeshStandardMaterial({ color: 0xb9b6c4, roughness: 0.4, metalness: 0.7 }),
  ];
  const mkULD = () => {
    const m = new T.Mesh(uldGeo, uldMats);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  {
    const dolly = new T.MeshStandardMaterial({ color: 0x2a2833, roughness: 0.7, metalness: 0.3 });
    const dollyGeo = new T.BoxGeometry(2.2, 0.4, 2.2);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 9; i++) {
        const u = mkULD();
        u.position.set(640 + i * 7.2, 0.55, -246 - r * 9);
        u.rotation.y = Math.PI / 2;
        scene.add(u);
        const d = new T.Mesh(dollyGeo, dolly);
        d.position.set(640 + i * 7.2, 0.2, -246 - r * 9);
        d.receiveShadow = true;
        scene.add(d);
      }
    const tug = new T.Mesh(new T.BoxGeometry(3.2, 1.6, 1.9), new T.MeshStandardMaterial({ color: 0xffd728, roughness: 0.5 }));
    tug.position.set(628, 0.8, -246);
    tug.castShadow = true;
    scene.add(tug);
  }
  const fusSeg = (r: number, t0: number, tl: number, mat: T.MeshStandardMaterial) => {
    const g = new T.CylinderGeometry(r, r, 3.6, 20, 1, true, t0, tl);
    g.rotateZ(Math.PI / 2);
    mat.side = T.DoubleSide;
    return new T.Mesh(g, mat);
  };
  const D_T0 = Math.PI - Math.asin(1.3 / 2);
  const D_T1 = Math.PI + Math.asin(0.7 / 2);
  const doorHole = fusSeg(2.012, D_T0, D_T1 - D_T0, new T.MeshStandardMaterial({ color: 0x0e0b16, roughness: 1 }));
  doorHole.position.x = 11.3;
  plane.add(doorHole);
  doorHole.visible = false;
  const DOOR = new T.Group();
  const hz = -Math.sqrt(4 - 1.3 * 1.3);
  DOOR.position.set(11.3, 1.3, hz);
  plane.add(DOOR);
  const doorPanel = fusSeg(2.03, D_T0, D_T1 - D_T0, new T.MeshStandardMaterial({ color: 0xf3f2fa, metalness: 0.2, roughness: 0.32 }));
  doorPanel.position.set(0, -1.3, -hz);
  DOOR.add(doorPanel);
  const LOADER = new T.Group();
  LOADER.position.set(11.3, -0.42, -4.4);
  plane.add(LOADER);
  {
    const y = new T.MeshStandardMaterial({ color: 0xffd728, roughness: 0.5, metalness: 0.2 });
    const dk = new T.MeshStandardMaterial({ color: 0x2a2833, roughness: 0.7 });
    LOADER.add(new T.Mesh(new T.BoxGeometry(4.2, 0.3, 4.2), y));
    const base = new T.Mesh(new T.BoxGeometry(4.6, 0.6, 5), dk);
    base.position.y = -3.0;
    LOADER.add(base);
    const armGeo = new T.BoxGeometry(0.18, 3.6, 0.18);
    for (const s of [-1, 1])
      for (const rx of [0.55, -0.55]) {
        const a = new T.Mesh(armGeo, dk);
        a.position.set(s * 1.6, -1.5, 0);
        a.rotation.x = rx;
        LOADER.add(a);
      }
    LOADER.traverse((m) => {
      if ((m as T.Mesh).isMesh) m.castShadow = true;
    });
    LOADER.visible = false;
  }
  const ULDOUT = mkULD();
  ULDOUT.scale.setScalar(0.78);
  ULDOUT.position.set(11.3, -0.27, -0.9);
  ULDOUT.rotation.y = -Math.PI / 2;
  plane.add(ULDOUT);
  ULDOUT.visible = false;

  /* ------------------------------------------------------------ cockpit */
  const ck = new T.Group();
  ck.position.x = NS;
  plane.add(ck);
  const EYE = new T.Vector3(15.15 + NS, 0.55, 0);
  const ckMat = new T.MeshStandardMaterial({ color: 0x221c30, roughness: 0.85, metalness: 0.1 });
  const ckDark = new T.MeshStandardMaterial({ color: 0x14111c, roughness: 0.95 });
  const ckLight = new T.MeshStandardMaterial({ color: 0x3a3350, roughness: 0.7, metalness: 0.15 });
  const box = (s: V3t, p: V3t, m: T.Material, r?: V3t) => {
    const mesh = new T.Mesh(new T.BoxGeometry(...s), m);
    mesh.position.set(...p);
    if (r) mesh.rotation.set(...r);
    ck.add(mesh);
    return mesh;
  };
  box([0.32, 0.06, 2.5], [16.08, 0.405, 0], ckDark);
  box([0.05, 0.05, 2.5], [15.93, 0.41, 0], ckLight);
  box([0.06, 0.7, 2.7], [16.22, 0.05, 0], ckMat, [0, 0, -0.16]);
  box([0.6, 0.06, 2.7], [16.0, -0.3, 0], ckMat);
  box([0.06, 0.07, 0.9], [15.95, 0.43, 0], ckLight);
  const frameMat = new T.MeshStandardMaterial({ color: 0x2a2438, roughness: 0.35, metalness: 0.6 });
  const slim = (a: V3t, b: V3t, r: number) => {
    const A = new T.Vector3(...a);
    const B = new T.Vector3(...b);
    const m = new T.Mesh(new T.CylinderGeometry(r, r, A.distanceTo(B), 12), frameMat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    ck.add(m);
    return m;
  };
  slim([16.16, 0.45, -0.9], [15.86, 1.08, -0.74], 0.018);
  slim([16.16, 0.45, 0.9], [15.86, 1.08, 0.74], 0.018);
  {
    const arc = new T.Mesh(new T.TorusGeometry(6, 0.016, 8, 80, 0.29), frameMat);
    arc.rotation.set(0, Math.PI / 2, 0);
    arc.position.set(15.86, 1.08 - 6, 0);
    arc.rotateZ(Math.PI / 2 - 0.145);
    ck.add(arc);
  }
  box([1.3, 0.06, 3.2], [15.15, 1.2, 0], ckDark);
  box([1.6, 1.6, 0.06], [15.2, 0.3, -1.6], ckDark);
  box([1.6, 1.6, 0.06], [15.2, 0.3, 1.6], ckDark);
  {
    const gt = ctex(256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(0.42, "rgba(255,255,255,0)");
      gr.addColorStop(0.5, "rgba(255,255,255,.55)");
      gr.addColorStop(0.56, "rgba(255,255,255,0)");
      gr.addColorStop(0.7, "rgba(255,255,255,.18)");
      gr.addColorStop(0.74, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    const glass = new T.Mesh(
      new T.PlaneGeometry(2.1, 0.66),
      new T.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0.07, depthWrite: false, blending: T.AdditiveBlending, fog: false }),
    );
    glass.position.set(16.02, 0.76, 0);
    glass.rotation.set(0, -Math.PI / 2, 0);
    glass.rotateX(0.44);
    ck.add(glass);
  }
  box([0.4, 0.06, 0.5], [16.0, 0.46, -1.6], ckMat);
  box([0.4, 0.06, 0.5], [16.0, 0.46, 1.6], ckMat);
  box([1.2, 0.1, 0.4], [15.4, -0.1, -1.25], ckMat);
  box([1.2, 0.1, 0.4], [15.4, -0.1, 1.25], ckMat);
  box([0.7, 0.35, 0.42], [15.55, -0.28, 0], ckMat);
  for (const z of [-0.08, 0.08]) {
    box([0.03, 0.22, 0.04], [15.55, -0.02, z], ckLight, [0, 0, 0.3]);
    box([0.06, 0.05, 0.09], [15.5, 0.09, z], chrome);
  }
  for (const z of [-1.18, 1.18]) {
    box([0.12, 0.03, 0.12], [15.5, -0.035, z], ckLight);
    const sk = new T.Mesh(new T.CylinderGeometry(0.022, 0.03, 0.16, 12), ckDark);
    sk.position.set(15.5, 0.05, z);
    sk.rotation.z = 0.2;
    ck.add(sk);
    const gr = new T.Mesh(new T.SphereGeometry(0.035, 12, 10), ckDark);
    gr.scale.set(1, 1.4, 1);
    gr.position.set(15.48, 0.14, z);
    ck.add(gr);
  }
  {
    const btnI = new T.InstancedMesh(new T.BoxGeometry(0.008, 0.008, 0.012), new T.MeshBasicMaterial({ color: 0x8a6a3a, toneMapped: false }), 90);
    const m = new T.Matrix4();
    let i = 0;
    for (let k = 0; k < 18; k++)
      for (let r = 0; r < 2; r++) {
        m.setPosition(15.92, 0.445, -0.4 + k * 0.047);
        btnI.setMatrixAt(i++, m);
      }
    for (let k = 0; k < 27; k++)
      for (let r = 0; r < 2; r++) {
        m.setPosition(15.45 + r * 0.08, 1.07 - r * 0.03, -0.6 + k * 0.046);
        btnI.setMatrixAt(i++, m);
      }
    ck.add(btnI);
  }
  // screens
  type Screen = { c: HTMLCanvasElement; g: CanvasRenderingContext2D; t: T.CanvasTexture };
  const mkScreen = (): Screen => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 440;
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    textures.add(t);
    return { c, g: c.getContext("2d")!, t };
  };
  const SC = { pfd: mkScreen(), nd: mkScreen(), st: mkScreen() };
  const scrMats = new Map<Screen, T.MeshBasicMaterial>();
  const bezelGeo = new T.PlaneGeometry(0.37, 0.32);
  const scrGeo = new T.PlaneGeometry(0.34, 0.29);
  const scr = (s: Screen, z: number) => {
    let mat = scrMats.get(s);
    if (!mat) {
      mat = new T.MeshBasicMaterial({ map: s.t, toneMapped: false });
      scrMats.set(s, mat);
    }
    const m = new T.Mesh(scrGeo, mat);
    m.position.set(16.185, 0.16, z);
    m.rotation.set(0, -Math.PI / 2, 0);
    m.rotateX(-0.16);
    ck.add(m);
    const b = new T.Mesh(bezelGeo, ckDark);
    b.position.set(16.19, 0.16, z);
    b.rotation.copy(m.rotation);
    ck.add(b);
  };
  scr(SC.pfd, -0.93);
  scr(SC.nd, -0.53);
  scr(SC.st, 0);
  scr(SC.nd, 0.53);
  scr(SC.pfd, 0.93);
  const ckLamp = new T.PointLight(0xffd6a8, 0.5, 3.2, 0);
  ckLamp.position.set(15.4, 0.95, 0);
  ck.add(ckLamp);
  const scrGlow = new T.PointLight(0x9d8cff, 0.35, 1.6, 0);
  scrGlow.position.set(15.9, 0.2, 0);
  ck.add(scrGlow);
  ck.traverse((m) => {
    if ((m as T.Mesh).isMesh) m.castShadow = m.receiveShadow = false;
  });

  /* ------------------------------------------------------------ palette */
  // golden hour: one palette for the whole flight [top, mid, low, glow, horizon-sun]
  const PAL = ["#3f6fae", "#e8b08a", "#8a7a66", "#ffad6a", "#ffc184"].map((h) => new T.Color(h));
  const pal = (k: number) => PAL[k - 1].clone();

  /* -------------------------------------------------------- instruments */
  const WP: [number, number][] = [
    [90, 370],
    [180, 300],
    [260, 318],
    [350, 220],
    [440, 120],
  ];
  const deg = 180 / Math.PI;
  function drawScreens(p: number, F: ReturnType<typeof flight>, act: number) {
    {
      const g = SC.pfd.g;
      g.save();
      g.fillStyle = "#07040f";
      g.fillRect(0, 0, 512, 440);
      g.beginPath();
      g.rect(110, 40, 292, 300);
      g.clip();
      g.translate(256, 190);
      g.rotate(-F.bank);
      g.translate(0, F.pitch * deg * 6);
      g.fillStyle = "#4f7be0";
      g.fillRect(-400, -500, 800, 500);
      g.fillStyle = "#7a4a2a";
      g.fillRect(-400, 0, 800, 500);
      g.strokeStyle = "#fff";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-400, 0);
      g.lineTo(400, 0);
      g.stroke();
      g.lineWidth = 2;
      g.fillStyle = "#fff";
      g.font = `18px ${font}`;
      for (let k = -30; k <= 30; k += 5) {
        if (!k) continue;
        const y = -k * 6;
        const w = k % 10 ? 30 : 60;
        g.beginPath();
        g.moveTo(-w, y);
        g.lineTo(w, y);
        g.stroke();
        if (!(k % 10)) g.fillText(String(Math.abs(k)), w + 8, y + 6);
      }
      g.restore();
      g.strokeStyle = "#ffd728";
      g.lineWidth = 7;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(170, 190);
      g.lineTo(225, 190);
      g.lineTo(235, 205);
      g.moveTo(342, 190);
      g.lineTo(287, 190);
      g.lineTo(277, 205);
      g.stroke();
      g.fillStyle = "#ffd728";
      g.fillRect(250, 184, 12, 12);
      const spd = Math.round(150 * ss(seg(p, 0.02, 0.18)) + 130 * ss(seg(p, 0.1, 0.32)) - 60 * ss(seg(p, 0.86, 1)));
      const alt = Math.round((at(FY, p) * 3.281) / 10) * 10;
      g.fillStyle = "#1a1530";
      g.fillRect(14, 40, 86, 300);
      g.fillRect(412, 40, 86, 300);
      g.strokeStyle = "#ffd728";
      g.lineWidth = 2;
      g.fillStyle = "#07040f";
      g.fillRect(10, 168, 96, 46);
      g.strokeRect(10, 168, 96, 46);
      g.fillRect(408, 168, 100, 46);
      g.strokeRect(408, 168, 100, 46);
      g.fillStyle = "#fff";
      g.font = `600 28px ${font}`;
      g.textAlign = "center";
      g.fillText(String(spd), 58, 202);
      g.font = `600 24px ${font}`;
      g.fillText(alt.toLocaleString("en-US"), 458, 201);
      g.font = `16px ${font}`;
      g.fillStyle = "#b9b0d6";
      g.fillText("KT", 58, 30);
      g.fillText("FT", 458, 30);
      g.fillText("HDG 090", 256, 380);
      g.fillText(p < 0.3 ? "TOGA" : "CLB · NAV", 256, 410);
      g.textAlign = "left";
      SC.pfd.t.needsUpdate = true;
    }
    {
      const g = SC.nd.g;
      g.fillStyle = "#07040f";
      g.fillRect(0, 0, 512, 440);
      g.strokeStyle = "#2e2152";
      g.lineWidth = 2;
      for (const r of [140, 280]) {
        g.beginPath();
        g.arc(256, 470, r, Math.PI * 1.08, Math.PI * 1.92);
        g.stroke();
      }
      g.fillStyle = "#b9b0d6";
      g.font = `18px ${font}`;
      g.fillText("ROUTE", 22, 34);
      g.textAlign = "right";
      g.fillText("GS " + Math.round(140 + 300 * ss(seg(p, 0.1, 0.45))), 490, 34);
      g.textAlign = "left";
      const times = [0.29, 0.45, 0.61, 0.77, 0.95];
      let k = 0;
      while (k < 3 && p > times[k + 1]) k++;
      const u = ss(seg(p, times[k], times[k + 1]));
      const A = WP[k];
      const Bp = WP[k + 1];
      const ax = lerp(A[0], Bp[0], u);
      const ay = lerp(A[1], Bp[1], u);
      g.setLineDash([8, 8]);
      g.strokeStyle = "#6b5aa0";
      g.lineWidth = 3;
      g.beginPath();
      WP.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = "#ffd728";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(WP[0][0], WP[0][1]);
      for (let i = 1; i <= k; i++) g.lineTo(WP[i][0], WP[i][1]);
      if (p > 0.29) g.lineTo(ax, ay);
      g.stroke();
      WP.forEach((q, i) => {
        const on = p >= times[i] - 0.004;
        g.fillStyle = on ? "#ffd728" : "#07040f";
        g.strokeStyle = on ? "#ffd728" : "#6b5aa0";
        g.lineWidth = 3;
        g.beginPath();
        if (i < 4) g.arc(q[0], q[1], 10, 0, 7);
        else
          for (let s = 0; s < 6; s++) {
            const a = (s * Math.PI) / 3;
            if (s) g.lineTo(q[0] + 13 * Math.cos(a), q[1] + 13 * Math.sin(a));
            else g.moveTo(q[0] + 13 * Math.cos(a), q[1] + 13 * Math.sin(a));
          }
        g.closePath();
        if (i < 4) g.fill();
        g.stroke();
        g.fillStyle = on ? "#ffd728" : "#b9b0d6";
        g.font = `18px ${font}`;
        g.fillText(i < 4 ? "0" + (i + 1) : "DOORSTEP", q[0] + (i < 4 ? 16 : -110), q[1] + (i < 4 ? 6 : -20));
      });
      if (p > 0.27) {
        g.save();
        g.translate(ax, ay);
        g.rotate(Math.atan2(Bp[1] - A[1], Bp[0] - A[0]) + Math.PI / 2);
        g.fillStyle = "#fff";
        g.beginPath();
        g.moveTo(0, -16);
        g.lineTo(11, 13);
        g.lineTo(0, 7);
        g.lineTo(-11, 13);
        g.closePath();
        g.fill();
        g.restore();
      }
      SC.nd.t.needsUpdate = true;
    }
    {
      const g = SC.st.g;
      g.fillStyle = "#0b0718";
      g.fillRect(0, 0, 512, 440);
      g.fillStyle = "#1c1238";
      g.fillRect(0, 0, 512, 62);
      drawLogo(g, 40, 31, 0.034, 0.034);
      g.fillStyle = "#f2f2ff";
      g.font = `600 22px ${font}`;
      g.textAlign = "left";
      g.fillText("Hexalog OMS", 64, 39);
      g.fillStyle = "#ffd728";
      g.font = `600 18px ${font}`;
      g.textAlign = "right";
      g.fillText("SZX → BOM", 490, 39);
      g.textAlign = "left";
      steps.slice(0, 4).forEach((stp, i) => {
        const [label, valueDone] = stp.oms;
        const value = i === 3 && p > ARRIVE ? "Arrived BOM ✓" : valueDone;
        const y = 96 + i * 82;
        const on = p >= STEPS[i][0] - 0.004;
        const cur = i === act && p > 0.27;
        if (cur) {
          g.fillStyle = "rgba(255,215,40,.12)";
          g.fillRect(16, y - 30, 480, 70);
        }
        g.fillStyle = on ? (cur ? "#ffd728" : "#8bd7a8") : "#3a2f5c";
        g.beginPath();
        g.arc(38, y, 9, 0, 7);
        g.fill();
        g.fillStyle = on ? "#f2f2ff" : "#6b5aa0";
        g.font = `600 22px ${font}`;
        g.fillText(label, 62, y + 2);
        g.fillStyle = on ? "#b9b0d6" : "#4a3d70";
        g.font = `18px ${font}`;
        g.fillText(on ? value : "Pending", 62, y + 28);
      });
      SC.st.t.needsUpdate = true;
    }
  }

  /* ------------------------------------------------------------- camera */
  const m4 = new T.Matrix4();
  const local = (x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(plane.matrixWorld);
  const UP = new T.Vector3(0, 1, 0);
  const WHITE = new T.Color(0xffffff);
  const up = new T.Vector3();
  let narrow = false;
  let lastMsg = -1;
  let tm: T.ToneMapping = renderer.toneMapping;

  const setOp = (el: HTMLElement | null, v: number) => {
    if (el) el.style.opacity = v.toFixed(3);
  };

  function render(p: number, time: number) {
    const F = flight(p);
    const ARRV = p >= ARRIVE;
    if (ARRV) {
      plane.position.set(700, 3.75, -200);
      plane.rotation.set(0, 0, 0);
    } else {
      plane.position.set(F.x, F.y, 0);
      plane.rotation.set(F.bank, 0, F.pitch, "YZX");
    }
    plane.updateMatrixWorld(true);
    {
      const op = ss(seg(p, 0.94, 0.965));
      DOOR.rotation.x = op * 1.75;
      doorHole.visible = op > 0.02;
      LOADER.visible = ARRV;
      apLights.visible = !ARRV;
      ULDOUT.visible = ARRV && op > 0.6;
      ULDOUT.position.z = lerp(-0.9, -4.4, ss(seg(p, 0.965, 0.99)));
      ULDOUT.position.y = -0.27;
    }
    gear.visible = p < 0.16 || ARRV;
    gear.scale.setScalar(ARRV ? 1 : 1 - ss(seg(p, 0.135, 0.16)) * 0.6);

    // palette (golden hour throughout; the tone curve changes after the climb)
    const PB = ss(seg(p, 0.17, 0.3));
    const wantTm = PB < 0.5 ? T.CustomToneMapping : T.ACESFilmicToneMapping;
    if (tm !== wantTm) {
      tm = wantTm;
      renderer.toneMapping = wantTm;
    }
    skyU.uTop.value.copy(PAL[0]);
    skyU.uHs.value.copy(PAL[4]);
    skyU.uMid.value.copy(PAL[1]);
    skyU.uLow.value.copy(PAL[2]);
    skyU.uGlow.value.copy(PAL[3]);
    skyU.uSunAmt.value = 1;
    const sunEl = lerp(0.07, 0.1, ss(seg(p, 0, 0.6)));
    {
      const az = lerp(Math.atan2(-1, -0.28), Math.atan2(1, 0.55), PB);
      skyU.uSun.value.set(Math.cos(az), sunEl, Math.sin(az)).normalize();
    }
    fog.color.copy(PAL[1]).lerp(PAL[2], 0.35);
    fog.density = lerp(0.000034, 0.000016, ss(seg(p, 0.2, 0.5)));
    sun.intensity = 2.6 * Math.PI;
    sun.color.copy(PAL[3]).lerp(WHITE, 0.35);
    sun.position.copy(plane.position).addScaledVector(skyU.uSun.value.clone().setY(Math.max(0.12, sunEl + 0.12)).normalize(), 300);
    sun.target.position.copy(plane.position);
    hemi.intensity = 0.7 * Math.PI;
    hemi.color.copy(PAL[0]).lerp(WHITE, 0.4);
    renderer.toneMappingExposure = 1.0;
    const cc = pal(2).lerp(PAL[3], 0.5).multiplyScalar(1.12);
    cloudMat.color.copy(cc);
    cloudMat.opacity = lerp(0.75, 0.55, ss(seg(p, 0.4, 0.8))) * ss(seg(p, 0.2, 0.29));
    farCloudMat.color.copy(PAL[3]).lerp(PAL[1], 0.4);
    farCloudMat.opacity = 0.8 * ss(seg(p, 0.2, 0.29));
    {
      const lit = pal(5).lerp(WHITE, 0.45).multiplyScalar(1.1);
      const shade = pal(2).lerp(PAL[0], 0.6).multiplyScalar(0.85);
      const op = 1 - ss(seg(p, 0.19, 0.27));
      for (const dk of decks) {
        const u = (dk.material as T.ShaderMaterial).uniforms;
        u.uLit.value.copy(lit);
        u.uShade.value.copy(shade);
        u.uHaze.value.copy(fog.color);
        u.uOp.value = op;
        dk.visible = op > 0.002;
      }
    }
    for (const f of fans) f.rotation.x = time * (p < 0.3 ? 9 : 0);
    if (p < 0.32) updateEnv(Math.round(p * 30));

    // lights blink
    const strobeOn = time % 1.2 < 0.08;
    for (const s of strobes) s.visible = strobeOn && !ARRV;
    const bc = time % 1.0 < 0.5;
    for (const s of beacons) s.material.opacity = ARRV ? 0 : bc ? 1 : 0.1;
    for (const s of landing) s.visible = p < 0.3;
    lspot.intensity = p < 0.3 ? 6 : 0;

    // camera: orbit at takeoff → fly into the cockpit → pilot's eye → apron
    const s = ss(seg(p, 0.15, 0.28));
    const eyeW = local(EYE.x, EYE.y, EYE.z);
    const fwdW = local(EYE.x + 100, EYE.y - 100 * Math.tan(narrow ? 0.06 : 0.02), EYE.z);
    up.set(0, 1, 0).applyQuaternion(plane.quaternion);
    const th = lerp(0.72, 2.55, ss(seg(p, 0, 0.15)));
    const rad = lerp(narrow ? 100 : 74, 50, ss(seg(p, 0.02, 0.15)));
    const hh = lerp(0, 13, ss(seg(p, 0.05, 0.16)));
    const camE = new T.Vector3(F.x + Math.cos(th) * rad, F.y - 1.4 + hh, Math.sin(th) * rad);
    const lookE = new T.Vector3(F.x + lerp(narrow ? -3 : -15, 10, ss(seg(p, 0, 0.13))), F.y + lerp(narrow ? 4 : 6, 1.5, ss(seg(p, 0, 0.1))), 0);
    let pos: T.Vector3;
    let look: T.Vector3;
    let u: T.Vector3;
    if (p < 0.15) {
      pos = camE;
      look = lookE;
      u = UP.clone();
    } else {
      const P1 = local(-4, 8, 32);
      const P2 = local(27 + NS, 3.5, 9);
      const q = 1 - s;
      pos = camE
        .clone()
        .multiplyScalar(q * q * q)
        .add(P1.multiplyScalar(3 * q * q * s))
        .add(P2.multiplyScalar(3 * q * s * s))
        .add(eyeW.clone().multiplyScalar(s * s * s));
      const nose = local(16.3 + NS, 0.8, 0);
      look = s < 0.7 ? lookE.clone().lerp(nose, ss(s / 0.7)) : nose.clone().lerp(fwdW, ss((s - 0.7) / 0.3));
      u = UP.clone().lerp(up, ss(s));
    }
    if (p >= 0.28) {
      pos = eyeW;
      look = fwdW;
      u = up;
    }
    if (ARRV) {
      const a = lerp(0.55, 0.85, ss(seg(p, ARRIVE, 1)));
      pos = new T.Vector3(711 + Math.sin(a) * 42, 7.5 + lerp(3, 0, ss(seg(p, ARRIVE, 0.98))), -200 - Math.cos(a) * 42);
      look = new T.Vector3(707, 4.6, -204);
      u = UP.clone();
    }
    camera.position.copy(pos);
    m4.lookAt(pos, look, u);
    camera.quaternion.setFromRotationMatrix(m4);
    const inside = !ARRV && (s > 0.82 || p >= 0.28);
    camera.near = inside ? 0.03 : 0.5;
    camera.fov = inside ? (narrow ? 78 : 62) : narrow ? 62 : 45;
    camera.updateProjectionMatrix();
    const cl = plane.worldToLocal(camera.position.clone());
    const gap = Math.hypot(cl.y, cl.z) - rFun(clamp(cl.x, -22, 22)) * 0.95 + (cl.x > 21.9 ? 9 : 0);
    ck.visible = !ARRV && (p >= 0.27 || (s > 0.5 && gap < 0));
    sky.position.copy(camera.position);
    const sc = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    apMat.uniforms.uScale.value = sc;
    {
      const cy = camera.position.y;
      for (const dk of decks) {
        dk.position.x = camera.position.x;
        dk.position.z = camera.position.z;
      }
      decks[0].renderOrder = cy > 1665 ? 1 : 2;
      decks[1].renderOrder = cy > 1665 ? 2 : 1;
    }

    // flash as the camera passes through the glass
    setOp(els.flash, s > 0.3 && s < 0.999 ? Math.exp(-Math.pow(gap / 0.8, 2)) * 0.85 : 0);

    // overlays
    const to = 1 - ss(seg(p, 0.06, 0.12));
    if (els.title) {
      els.title.style.opacity = to.toFixed(3);
      els.title.style.transform = `translateY(${(-40 * (1 - to)).toFixed(1)}px)`;
    }
    setOp(els.hint, 1 - ss(seg(p, 0, 0.035)));
    let act = 0;
    let best = -1;
    STEPS.forEach(([a0, b0], i) => {
      const inn = ss(seg(p, a0 - 0.01, a0 + 0.035));
      const out = i < 3 ? ss(seg(p, b0 - 0.035, b0)) : 0;
      const op = inn * (1 - out);
      if (op > best) {
        best = op;
        act = i;
      }
    });
    {
      const stp = steps[act];
      const t0 = STEPS[act][0];
      const rev = ss(seg(p, t0 - 0.005, t0 + 0.03));
      if (lastMsg !== act) {
        lastMsg = act;
        if (els.msgNum) els.msgNum.textContent = `MSG 0${act + 1}/04`;
        if (els.msgDur) els.msgDur.textContent = stp.duration.toUpperCase();
        if (els.msgBody) els.msgBody.textContent = stp.body;
        if (els.msgProof) els.msgProof.textContent = stp.proof;
      }
      if (els.msgTitle) els.msgTitle.textContent = stp.title.slice(0, Math.ceil(stp.title.length * rev)) + (rev < 1 ? "▍" : "");
      setOp(els.msgBody, ss(seg(rev, 0.6, 1)));
      if (els.msgProof?.parentElement) els.msgProof.parentElement.style.opacity = (stp.proof ? ss(seg(p, t0 + 0.03, t0 + 0.05)) : 0).toFixed(3);
      setOp(els.msg, ss(seg(p, 0.285, 0.31)) * (1 - ss(seg(p, 0.9, 0.915))));
      setOp(els.cut, clamp(1 - Math.abs(p - ARRIVE) / 0.009));
      if (els.arrival) {
        els.arrival.style.opacity = ss(seg(p, 0.95, 0.975)).toFixed(3);
        els.arrival.style.pointerEvents = p > 0.96 ? "auto" : "none";
        els.arrival.style.visibility = p > 0.945 ? "visible" : "hidden";
      }
    }
    if (ck.visible) drawScreens(p, F, act);
    renderer.render(scene, camera);
  }

  /* --------------------------------------------------------------- loop */
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = w / h < 0.9;
  };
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
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!visible) return;
    read();
    cur += (target - cur) * (1 - Math.pow(1 - 0.12, dt * 60));
    if (Math.abs(target - cur) < 1e-5) cur = target;
    render(frozen ?? cur, (now - t0) / 1000);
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
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    /* programs compile lazily on first render */
  }
  if (aborted()) fail();
  render(cur, 0);
  canvas.style.opacity = "1";
  raf = requestAnimationFrame((now) => {
    last = now;
    loop(now);
  });
  disposers.push(() => cancelAnimationFrame(raf));

  if (process.env.NODE_ENV !== "production") {
    const w = window as unknown as { __hxWay?: unknown };
    w.__hxWay = {
      render: (p: number) => {
        frozen = clamp(p);
        render(frozen, (performance.now() - t0) / 1000);
      },
      release: () => {
        frozen = null;
      },
    };
    disposers.push(() => {
      delete w.__hxWay;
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
    const geos = new Set<T.BufferGeometry>();
    const mats = new Set<T.Material>();
    scene.traverse((obj) => {
      const m = obj as T.Mesh;
      if (m.geometry) geos.add(m.geometry);
      if (m.material) for (const mm of Array.isArray(m.material) ? m.material : [m.material]) mats.add(mm);
      if ((obj as T.InstancedMesh).isInstancedMesh) (obj as T.InstancedMesh).dispose();
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    scene.clear();
    for (const el of [els.flash, els.title, els.hint, els.msg, els.cut, els.arrival]) {
      if (el) {
        el.style.opacity = "";
        el.style.transform = "";
      }
    }
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return { dispose };
}
