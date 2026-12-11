/**
 * Hexalog hi-fi asset kit — TypeScript port of the prototype's `hifi.js`
 * (procedural textures, container / truck / ship / crane models, Preetham sky
 * environment and the post stack with the custom grade pass).
 *
 * Only loaded through `scene.ts`, which is itself dynamically imported, so
 * none of this (or `three`) lands in the initial page bundle.
 */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/* ------------------------------------------------------------------ logo */

const LOGO: [string, [number, number][]][] = [
  ["#834DFB", [[207, 330], [501, 500], [501, 838], [207, 668]]],
  ["#4B2592", [[501, 500], [795, 330], [795, 668], [501, 838]]],
  [
    "#8F91FF",
    [[501, 160], [795, 330], [692, 389], [589, 330], [501, 381], [604, 440], [501, 500], [207, 330], [310, 271], [412, 330], [501, 279], [399, 219]],
  ],
];

export function drawLogo(g: CanvasRenderingContext2D, cx: number, cy: number, sx: number, sy: number) {
  for (const [c, P] of LOGO) {
    g.fillStyle = c;
    g.strokeStyle = c;
    g.lineWidth = 1;
    g.beginPath();
    P.forEach(([x, y], i) => {
      const px = cx + (x - 501) * sx;
      const py = cy + (y - 499) * sy;
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    });
    g.closePath();
    g.fill();
    g.stroke();
  }
}

/* ------------------------------------------------- Preetham sky (r147) */

/*
 * three r147's Sky shader, vendored verbatim (minus the output chunks, which
 * are no-ops when rendering into the PMREM target). r187's Sky dropped the
 * final gamma `pow`, changed the sun disc and added clouds, which made the
 * environment light noticeably darker/different from the prototype.
 */
const SKY_VERT = /* glsl */ `
uniform vec3 sunPosition;
uniform float rayleigh;
uniform float turbidity;
uniform float mieCoefficient;
uniform vec3 up;
varying vec3 vWorldPosition;
varying vec3 vSunDirection;
varying float vSunfade;
varying vec3 vBetaR;
varying vec3 vBetaM;
varying float vSunE;
const float e = 2.71828182845904523536028747135266249775724709369995957;
const float pi = 3.141592653589793238462643383279502884197169;
const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );
const float v = 4.0;
const vec3 K = vec3( 0.686, 0.678, 0.666 );
const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );
const float cutoffAngle = 1.6110731556870734;
const float steepness = 1.5;
const float EE = 1000.0;
float sunIntensity( float zenithAngleCos ) {
  zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
  return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
}
vec3 totalMie( float T ) {
  float c = ( 0.2 * T ) * 10E-18;
  return 0.434 * c * MieConst;
}
void main() {
  vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
  vWorldPosition = worldPosition.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  gl_Position.z = gl_Position.w;
  vSunDirection = normalize( sunPosition );
  vSunE = sunIntensity( dot( vSunDirection, up ) );
  vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );
  float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );
  vBetaR = totalRayleigh * rayleighCoefficient;
  vBetaM = totalMie( turbidity ) * mieCoefficient;
}`;

const SKY_FRAG = /* glsl */ `
varying vec3 vWorldPosition;
varying vec3 vSunDirection;
varying float vSunfade;
varying vec3 vBetaR;
varying vec3 vBetaM;
varying float vSunE;
uniform float mieDirectionalG;
uniform vec3 up;
const vec3 cameraPos = vec3( 0.0, 0.0, 0.0 );
const float pi = 3.141592653589793238462643383279502884197169;
const float n = 1.0003;
const float N = 2.545E25;
const float rayleighZenithLength = 8.4E3;
const float mieZenithLength = 1.25E3;
const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;
const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
const float ONE_OVER_FOURPI = 0.07957747154594767;
float rayleighPhase( float cosTheta ) {
  return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
}
float hgPhase( float cosTheta, float g ) {
  float g2 = pow( g, 2.0 );
  float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
  return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
}
void main() {
  vec3 direction = normalize( vWorldPosition - cameraPos );
  float zenithAngle = acos( max( 0.0, dot( up, direction ) ) );
  float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
  float sR = rayleighZenithLength * inverse;
  float sM = mieZenithLength * inverse;
  vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );
  float cosTheta = dot( direction, vSunDirection );
  float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
  vec3 betaRTheta = vBetaR * rPhase;
  float mPhase = hgPhase( cosTheta, mieDirectionalG );
  vec3 betaMTheta = vBetaM * mPhase;
  vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
  Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - dot( up, vSunDirection ), 5.0 ), 0.0, 1.0 ) );
  vec3 L0 = vec3( 0.1 ) * Fex;
  float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );
  L0 += ( vSunE * 19000.0 * Fex ) * sundisk;
  vec3 texColor = ( Lin + L0 ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );
  vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );
  gl_FragColor = vec4( retColor, 1.0 );
}`;

/* ------------------------------------------------------- grade shader */

const GRADE_VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const GRADE_FRAG = /* glsl */ `uniform sampler2D tDiffuse;uniform float uExp,uT,uVig,uGrain,uSat,uCA;uniform vec3 uLift,uGain;uniform vec2 uRes;varying vec2 vUv;
float a1(float x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 d=vUv-.5;vec3 c;c.r=texture2D(tDiffuse,vUv+d*uCA).r;c.g=texture2D(tDiffuse,vUv).g;c.b=texture2D(tDiffuse,vUv-d*uCA).b;c*=uExp;
float m=max(max(c.r,c.g),max(c.b,1e-4));c=mix(aces(c),c*(a1(m)/m),.6);c=srgb(c);c=c*uGain+uLift*(1.-c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
c*=mix(1.,smoothstep(.9,.25,length(d*vec2(1.,.8))),uVig);c+=(h(vUv*uRes+fract(uT)*91.7)-.5)*uGrain;gl_FragColor=vec4(c,1.);}`;

export type GradeOptions = {
  uExp?: number;
  uVig?: number;
  uGrain?: number;
  uSat?: number;
  uCA?: number;
  uLift?: [number, number, number];
  uGain?: [number, number, number];
};

export type Post = {
  render: (time: number) => void;
  setSize: (w: number, h: number, pixelRatio: number) => void;
  dispose: () => void;
};

/* ---------------------------------------------------------------- kit */

/**
 * Builds the kit. Every texture created through it is tracked so the scene can
 * dispose them all; `font` is the resolved Geist font-family list used for the
 * text painted into canvas textures.
 */
export function createHifi(font: string) {
  const T = THREE;
  const textures = new Set<THREE.Texture>();

  // Deterministic RNG shared by all procedural content (same seed and call
  // order as the prototype so the layout matches).
  let hs = 91;
  const r = () => (hs = (hs * 16807) % 2147483647) / 2147483647;

  const cv = (w: number, h: number, draw: Draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    return c;
  };
  const tex = (c: HTMLCanvasElement, srgb = true, rep?: [number, number]) => {
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (rep) t.repeat.set(rep[0], rep[1]);
    textures.add(t);
    return t;
  };
  const clone = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone();
    c.needsUpdate = true;
    c.repeat.set(rx, ry);
    textures.add(c);
    return c;
  };
  const normalFromHeight = (w: number, h: number, fn: (x: number, y: number) => number, k = 2) =>
    cv(w, h, (g) => {
      const im = g.createImageData(w, h);
      const H = (x: number, y: number) => fn(((x % w) + w) % w, ((y % h) + h) % h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = (H(x + 1, y) - H(x - 1, y)) * k;
          const dy = (H(x, y + 1) - H(x, y - 1)) * k;
          const l = Math.hypot(dx, dy, 1);
          const i = (y * w + x) * 4;
          im.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
          im.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
          im.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    });

  // corrugation: 4 trapezoid periods per tile
  const corrN = tex(
    normalFromHeight(
      256,
      8,
      (x) => {
        const u = (x % 64) / 64;
        return u < 0.18 ? 0 : u < 0.32 ? (u - 0.18) / 0.14 : u < 0.68 ? 1 : u < 0.82 ? 1 - (u - 0.68) / 0.14 : 0;
      },
      3.2,
    ),
    false,
  );
  // grime colour + roughness
  const grime = tex(
    cv(512, 256, (g, w, h) => {
      g.fillStyle = "#f2f0f4";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3500; i++) {
        g.fillStyle = `rgba(${(60 + r() * 40) | 0},${(50 + r() * 30) | 0},${(50 + r() * 30) | 0},${r() * 0.07})`;
        g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3);
      }
      for (let i = 0; i < 70; i++) {
        const x = r() * w;
        const len = 20 + r() * 90;
        const gr = g.createLinearGradient(0, 0, 0, len);
        gr.addColorStop(0, "rgba(70,55,60,.16)");
        gr.addColorStop(1, "rgba(70,55,60,0)");
        g.fillStyle = gr;
        g.fillRect(x, 0, 1 + r() * 3, len);
      }
      const b = g.createLinearGradient(0, h * 0.7, 0, h);
      b.addColorStop(0, "rgba(90,70,60,0)");
      b.addColorStop(1, "rgba(90,70,60,.28)");
      g.fillStyle = b;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(30,25,30,.35)";
      g.fillRect(0, 0, w, 6);
      g.fillRect(0, h - 6, w, 6);
    }),
  );
  const grimeR = tex(
    cv(256, 128, (g, w, h) => {
      g.fillStyle = "#8a8a8a";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) {
        const v = (110 + r() * 90) | 0;
        g.fillStyle = `rgba(${v},${v},${v},.35)`;
        g.fillRect(r() * w, r() * h, 2, 2);
      }
    }),
    false,
  );
  // generic noise normal (concrete / paint)
  const noiseN = tex(
    normalFromHeight(
      256,
      256,
      (() => {
        const a = new Float32Array(256 * 256);
        for (let i = 0; i < a.length; i++) a[i] = r();
        return (x: number, y: number) => a[y * 256 + x];
      })(),
      0.6,
    ),
    false,
  );
  // The prototype also painted an asphalt texture here that the scene never
  // uses. Skip the work but advance the RNG by the same number of calls
  // (26000×5 + 40×5) so everything after stays identical.
  for (let i = 0; i < 130200; i++) r();
  const concrete = tex(
    cv(512, 512, (g, w, h) => {
      g.fillStyle = "#a9a4ae";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 16000; i++) {
        const v = (130 + r() * 70) | 0;
        g.fillStyle = `rgba(${v},${v - 4},${v + 4},.35)`;
        g.fillRect(r() * w, r() * h, 2, 2);
      }
      g.strokeStyle = "rgba(60,55,65,.35)";
      g.lineWidth = 2;
      for (let x = 0; x <= w; x += 128) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, x);
        g.lineTo(w, x);
        g.stroke();
      }
    }),
  );
  // tileable water normals (integer frequencies)
  const waterN = (() => {
    const W = 256;
    const waves: [number, number, number, number][] = [];
    for (let i = 0; i < 22; i++) {
      const kx = Math.round((r() - 0.5) * 14);
      const ky = Math.round((r() - 0.5) * 14) || 1;
      waves.push([kx, ky, 1 / Math.hypot(kx, ky) ** 1.3, r() * 6.28]);
    }
    return tex(
      normalFromHeight(
        W,
        W,
        (x, y) => {
          let s = 0;
          for (const [kx, ky, a, ph] of waves) s += a * Math.sin((6.2832 * (kx * x + ky * y)) / W + ph);
          return s;
        },
        7,
      ),
      false,
    );
  })();

  /* --- materials */
  const paint = (c: THREE.ColorRepresentation, o: THREE.MeshPhysicalMaterialParameters = {}) =>
    new T.MeshPhysicalMaterial({ color: c, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
  const metal = (c: THREE.ColorRepresentation, rough = 0.35) =>
    new T.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: rough });
  const mat = (c: THREE.ColorRepresentation, rough = 0.7, m = 0.1, o: THREE.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: m, ...o });
  const glass = () =>
    new T.MeshPhysicalMaterial({ color: 0x10101a, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.8 });
  const contMats = (color: THREE.ColorRepresentation) => {
    const side = mat(color, 0.62, 0.38, {
      map: grime,
      normalMap: clone(corrN, 10, 1),
      roughnessMap: grimeR,
      normalScale: new T.Vector2(1.2, 1.2),
    });
    const end = mat(color, 0.62, 0.38, { map: grime, normalMap: clone(corrN, 2, 1), roughnessMap: grimeR });
    const top = mat(color, 0.7, 0.3, { map: grime, normalMap: clone(corrN, 10, 1) });
    return [end, end, top, top, side, side];
  };
  const contGeo = new T.BoxGeometry(12.19, 2.59, 2.44);

  const decal = (text?: string, id?: string) =>
    tex(
      cv(1024, 256, (g, w, h) => {
        drawLogo(g, w * 0.2, h * 0.5, 0.2, 0.2);
        g.fillStyle = "rgba(246,244,255,.96)";
        g.font = `bold 92px ${font}`;
        g.textBaseline = "middle";
        g.fillText(text || "HEXALOG", w * 0.29, h * 0.53);
        g.font = `600 22px ${font}`;
        g.fillStyle = "rgba(255,255,255,.88)";
        g.fillText(id || "HXLU 084213 4", w * 0.82, h * 0.14);
        g.fillText("45G1", w * 0.82, h * 0.25);
        g.font = `500 13px ${font}`;
        g.fillText("MAX GROSS 32,500 KG", w * 0.82, h * 0.86);
        g.fillText("TARE 3,750 KG", w * 0.82, h * 0.92);
      }),
    );

  // detailed hero container
  const container = (color: number = 0x8a36c4) => {
    const g = new T.Group();
    const body = new T.Mesh(contGeo, contMats(color));
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    const fr = mat(new T.Color(color).multiplyScalar(0.55), 0.55, 0.45);
    const L = 12.19;
    const H = 2.59;
    const W = 2.44;
    const bar = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material = fr) => {
      const b = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m);
      b.position.set(x, y, z);
      b.castShadow = true;
      g.add(b);
      return b;
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(0.17, H + 0.02, 0.17, sx * (L / 2 - 0.08), 0, sz * (W / 2 - 0.08));
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) bar(L, 0.16, 0.14, 0, sy * (H / 2 - 0.07), sz * (W / 2 - 0.06));
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) bar(0.14, 0.16, W, sx * (L / 2 - 0.06), sy * (H / 2 - 0.07), 0);
    const cast = mat(0x222026, 0.6, 0.5);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) bar(0.19, 0.13, 0.19, sx * (L / 2 - 0.09), sy * (H / 2 - 0.06), sz * (W / 2 - 0.09), cast);
    const rod = metal(0xb8b4c4, 0.3);
    for (const z of [-0.85, -0.35, 0.35, 0.85]) {
      const c = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, H - 0.3, 8), rod);
      c.position.set(-L / 2 - 0.03, 0, z);
      g.add(c);
      const hd = new T.Mesh(new T.BoxGeometry(0.04, 0.05, 0.22), rod);
      hd.position.set(-L / 2 - 0.05, -0.2, z + 0.1);
      g.add(hd);
    }
    bar(0.02, H - 0.25, 0.015, -L / 2 - 0.012, 0, 0, cast);
    const dt = decal();
    for (const sz of [-1, 1]) {
      const d = new T.Mesh(
        new T.PlaneGeometry(L * 0.96, H * 0.94),
        new T.MeshStandardMaterial({ map: dt, transparent: true, roughness: 0.5, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      d.position.z = sz * (W / 2 + 0.012);
      if (sz < 0) d.rotation.y = Math.PI;
      g.add(d);
    }
    return g;
  };

  // instanced container stack
  const PAL = ["#8a36c4", "#5b2aa0", "#e9c63a", "#8f91ff", "#6b7078", "#c9c3dc", "#2f5f96", "#9c3b3b", "#3f7a6a", "#d9d4e4"];
  const stack = (slots: [number, number, number][], colors: string[]) => {
    const I = new T.InstancedMesh(contGeo, contMats(0xffffff), slots.length);
    const m = new T.Matrix4();
    const c = new T.Color();
    slots.forEach((s, i) => {
      m.makeTranslation(s[0], s[1], s[2]);
      I.setMatrixAt(i, m);
      I.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)]).offsetHSL(0, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08));
    });
    I.castShadow = I.receiveShadow = true;
    return I;
  };

  /* --- wheel */
  const tireN = tex(normalFromHeight(128, 16, (x) => (x % 16 < 6 ? 1 : 0), 2), false);
  const wheel = (rad = 0.52, w = 0.32) => {
    const g = new T.Group();
    const prof = [
      [rad * 0.62, -w / 2],
      [rad * 0.9, -w / 2],
      [rad, -w * 0.38],
      [rad, w * 0.38],
      [rad * 0.9, w / 2],
      [rad * 0.62, w / 2],
    ].map((a) => new T.Vector2(a[0], a[1]));
    const tire = new T.Mesh(new T.LatheGeometry(prof, 40), mat(0x17151a, 0.9, 0, { normalMap: clone(tireN, 8, 1) }));
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);
    const rim = new T.Mesh(new T.CylinderGeometry(rad * 0.62, rad * 0.62, w * 0.7, 28), metal(0xc9c6d4, 0.25));
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    const hub = new T.Mesh(new T.CylinderGeometry(rad * 0.2, rad * 0.25, w * 0.85, 14), metal(0x8a8794, 0.35));
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    for (let i = 0; i < 8; i++) {
      const n = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, w * 0.9, 6), metal(0xe0dde8, 0.2));
      const a = (i / 8) * 6.283;
      n.position.set(Math.cos(a) * rad * 0.33, Math.sin(a) * rad * 0.33, 0);
      n.rotation.x = Math.PI / 2;
      g.add(n);
    }
    return g;
  };

  /* --- truck (forward +X, ground y=0) */
  const truck = () => {
    const g = new T.Group();
    const wheels: THREE.Group[] = [];
    const white = paint(0xf4f3f8);
    const purple = paint(0x6a2bb0, { metalness: 0.35 });
    const dark = mat(0x1c1a22, 0.6, 0.3);
    const chrome = metal(0xd8d5e2, 0.18);
    const glassM = glass();
    const add = <M extends THREE.Object3D>(m: M, p: [number, number, number], par: THREE.Object3D = g) => {
      m.position.set(...p);
      m.castShadow = m.receiveShadow = true;
      par.add(m);
      return m;
    };
    const shape = (pts: [number, number][]) => {
      const s = new T.Shape();
      pts.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])));
      return s;
    };
    const cg = new T.ExtrudeGeometry(
      shape([[5.0, 1.0], [7.42, 1.0], [7.46, 2.05], [7.32, 3.42], [7.05, 3.72], [5.0, 3.72]]),
      { depth: 2.34, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 5, curveSegments: 8 },
    );
    cg.translate(0, 0, -1.17);
    add(new T.Mesh(cg, white), [0, 0, 0]);
    const fg = new T.ExtrudeGeometry(shape([[5.15, 3.72], [6.9, 3.72], [6.6, 4.25], [5.15, 4.3]]), {
      depth: 2.2,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 4,
    });
    fg.translate(0, 0, -1.1);
    add(new T.Mesh(fg, white), [0, 0, 0]);
    const liv = tex(
      cv(1024, 512, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = "#6a2bb0";
        c.beginPath();
        c.moveTo(0, h * 0.72);
        c.bezierCurveTo(w * 0.4, h * 0.62, w * 0.7, h * 0.5, w, h * 0.42);
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
        c.fillStyle = "#ffd728";
        c.beginPath();
        c.moveTo(0, h * 0.69);
        c.bezierCurveTo(w * 0.4, h * 0.59, w * 0.7, h * 0.47, w, h * 0.39);
        c.lineTo(w, h * 0.42);
        c.bezierCurveTo(w * 0.7, h * 0.5, w * 0.4, h * 0.62, 0, h * 0.72);
        c.fill();
        drawLogo(c, w * 0.5, h * 0.3, 0.28, 0.28);
      }),
      true,
    );
    liv.wrapS = liv.wrapT = T.ClampToEdgeWrapping;
    for (const s of [-1, 1]) {
      const d = add(
        new T.Mesh(
          new T.PlaneGeometry(2.3, 2.6),
          new T.MeshPhysicalMaterial({ map: liv, transparent: true, clearcoat: 1, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }),
        ),
        [6.2, 2.35, s * 1.262],
      );
      if (s < 0) d.rotation.y = Math.PI;
      const sw = add(new T.Mesh(new T.PlaneGeometry(1.0, 0.9), glassM), [6.82, 3.0, s * 1.262]);
      if (s < 0) sw.rotation.y = Math.PI;
      add(new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.42), dark), [7.25, 3.15, s * 1.45]);
      add(new T.Mesh(new T.BoxGeometry(0.1, 0.62, 0.26), dark), [7.28, 2.82, s * 1.66]);
      add(new T.Mesh(new T.PlaneGeometry(0.22, 0.56), metal(0xdddde8, 0.05)), [7.22, 2.82, s * 1.66]).rotation.y = -Math.PI / 2;
      add(new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 1.4, 24), chrome), [3.9, 1.0, s * 0.98]).rotation.z = Math.PI / 2;
      for (const dx of [-0.45, 0.45]) add(new T.Mesh(new T.TorusGeometry(0.35, 0.02, 6, 24), dark), [3.9 + dx, 1.0, s * 0.98]).rotation.y = Math.PI / 2;
      add(new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2.6, 14), chrome), [4.95, 3.55, s * 1.08]);
      add(new T.Mesh(new T.BoxGeometry(2.0, 0.42, 0.06), purple), [3.1, 0.95, s * 1.24]);
      add(new T.Mesh(new T.BoxGeometry(0.5, 0.06, 0.25), dark), [6.4, 0.82, s * 1.32]);
    }
    const ws = add(new T.Mesh(new T.PlaneGeometry(2.3, 1.28), glassM), [7.39, 2.73, 0]);
    ws.rotation.set(0, Math.PI / 2, 0);
    ws.rotateX(-0.1);
    const grill = tex(
      cv(256, 128, (c, w, h) => {
        c.fillStyle = "#16141a";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#3a3842";
        for (let y = 8; y < h; y += 14) c.fillRect(6, y, w - 12, 6);
        drawLogo(c, w / 2, h * 0.22, 0.06, 0.06);
      }),
    );
    add(new T.Mesh(new T.PlaneGeometry(1.75, 0.9), mat(0xffffff, 0.4, 0.6, { map: grill })), [7.505, 1.62, 0]).rotation.y = Math.PI / 2;
    add(new T.Mesh(new T.BoxGeometry(0.32, 0.36, 2.52), dark), [7.5, 1.05, 0]);
    for (const s of [-1, 1])
      add(
        new T.Mesh(new T.BoxGeometry(0.06, 0.22, 0.5), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 2.2 })),
        [7.52, 1.42, s * 0.88],
      );
    for (let k = 0; k < 5; k++)
      add(
        new T.Mesh(new T.BoxGeometry(0.06, 0.05, 0.12), new T.MeshStandardMaterial({ color: 0xffb030, emissive: 0xffa020, emissiveIntensity: 2 })),
        [6.62, 4.27, -0.6 + k * 0.3],
      );
    add(new T.Mesh(new T.BoxGeometry(19.2, 0.26, 0.9), dark), [-2, 1.0, 0]);
    add(new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 0.12, 24), dark), [2.0, 1.25, 0]);
    // trailer skeleton
    for (const s of [-1, 1]) add(new T.Mesh(new T.BoxGeometry(13.2, 0.32, 0.16), dark), [-4.7, 1.32, s * 0.55]);
    for (let x = -11; x < 2; x += 1.1) add(new T.Mesh(new T.BoxGeometry(0.1, 0.14, 2.4), dark), [x, 1.42, 0]);
    for (const s of [-1, 1]) {
      add(new T.Mesh(new T.BoxGeometry(0.12, 1.1, 0.12), dark), [-0.2, 0.65, s * 0.8]);
      add(new T.Mesh(new T.BoxGeometry(0.3, 0.08, 0.3), dark), [-0.2, 0.08, s * 0.8]);
    }
    add(new T.Mesh(new T.BoxGeometry(0.12, 0.14, 2.44), mat(0x9c1c2c, 0.4, 0.2, { emissive: 0x400008 })), [-11.28, 1.05, 0]);
    add(new T.Mesh(new T.BoxGeometry(0.1, 0.12, 2.3), dark), [-11.2, 0.62, 0]);
    for (const s of [-1, 1])
      add(
        new T.Mesh(new T.BoxGeometry(0.08, 0.16, 0.3), new T.MeshStandardMaterial({ color: 0xff2030, emissive: 0xff1020, emissiveIntensity: 2 })),
        [-11.34, 1.05, s * 1.0],
      );
    const axles: [number, number[]][] = [
      [6.3, [1.04]],
      [2.65, [0.86, 1.18]],
      [1.3, [0.86, 1.18]],
      [-7.6, [0.86, 1.18]],
      [-8.9, [0.86, 1.18]],
      [-10.2, [0.86, 1.18]],
    ];
    for (const [x, zs] of axles)
      for (const z of zs)
        for (const s of [-1, 1]) {
          const w = wheel();
          w.position.set(x, 0.52, s * z);
          if (s < 0) w.rotation.y = Math.PI;
          g.add(w);
          wheels.push(w);
        }
    for (const s of [-1, 1]) {
      const mg = add(new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.42, 20, 1, true, 0, Math.PI), dark), [6.3, 0.6, s * 1.04]);
      mg.rotation.set(Math.PI / 2, 0, 0);
      dark.side = T.DoubleSide; // the prototype flips the shared dark material here
      add(new T.Mesh(new T.BoxGeometry(2.6, 0.08, 0.5), dark), [1.95, 1.12, s * 1.02]);
    }
    const cont = container(0x8a36c4);
    cont.position.set(-4.7, 2.77, 0);
    g.add(cont);
    g.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
    });
    return { g, wheels };
  };

  /* --- ship (forward +X, waterline y=0, hull x -80..80, beam 26, deck y 7) */
  const shipHullGeo = () => {
    const NX = 120;
    const NS = 26;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const half = (x: number) => {
      let f = 1;
      if (x > 38) f = Math.sqrt(Math.max(0, 1 - ((x - 38) / 42) ** 2.2));
      if (x < -66) f = 1 - ((-66 - x) / 14) ** 2 * 0.18;
      return 13 * f;
    };
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    for (let i = 0; i <= NX; i++) {
      const x = -80 + (160 * i) / NX;
      const w = half(x);
      const rise = x > 60 ? (x - 60) * 0.12 : 0;
      for (let j = 0; j <= NS; j++) {
        const t = j / NS;
        let y: number;
        let z: number;
        const keel = -9 + rise + (x < -70 ? (-70 - x) * 0.5 : 0);
        if (t < 0.35) {
          const a = t / 0.35;
          z = w * (a * 0.75);
          y = keel;
        } else if (t < 0.55) {
          const a = (t - 0.35) / 0.2;
          const ang = -Math.PI / 2 + (a * Math.PI) / 2;
          z = w * 0.75 + Math.cos(ang) * w * 0.25;
          y = keel + (Math.sin(ang) + 1) * w * 0.25;
        } else {
          const a = (t - 0.55) / 0.45;
          z = w * (1 + a * 0.04 * (x > 30 ? (x - 30) / 50 : 0));
          y = lerp(keel + w * 0.25, 7 + (x > 55 ? (x - 55) * 0.08 : 0), a);
        }
        pos.push(x, y, z);
        uv.push(i / NX, (y + 9) / 18);
      }
    }
    const row = NS + 1;
    for (let i = 0; i < NX; i++)
      for (let j = 0; j < NS; j++) {
        const a = i * row + j;
        const b = a + row;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const g2 = g.clone();
    g2.scale(1, 1, -1);
    const ix = g2.index!.array;
    for (let k = 0; k < ix.length; k += 3) {
      const t = ix[k];
      ix[k] = ix[k + 1];
      ix[k + 1] = t;
    }
    g2.computeVertexNormals();
    return { g, g2, half };
  };
  const hullTex = () =>
    tex(
      cv(4096, 512, (c, w, h) => {
        const Y = (y: number) => h - ((y + 9) / 18) * h;
        c.fillStyle = "#2a1660";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#7a1e2c";
        c.fillRect(0, Y(-0.2), w, h);
        c.fillStyle = "#f4f3f8";
        c.fillRect(0, Y(0.35), w, Y(-0.2) - Y(0.35));
        for (let i = 0; i < 500; i++) {
          c.fillStyle = `rgba(0,0,0,${r() * 0.06})`;
          c.fillRect(r() * w, r() * Y(0.4), 2 + r() * 30, 1 + r() * 2);
        }
        c.strokeStyle = "rgba(255,255,255,.05)";
        for (let x = 0; x < w; x += 64) {
          c.beginPath();
          c.moveTo(x, 0);
          c.lineTo(x, Y(0.35));
          c.stroke();
        }
        const X = (x: number) => ((x + 80) / 160) * w;
        drawLogo(c, X(28), Y(4.8), 0.16, 0.16);
        c.fillStyle = "#f6f4ff";
        c.font = `bold 120px ${font}`;
        c.textBaseline = "middle";
        c.fillText("HEXALOG", X(31), Y(4.6));
        c.font = `600 34px ${font}`;
        c.fillStyle = "#f4f3f8";
        c.textAlign = "center";
        for (let m = 2; m <= 12; m += 2) {
          c.fillText(m + "M", X(76), Y(-m * 0.55 - 0.3));
          c.fillText(m + "M", X(-77), Y(-m * 0.55 - 0.3));
        }
      }),
      true,
      [1, 1],
    );
  const ship = () => {
    const g = new T.Group();
    const { g: hg, g2: hg2, half } = shipHullGeo();
    const ht = hullTex();
    ht.wrapS = ht.wrapT = T.ClampToEdgeWrapping;
    const hm = mat(0xffffff, 0.55, 0.25, {
      map: ht,
      normalMap: clone(noiseN, 8, 2),
      normalScale: new T.Vector2(0.15, 0.15),
      side: T.DoubleSide,
    });
    for (const geo of [hg, hg2]) {
      const m = new T.Mesh(geo, hm);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    const ds = new T.Shape();
    for (let i = 0; i <= 60; i++) {
      const x = -80 + (160 * i) / 60;
      if (i) ds.lineTo(x, half(x));
      else ds.moveTo(x, half(x));
    }
    for (let i = 60; i >= 0; i--) {
      const x = -80 + (160 * i) / 60;
      ds.lineTo(x, -half(x));
    }
    const deck = new T.Mesh(new T.ShapeGeometry(ds), mat(0x55525c, 0.85, 0.2, { normalMap: clone(noiseN, 20, 20) }));
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = 6.98;
    deck.receiveShadow = true;
    g.add(deck);
    const rail = mat(0xd9d6e2, 0.5, 0.4);
    for (const s of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const x = -78 + (150 * i) / 40;
        pts.push(new T.Vector3(x, 8.1, s * half(x) * 0.99));
      }
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, 0.05, 5), rail));
    }
    const bays = [-42, -29.4, -16.8, -4.2, 8.4, 21, 33.6, 46.2];
    const rows = [-11.25, -8.75, -6.25, -3.75, -1.25, 1.25, 3.75, 6.25, 8.75, 11.25];
    const slots: [number, number, number][] = [];
    for (const bx of bays)
      for (const z of rows) {
        if (Math.abs(z) + 1.3 > half(bx + 6)) continue;
        const t = bx > 40 ? 3 + Math.floor(r() * 2) : 4 + Math.floor(r() * 3);
        for (let k = 0; k < t; k++) slots.push([bx, 7 + 1.3 + k * 2.6, z]);
      }
    g.add(stack(slots, PAL));
    const lash = mat(0x8a8794, 0.5, 0.6);
    // (the prototype emitted each lashing bar twice at the same spot; once is enough)
    for (const bx of bays.slice(1))
      for (let k = 0; k < 3; k++) {
          const b = new T.Mesh(new T.BoxGeometry(0.25, 0.25, 24), lash);
          b.position.set(bx - 6.3, 7.4 + k * 2.4, 0);
          g.add(b);
        }
    // superstructure
    const wt = tex(
      cv(512, 512, (c, w, h) => {
        c.fillStyle = "#ecebf2";
        c.fillRect(0, 0, w, h);
        for (let y = 20; y < h; y += 46)
          for (let x = 16; x < w; x += 34) {
            c.fillStyle = r() < 0.55 ? "#ffd99a" : "#2a2840";
            c.fillRect(x, y, 22, 18);
          }
      }),
    );
    const win = () => mat(0xffffff, 0.55, 0.1, { map: wt, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.25 });
    const plain = () => mat(0xecebf2, 0.6);
    const sup = new T.Mesh(new T.BoxGeometry(11, 21, 22), [win(), plain(), plain(), plain(), win(), win()]);
    sup.position.set(-57, 17.5, 0);
    sup.castShadow = sup.receiveShadow = true;
    g.add(sup);
    const br = new T.Mesh(new T.BoxGeometry(10, 3.6, 24), mat(0xf2f1f6, 0.5));
    br.position.set(-56.5, 29.8, 0);
    br.castShadow = true;
    g.add(br);
    const bw = new T.Mesh(new T.BoxGeometry(5, 0.35, 34), mat(0xf2f1f6, 0.5));
    bw.position.set(-54.5, 28.1, 0);
    g.add(bw);
    const gl = new T.Mesh(new T.PlaneGeometry(23.4, 2.1), glass());
    gl.position.set(-51.48, 30.05, 0);
    gl.rotation.y = Math.PI / 2;
    gl.rotateX(-0.12);
    g.add(gl);
    for (const s of [-1, 1]) {
      const sg = new T.Mesh(new T.PlaneGeometry(9.4, 2.0), glass());
      sg.position.set(-56.5, 30.05, s * 12.01);
      if (s < 0) sg.rotation.y = Math.PI;
      g.add(sg);
    }
    const roofP = new T.Mesh(new T.BoxGeometry(11, 0.4, 25), mat(0xdedce6, 0.6));
    roofP.position.set(-56.5, 31.8, 0);
    g.add(roofP);
    const mast = new T.Mesh(new T.CylinderGeometry(0.18, 0.25, 9, 10), mat(0xf2f1f6, 0.5));
    mast.position.set(-56, 36.5, 0);
    g.add(mast);
    const radar = new T.Mesh(new T.BoxGeometry(0.25, 0.25, 5), mat(0x333038, 0.5));
    radar.position.set(-56, 38.6, 0);
    g.add(radar);
    const fun = new T.Group();
    fun.position.set(-67, 31, 0);
    g.add(fun);
    const ft = tex(
      cv(256, 256, (c, w, h) => {
        c.fillStyle = "#6a2bb0";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#1a1424";
        c.fillRect(0, 0, w, 34);
        drawLogo(c, w / 2, h * 0.55, 0.22, 0.22);
      }),
    );
    const fm = new T.Mesh(new T.BoxGeometry(7, 12, 6), [
      paint(0x6a2bb0),
      paint(0x6a2bb0),
      mat(0x1a1424, 0.7),
      mat(0x1a1424, 0.7),
      paint(0xffffff, { map: ft }),
      paint(0xffffff, { map: ft }),
    ]);
    fm.castShadow = true;
    fun.add(fm);
    const lb = new T.Mesh(new T.CapsuleGeometry(1.3, 5, 6, 12), mat(0xff7a1a, 0.5));
    lb.rotation.z = Math.PI / 2;
    lb.position.set(-60, 24, 12.6);
    g.add(lb);
    const fore = new T.Mesh(new T.BoxGeometry(6, 3, 14), mat(0xecebf2, 0.6));
    fore.position.set(66, 8.5, 0);
    g.add(fore);
    const fm2 = new T.Mesh(new T.CylinderGeometry(0.15, 0.2, 10, 8), mat(0xf2f1f6, 0.5));
    fm2.position.set(70, 14, 0);
    g.add(fm2);
    g.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
    });
    return { g };
  };

  /* --- STS quay crane */
  const crane = () => {
    const g = new T.Group();
    const y = mat(0xf0c22e, 0.45, 0.35);
    const dk = mat(0x2a2830, 0.6, 0.4);
    const wh = mat(0xf2f1f6, 0.5, 0.2);
    const box = (s: [number, number, number], p: [number, number, number], m: THREE.Material = y) => {
      const b = new T.Mesh(new T.BoxGeometry(...s), m);
      b.position.set(...p);
      b.castShadow = b.receiveShadow = true;
      g.add(b);
      return b;
    };
    const up = new T.Vector3(0, 1, 0);
    const strut = (a: [number, number, number], b: [number, number, number], rad = 0.18, m: THREE.Material = y) => {
      const A = new T.Vector3(...a);
      const B = new T.Vector3(...b);
      const c = new T.Mesh(new T.CylinderGeometry(rad, rad, A.distanceTo(B), 6), m);
      c.position.copy(A).add(B).multiplyScalar(0.5);
      c.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize());
      c.castShadow = true;
      g.add(c);
      return c;
    };
    const stripe = tex(
      cv(64, 256, (c, w, h) => {
        c.fillStyle = "#f0c22e";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#1a1820";
        for (let i = -4; i < 12; i++) {
          c.beginPath();
          c.moveTo(0, i * 32);
          c.lineTo(w, i * 32 + 32);
          c.lineTo(w, i * 32 + 48);
          c.lineTo(0, i * 32 + 16);
          c.fill();
        }
      }),
    );
    const stripeM = mat(0xffffff, 0.5, 0.3, { map: stripe });
    for (const x of [-9, 9])
      for (const z of [0, -16]) {
        box([1.4, 44, 1.4], [x, 22, z]);
        box([1.6, 4, 1.6], [x, 2, z], stripeM);
        box([2.6, 1.2, 3], [x, 0.6, z], dk);
      }
    for (const z of [0, -16]) {
      box([19.4, 1.6, 1.6], [0, 44, z]);
      box([19.4, 1.2, 1.2], [0, 20, z]);
      strut([-9, 20, z], [9, 44, z], 0.3);
      strut([9, 20, z], [-9, 44, z], 0.3);
    }
    for (const x of [-9, 9]) {
      box([1.2, 1.2, 16], [x, 44, -8]);
      box([1, 1, 16], [x, 20, -8]);
      strut([x, 20, 0], [x, 44, -16], 0.25);
    }
    for (const x of [-5, 5]) {
      box([1.1, 1.4, 78], [x, 46, 12]);
      box([0.7, 0.7, 78], [x, 49, 12]);
    }
    for (let z = -26; z < 50; z += 6) {
      strut([-5, 46, z], [-5, 49, z + 6], 0.12);
      strut([5, 46, z], [5, 49, z + 6], 0.12);
      strut([-5, 46, z], [5, 46, z], 0.1);
    }
    box([12, 5, 9], [0, 49, -12], wh);
    box([5, 3, 4], [0, 44.5, 20], dk);
    for (const x of [-5, 5]) {
      strut([x, 49, -16], [x, 62, -6], 0.35);
      strut([x, 62, -6], [x, 49, 30], 0.15);
      strut([x, 62, -6], [x, 49, 48], 0.12);
    }
    box([11, 1, 1], [0, 62, -6]);
    const lt = new T.Mesh(new T.SphereGeometry(0.3, 8, 6), new T.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 3 }));
    lt.position.set(0, 63, -6);
    g.add(lt);
    return g;
  };

  /* --- sky environment (Preetham, r147 shader) -> PMREM */
  const skyEnv = (renderer: THREE.WebGLRenderer, p: { elev: number; az: number; turb: number }) => {
    const material = new T.ShaderMaterial({
      name: "SkyShaderR147",
      uniforms: {
        turbidity: { value: p.turb },
        rayleigh: { value: 2 },
        mieCoefficient: { value: 0.005 },
        mieDirectionalG: { value: 0.85 },
        sunPosition: { value: new T.Vector3() },
        up: { value: new T.Vector3(0, 1, 0) },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: T.BackSide,
      depthWrite: false,
    });
    const sky = new T.Mesh(new T.BoxGeometry(1, 1, 1), material);
    sky.scale.setScalar(45000);
    const phi = T.MathUtils.degToRad(90 - p.elev);
    const th = T.MathUtils.degToRad(p.az);
    material.uniforms.sunPosition.value.setFromSphericalCoords(1, phi, th);
    const pm = new T.PMREMGenerator(renderer);
    const sc = new T.Scene();
    sc.add(sky);
    const env = pm.fromScene(sc).texture;
    pm.dispose();
    sky.geometry.dispose();
    material.dispose();
    return env;
  };

  /* --- post stack: bloom, grade (tone map, vignette, grain, CA), SMAA */
  const post = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    o: { bloom: number; bloomT: number; grade: GradeOptions; smaa: boolean },
  ): Post => {
    const comp = new EffectComposer(renderer, new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType }));
    const renderPass = new RenderPass(scene, camera);
    comp.addPass(renderPass);
    const bloom = new UnrealBloomPass(new T.Vector2(256, 256), o.bloom, 0.6, o.bloomT);
    // r147's bloom used 8-bit targets, so highlights were clamped to 1.0 before
    // blurring; r187 uses HalfFloat and blooms HDR highlights far harder (a
    // milky haze over the whole map). Restore the 8-bit behaviour.
    for (const rt of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical])
      rt.texture.type = T.UnsignedByteType;
    comp.addPass(bloom);
    const grade = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        uExp: { value: 1 },
        uT: { value: 0 },
        uVig: { value: 0.35 },
        uGrain: { value: 0.035 },
        uSat: { value: 1.06 },
        uCA: { value: 0.0012 },
        uLift: { value: new T.Vector3(0.01, 0.005, 0.025) },
        uGain: { value: new T.Vector3(1.0, 0.99, 1.02) },
        uRes: { value: new T.Vector2(1, 1) },
      },
      vertexShader: GRADE_VERT,
      fragmentShader: GRADE_FRAG,
    });
    comp.addPass(grade);
    for (const [k, v] of Object.entries(o.grade)) {
      const u = grade.uniforms[k];
      if (Array.isArray(v)) (u.value as THREE.Vector3).set(v[0], v[1], v[2]);
      else u.value = v;
    }
    // The grade pass already tone-maps and encodes to sRGB itself, so there is
    // deliberately no OutputPass (it would double-encode).
    const smaa = o.smaa ? new SMAAPass() : null;
    if (smaa) comp.addPass(smaa);
    return {
      render: (t) => {
        grade.uniforms.uT.value = t || 0;
        comp.render();
      },
      setSize: (w, h, pr) => {
        comp.setPixelRatio(pr);
        comp.setSize(w, h);
        (grade.uniforms.uRes.value as THREE.Vector2).set(w * pr, h * pr);
      },
      dispose: () => {
        renderPass.dispose();
        bloom.dispose();
        grade.dispose();
        smaa?.dispose();
        comp.renderTarget1.dispose();
        comp.renderTarget2.dispose();
        comp.dispose();
      },
    };
  };

  return {
    r,
    cv,
    tex,
    clone,
    textures,
    noiseN,
    waterN,
    corrN,
    concrete,
    decal,
    wheel,
    paint,
    mat,
    glass,
    container,
    stack,
    PAL,
    truck,
    ship,
    crane,
    skyEnv,
    post,
  };
}

export type Hifi = ReturnType<typeof createHifi>;
