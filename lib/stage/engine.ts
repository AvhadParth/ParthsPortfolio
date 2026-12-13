import * as THREE from 'three'

/*
 * One set of project cards living in a 3D scene, re-arranged by scroll.
 *
 *   ribbon  hero: an endless strip of cards flowing along a curve, through the headline
 *   stack   index: a diagonal pile; filtered projects are pulled out flat in front
 *   strip   a concave band (cards on the inside of a cylinder), panned by scroll
 *   tunnel  about: rings of cards the camera flies through
 *
 * World units are CSS pixels at z = 0 (the camera distance is chosen so a 1px
 * plane at the origin covers one CSS pixel). Origin is the viewport centre, y up.
 */

export type Formation = 'ribbon' | 'stack' | 'strip' | 'tunnel'

export type CardSpec = { src: string; project: number; primary: boolean }

/** A scroll segment: hold one formation (with progress) or morph between two. */
export type Segment = {
  from: number
  to: number
  a: Formation
  b: Formation
  /** internal progress of a and b at the start / end of the segment */
  pa: [number, number]
  pb: [number, number]
}

type Pose = { p: THREE.Vector3; q: THREE.Quaternion; w: number; h: number; bend: number; alpha: number }

const AR = 452 / 768 // card texture aspect (h / w)
const TEX_ASPECT = 768 / 452

const newPose = (): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1, h: 1, bend: 0, alpha: 1 })
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const fract = (v: number) => v - Math.floor(v)
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const damp = (cur: number, target: number, k: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-k * dt))

const CARD_VERT = /* glsl */ `
  uniform vec2 uSize;
  uniform float uBend;
  varying vec2 vUv;
  varying float vDepth;
  varying float vFacing;
  void main() {
    vec3 p = position;
    if (abs(uBend) > 1e-6) {
      float a = p.x * uSize.x * uBend;
      p.x = sin(a) / uBend / uSize.x;
      p.z = (1.0 - cos(a)) / uBend;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 n = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    vDepth = -mv.z;
    vUv = uv;
    gl_Position = projectionMatrix * mv;
  }
`

const CARD_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReady;
  uniform vec2 uSize;
  uniform float uTexAspect;
  uniform float uAlpha;
  uniform float uHover;
  uniform vec3 uBg;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uFocus;
  uniform float uDof;
  varying vec2 vUv;
  varying float vDepth;
  varying float vFacing;

  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 q = (vUv - 0.5) * uSize;
    float radius = min(uSize.x, uSize.y) * 0.035 + 2.0;
    float d = sdRound(q, uSize * 0.5, radius);
    float edge = 1.0 - smoothstep(-0.75, 0.75, d);
    if (edge * uAlpha < 0.004) discard;

    // cover-fit the texture into the card, keeping the top of the page visible
    float planeAspect = uSize.x / uSize.y;
    vec2 uv = vUv;
    if (planeAspect < uTexAspect) uv.x = (uv.x - 0.5) * (planeAspect / uTexAspect) + 0.5;
    else uv.y = 1.0 - (1.0 - uv.y) * (uTexAspect / planeAspect);

    float bias = clamp(abs(vDepth - uFocus) / uFocus * uDof, 0.0, 4.0);
    vec3 col = texture(uMap, uv, bias).rgb;
    col = mix(uBg * 0.9 + 0.06, col, uReady);
    // a little shade on the backs and on cards turned away, so they still read as 3D
    if (!gl_FrontFacing) col *= 0.85;
    col *= mix(0.9, 1.0, vFacing);
    col += uHover * 0.05;
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    col = mix(col, uBg, fog * 0.9);
    gl_FragColor = vec4(col, edge * uAlpha);
    // textures are decoded to linear for blending; convert back for the screen
    #include <colorspace_fragment>
  }
`

const SHADOW_FRAG = /* glsl */ `
  uniform vec2 uSize;
  uniform float uAlpha;
  uniform float uStrength;
  varying vec2 vUv;
  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 q = (vUv - 0.5) * uSize;
    float blur = min(uSize.x, uSize.y) * 0.09 + 6.0;
    float d = sdRound(q, uSize * 0.5 - blur, blur);
    float a = 1.0 - smoothstep(-blur, blur, d);
    gl_FragColor = vec4(0.05, 0.05, 0.08, a * uAlpha * uStrength);
  }
`

const SHADOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

const TEXT_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uBlur;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    vec4 acc = vec4(0.0);
    for (int k = -4; k <= 4; k++) {
      float o = float(k) / 4.0 * uBlur;
      acc += texture(uMap, vUv + vec2(o, 0.0));
    }
    acc /= 9.0;
    gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-4), acc.a * uAlpha);
    #include <colorspace_fragment>
  }
`

type Card = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  spec: CardSpec
  stagger: number
  pull: number
  hover: number
  a: Pose
  b: Pose
}

export type StageOptions = {
  cards: CardSpec[]
  getScroll: () => number
  getVelocity: () => number
  onFrame?: (scroll: number) => void
}

export class CardStage {
  readonly canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(30, 1, 10, 20000)
  private cards: Card[] = []
  private text?: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private textY = 0
  private ray = new THREE.Raycaster()
  private ndc = new THREE.Vector2(9, 9)
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  private segments: Segment[] = []
  private curve?: THREE.CatmullRomCurve3
  private ribbonW = 120
  private ribbonLen = 1
  private flowPx = 0
  private raf = 0
  private last = 0
  private time = 0
  private opts: StageOptions
  private visible = true

  vw = 1
  vh = 1
  D = 1
  mobile = false
  still = false
  /** projects pulled out of the stack (null = none) */
  pulled: Set<number> | null = null
  hovered = -1
  /** last computed: index of the card at the centre of the strip */
  stripCenter = -1
  /** last computed: index of the ribbon card crossing the middle of the screen */
  ribbonCenter = -1
  current: { a: Formation; b: Formation; mix: number; pa: number; pb: number } = { a: 'ribbon', b: 'ribbon', mix: 0, pa: 0, pb: 0 }
  bg = new THREE.Color('#e8e1d4')
  shadowStrength = 1
  private paper = new THREE.Color('#e8e1d4')
  private night = new THREE.Color('#0b0c10')
  private brown = new THREE.Color('#3a2418')

  // scratch
  private X = new THREE.Vector3()
  private Y = new THREE.Vector3()
  private N = new THREE.Vector3()
  private T = new THREE.Vector3()
  private M = new THREE.Matrix4()
  private Qt = new THREE.Quaternion()
  private E = new THREE.Euler()
  private tmp = newPose()

  constructor(canvas: HTMLCanvasElement, opts: StageOptions) {
    this.canvas = canvas
    this.opts = opts
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    const geo = new THREE.PlaneGeometry(1, 1, 24, 1)
    const sgeo = new THREE.PlaneGeometry(1, 1)
    const loader = new THREE.TextureLoader()
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy()

    opts.cards.forEach((spec, i) => {
      const tex = new THREE.Texture()
      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex },
          uReady: { value: 0 },
          uSize: { value: new THREE.Vector2(100, 60) },
          uBend: { value: 0 },
          uTexAspect: { value: TEX_ASPECT },
          uAlpha: { value: 1 },
          uHover: { value: 0 },
          uBg: { value: this.bg },
          uFogNear: { value: 1000 },
          uFogFar: { value: 4000 },
          uFocus: { value: 1000 },
          uDof: { value: 1.2 },
        },
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.userData.index = i
      const smat = new THREE.ShaderMaterial({
        vertexShader: SHADOW_VERT,
        fragmentShader: SHADOW_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: { uSize: { value: new THREE.Vector2(100, 60) }, uAlpha: { value: 1 }, uStrength: { value: 0.22 } },
      })
      const shadow = new THREE.Mesh(sgeo, smat)
      this.scene.add(shadow, mesh)
      this.cards.push({ mesh, shadow, spec, stagger: ((i * 0.61803) % 1) * 0.5 + (i / opts.cards.length) * 0.5, pull: 0, hover: 0, a: newPose(), b: newPose() })

      loader.load(spec.src, (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = Math.min(4, maxAniso)
        t.generateMipmaps = true
        t.minFilter = THREE.LinearMipmapLinearFilter
        mat.uniforms.uMap.value = t
        const start = performance.now()
        const fade = () => {
          const k = clamp((performance.now() - start) / 600)
          mat.uniforms.uReady.value = k
          if (k < 1) requestAnimationFrame(fade)
        }
        fade()
      })
    })

    this.resize()
    this.raf = requestAnimationFrame(this.frame)
  }

  /* ---------- Public API ---------- */

  setSegments(s: Segment[]) {
    this.segments = s
  }

  /** Fog colour follows the page behind the canvas: paper → night → brown. */
  setTone(dark: number, brown: number) {
    this.bg.copy(this.paper).lerp(this.night, dark).lerp(this.brown, brown)
    this.shadowStrength = 1 - dark
  }

  setVisible(v: boolean) {
    this.visible = v
  }

  /** Draws the hero headline into the scene so cards can pass in front of and behind it. */
  setHeadline(draw: (ctx: CanvasRenderingContext2D, dpr: number) => { width: number; height: number }, y: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')!
    const { width, height } = draw(ctx, dpr)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.premultiplyAlpha = false
    if (!this.text) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: SHADOW_VERT,
        fragmentShader: TEXT_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: { uMap: { value: tex }, uBlur: { value: 0 }, uAlpha: { value: 1 } },
      })
      this.text = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
      this.scene.add(this.text)
    } else {
      this.text.material.uniforms.uMap.value.dispose()
      this.text.material.uniforms.uMap.value = tex
    }
    this.text.scale.set(width, height, 1)
    this.textY = y
  }

  setHeadlineFx(blur: number, alpha: number, shiftX: number) {
    if (!this.text) return
    this.text.material.uniforms.uBlur.value = blur
    this.text.material.uniforms.uAlpha.value = alpha
    this.text.position.set(shiftX, this.textY, 0)
    this.text.visible = alpha > 0.002
  }

  setPointer(clientX: number, clientY: number) {
    this.ndc.set((clientX / this.vw) * 2 - 1, -(clientY / this.vh) * 2 + 1)
    this.pointer.tx = this.ndc.x
    this.pointer.ty = this.ndc.y
  }

  clearPointer() {
    this.ndc.set(9, 9)
  }

  /** Card under the pointer (index into the card list), or -1. */
  pick(): number {
    if (!this.visible || this.ndc.x > 2) return -1
    this.ray.setFromCamera(this.ndc, this.camera)
    const hits = this.ray.intersectObjects(
      this.cards.filter((c) => c.mesh.visible && c.mesh.material.uniforms.uAlpha.value > 0.5).map((c) => c.mesh),
      false,
    )
    return hits.length ? (hits[0].object.userData.index as number) : -1
  }

  cardProject(i: number) {
    return this.cards[i]?.spec.project ?? -1
  }

  /** Where a card sits on screen (centre, size, rotation in degrees), for the open-project flight. */
  screenRect(i: number) {
    const c = this.cards[i]
    if (!c) return null
    const v = new THREE.Vector3()
    const pt = (x: number, y: number) => {
      v.set(x, y, 0).applyMatrix4(c.mesh.matrixWorld).project(this.camera)
      return { x: ((v.x + 1) / 2) * this.vw, y: ((1 - v.y) / 2) * this.vh }
    }
    const tl = pt(-0.5, 0.5)
    const tr = pt(0.5, 0.5)
    const bl = pt(-0.5, -0.5)
    const br = pt(0.5, -0.5)
    const w = Math.hypot(tr.x - tl.x, tr.y - tl.y)
    const h = Math.hypot(bl.x - tl.x, bl.y - tl.y)
    const rotation = (Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180) / Math.PI
    return { cx: (tl.x + tr.x + bl.x + br.x) / 4, cy: (tl.y + tr.y + bl.y + br.y) / 4, w, h, rotation }
  }

  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.vw = w
    this.vh = h
    this.mobile = w < 760
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.6 : 2))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.D = h / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    this.camera.position.set(0, 0, this.D)
    this.camera.near = 10
    this.camera.far = this.D * 12
    this.camera.updateProjectionMatrix()
    this.buildRibbon()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.cards.forEach((c) => {
      c.mesh.material.uniforms.uMap.value?.dispose?.()
      c.mesh.material.dispose()
      c.shadow.material.dispose()
    })
    this.text?.material.uniforms.uMap.value.dispose()
    this.text?.material.dispose()
    this.renderer.dispose()
  }

  /* ---------- Formations ---------- */

  private buildRibbon() {
    const w = this.vw
    const h = this.vh
    const D = this.D
    const pts = this.mobile
      ? [
          [-1.2, -0.48, 0.22],
          [-0.45, -0.38, 0.1],
          [0.2, -0.33, 0.0],
          [0.66, -0.16, -0.12],
          [0.72, 0.17, -0.3],
          [0.2, 0.32, -0.48],
          [-0.45, 0.38, -0.62],
          [-1.3, 0.44, -0.72],
        ]
      : [
          [-0.62, -0.95, 0.42],
          [-0.44, -0.46, 0.2],
          [-0.2, -0.16, -0.04],
          [0.1, -0.06, -0.16],
          [0.4, 0.0, -0.2],
          [0.7, 0.1, -0.14],
          [1.0, 0.24, -0.1],
        ]
    this.curve = new THREE.CatmullRomCurve3(
      pts.map(([x, y, z]) => new THREE.Vector3(x * w, y * h, z * D)),
      false,
      'centripetal',
    )
    this.ribbonLen = this.curve.getLength()
    this.ribbonW = this.mobile ? w * 0.46 : Math.min(w * 0.19, 300)
  }

  private ribbon(o: Pose, i: number) {
    const n = this.cards.length
    const gap = this.ribbonW * 1.06
    const loop = Math.max(n * gap, this.ribbonLen + gap * 2)
    const s = fract((i * gap + this.flowPx) / loop) * loop
    const curve = this.curve!
    const len = this.ribbonLen
    const u = clamp(s / len)
    curve.getPointAt(u, o.p)
    curve.getTangentAt(u, this.T)
    // cards waiting their turn queue up past the end of the curve, out of sight
    if (s > len) o.p.addScaledVector(this.T, s - len)
    this.X.copy(this.T).normalize()
    this.N.set(0, 0, 1)
    this.Y.crossVectors(this.N, this.X).normalize()
    this.N.crossVectors(this.X, this.Y).normalize()
    this.M.makeBasis(this.X, this.Y, this.N)
    o.q.setFromRotationMatrix(this.M)
    // a slow twist along the ribbon
    this.Qt.setFromAxisAngle(this.X, Math.sin(u * Math.PI * 2 + 0.6) * 0.35)
    o.q.premultiply(this.Qt)
    o.w = this.ribbonW
    o.h = this.ribbonW * AR
    o.bend = 0
    o.alpha = s > len ? 0 : clamp(Math.min(s, len - s) / 60)
  }

  private stack(o: Pose, i: number, p: number) {
    const n = this.cards.length
    const w = this.vw
    const h = this.vh
    const D = this.D
    const t = (i + 0.5) / n
    // one continuous diagonal pile
    let s = t
    s += p * 0.05 + Math.sin(this.time * 0.25 + i) * 0.002
    const A = this.mobile ? [-0.9, -0.3, 0.2] : [-0.34, -0.82, 0.28]
    const B = this.mobile ? [0.95, 0.06, -0.38] : [0.72, 0.68, -0.75]
    o.p.set(
      (A[0] + (B[0] - A[0]) * s) * w,
      (A[1] + (B[1] - A[1]) * s) * h + Math.sin(s * Math.PI) * 0.06 * h,
      (A[2] + (B[2] - A[2]) * s) * D,
    )
    this.E.set(0.32, -0.92, 0.42)
    o.q.setFromEuler(this.E)
    const cw = this.mobile ? w * 0.56 : Math.min(w * 0.25, 420)
    o.w = cw
    o.h = cw * AR
    o.bend = 0
    o.alpha = 1
  }

  private pulledPose(o: Pose, slot: number, count: number) {
    const w = this.vw
    const h = this.vh
    const cols = this.mobile ? 2 : count <= 2 ? count : count <= 6 ? 3 : 4
    const rows = Math.ceil(count / cols)
    const cw = this.mobile ? w * 0.44 : count <= 2 ? Math.min(w * 0.22, 340) : count <= 6 ? Math.min(w * 0.155, 250) : Math.min(w * 0.12, 190)
    const ch = cw * AR
    const gap = cw * 0.08
    const r = Math.floor(slot / cols)
    const inRow = r === rows - 1 ? count - r * cols : cols
    const c = slot % cols
    const cx = this.mobile ? 0 : -w * 0.13
    const cy = this.mobile ? -h * 0.12 : -h * 0.1
    o.p.set(
      cx + (c - (inRow - 1) / 2) * (cw + gap),
      cy - (r - (rows - 1) / 2) * (ch + gap),
      this.D * 0.08,
    )
    o.q.identity()
    o.w = cw
    o.h = ch
    o.bend = 0
    o.alpha = 1
  }

  private stripGeometry() {
    const w = this.vw
    const cw = this.mobile ? w * 0.62 : Math.min(w * 0.19, 340)
    const ch = this.mobile ? cw * 1.42 : cw * AR
    // a tight radius so the band visibly wraps around the viewer
    const R = this.mobile ? w * 0.5 : w * 0.38
    return { cw, ch, R, step: (cw * 1.06) / R }
  }

  private strip(o: Pose, i: number, p: number) {
    const n = this.cards.length
    const { cw, ch, R, step } = this.stripGeometry()
    // keep the band full from the first frame to the last
    const k = this.mobile ? 0 : Math.min(4, (n - 1) / 2)
    const c = k + p * (n - 1 - 2 * k)
    const a = (i - c) * step
    // the card arriving at the centre grows a little
    const near = 1 - clamp(Math.abs(a) / step)
    const grow = 1 + (this.mobile ? 0.04 : 0.1) * near * near * (3 - 2 * near)
    o.p.set(R * Math.sin(a), this.mobile ? -this.vh * 0.02 : -this.vh * 0.06, R * (1 - Math.cos(a)) + near * 20)
    o.q.setFromAxisAngle(this.Y.set(0, 1, 0), -a)
    o.w = cw * grow
    o.h = ch * grow
    o.bend = 1 / R
    o.alpha = clamp(((this.mobile ? 1.45 : 1.7) - Math.abs(a)) * 4)
  }

  private tunnelGeometry() {
    const m = this.mobile ? 5 : 6
    const r = this.mobile ? this.vw * 0.62 : Math.min(this.vw, this.vh) * 0.52
    const cw = ((Math.PI * 2 * r) / m) * 0.9
    const ch = cw * AR
    const gap = ch * 1.3
    const rings = Math.ceil(this.cards.length / m)
    return { m, r, cw, ch, gap, rings, travel: rings * gap + this.D * 1.15 }
  }

  private tunnel(o: Pose, i: number, p: number) {
    const { m, r, cw, ch, gap, travel } = this.tunnelGeometry()
    const ring = Math.floor(i / m)
    const j = i % m
    const z = -ring * gap - this.D * 0.1 + p * travel
    const dir = ring % 2 ? 1 : -1
    const th = (j / m) * Math.PI * 2 + ring * 0.52 + this.time * 0.05 * dir + p * 1.4 * dir
    o.p.set(r * Math.cos(th), r * Math.sin(th), z)
    this.X.set(-Math.sin(th), Math.cos(th), 0)
    this.N.set(-Math.cos(th), -Math.sin(th), 0)
    this.Y.crossVectors(this.N, this.X)
    this.M.makeBasis(this.X, this.Y, this.N)
    o.q.setFromRotationMatrix(this.M)
    o.w = cw
    o.h = ch
    o.bend = 1 / r
    o.alpha = clamp((this.D * 0.92 - z) / (this.D * 0.25))
  }

  private pose(o: Pose, f: Formation, i: number, p: number) {
    if (f === 'ribbon') this.ribbon(o, i)
    else if (f === 'stack') this.stack(o, i, p)
    else if (f === 'strip') this.strip(o, i, p)
    else this.tunnel(o, i, p)
    // filtered projects lift out of the pile
    if (f === 'stack' && this.pulled) {
      const c = this.cards[i]
      if (c.pull > 0.001) {
        const list = this.pulledList
        const slot = list.indexOf(i)
        if (slot >= 0) this.pulledPose(this.tmp, slot, list.length)
        else this.pulledPose(this.tmp, Math.max(0, list.length - 1), Math.max(1, list.length))
        this.mix(o, o, this.tmp, ease(c.pull), 0.12)
      }
    }
  }

  private pulledList: number[] = []

  private mix(out: Pose, a: Pose, b: Pose, m: number, swoop: number) {
    out.p.lerpVectors(a.p, b.p, m)
    out.p.z += Math.sin(m * Math.PI) * swoop * this.D
    out.q.slerpQuaternions(a.q, b.q, m)
    out.w = a.w + (b.w - a.w) * m
    out.h = a.h + (b.h - a.h) * m
    out.bend = a.bend + (b.bend - a.bend) * m
    out.alpha = a.alpha + (b.alpha - a.alpha) * m
  }

  /* ---------- Loop ---------- */

  private resolve(scroll: number) {
    const segs = this.segments
    if (!segs.length) return { a: 'ribbon' as Formation, b: 'ribbon' as Formation, mix: 0, pa: 0, pb: 0 }
    let seg = segs[segs.length - 1]
    for (const s of segs) {
      if (scroll < s.to) {
        seg = s
        break
      }
    }
    const t = clamp((scroll - seg.from) / Math.max(1, seg.to - seg.from))
    return {
      a: seg.a,
      b: seg.b,
      mix: seg.a === seg.b ? 0 : t,
      pa: seg.pa[0] + (seg.pa[1] - seg.pa[0]) * t,
      pb: seg.pb[0] + (seg.pb[1] - seg.pb[0]) * t,
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000)
    this.last = now
    const scroll = this.opts.getScroll()
    this.opts.onFrame?.(scroll)
    if (!this.visible || document.hidden) return

    if (!this.still) {
      this.time += dt
      const v = Math.abs(this.opts.getVelocity())
      this.flowPx += dt * (this.mobile ? 34 : 48) * (1 + Math.min(v, 60) * 0.2)
    }

    const st = this.resolve(scroll)
    this.current = st

    // pointer parallax
    this.pointer.x = damp(this.pointer.x, this.ndc.x > 2 ? 0 : this.pointer.tx, 3, dt)
    this.pointer.y = damp(this.pointer.y, this.ndc.x > 2 ? 0 : this.pointer.ty, 3, dt)
    const par = this.still ? 0 : this.mobile ? 0 : 1
    this.camera.position.set(this.pointer.x * 26 * par, this.pointer.y * 18 * par, this.D)
    this.camera.lookAt(0, 0, 0)

    // which cards are pulled out of the pile
    this.pulledList = this.pulled
      ? this.cards.map((c, i) => (c.spec.primary && this.pulled!.has(c.spec.project) ? i : -1)).filter((i) => i >= 0)
      : []

    const stackWeight = st.a === 'stack' ? 1 - st.mix : st.b === 'stack' ? st.mix : 0
    const n = this.cards.length
    let best = Infinity
    let bestRibbon = Infinity
    const ribbonOnly = st.a === 'ribbon' && st.mix === 0
    this.cards.forEach((c, i) => {
      c.pull = damp(c.pull, this.pulledList.includes(i) ? 1 : 0, 5, dt)
      c.hover = damp(c.hover, this.hovered === i ? 1 : 0, 10, dt)

      this.pose(c.a, st.a, i, st.pa)
      if (st.mix > 0) {
        this.pose(c.b, st.b, i, st.pb)
        const m = ease(clamp((st.mix - c.stagger * 0.4) / 0.6))
        this.mix(c.a, c.a, c.b, m, 0.16)
      }
      const o = c.a
      // hover: lift towards the viewer along the card's normal
      if (c.hover > 0.001) {
        this.N.set(0, 0, 1).applyQuaternion(o.q)
        o.p.addScaledVector(this.N, c.hover * 26)
        o.w *= 1 + c.hover * 0.04
        o.h *= 1 + c.hover * 0.04
      }
      const mesh = c.mesh
      mesh.position.copy(o.p)
      mesh.quaternion.copy(o.q)
      mesh.scale.set(o.w, o.h, 1)
      const u = mesh.material.uniforms
      u.uSize.value.set(o.w, o.h)
      u.uBend.value = o.bend
      u.uAlpha.value = o.alpha
      u.uHover.value = c.hover
      u.uFocus.value = this.D
      u.uFogNear.value = this.D * 1.2
      u.uFogFar.value = this.D * 3.4
      u.uDof.value = this.mobile ? 0.8 : 1.4
      mesh.visible = o.alpha > 0.003

      const s = c.shadow
      s.visible = mesh.visible && this.shadowStrength > 0.01 && o.bend === 0
      if (s.visible) {
        this.N.set(0, 0, 1).applyQuaternion(o.q)
        s.position.copy(o.p).addScaledVector(this.N, -3)
        s.position.y -= o.h * 0.07
        s.quaternion.copy(o.q)
        const pad = Math.min(o.w, o.h) * 0.18
        s.scale.set(o.w + pad, o.h + pad, 1)
        s.material.uniforms.uSize.value.set(o.w + pad, o.h + pad)
        s.material.uniforms.uAlpha.value = o.alpha
        s.material.uniforms.uStrength.value = 0.2 * this.shadowStrength * (1 + stackWeight * 0.4)
      }

      if (ribbonOnly && o.alpha > 0.5 && o.p.y < this.vh * 0.1) {
        const d = Math.abs(o.p.x)
        if (d < bestRibbon) {
          bestRibbon = d
          this.ribbonCenter = i
        }
      }
      // only visible cards: one behind the viewer also sits at x = 0
      if (st.a === 'strip' && st.mix === 0 && o.alpha > 0.5) {
        const d = Math.abs(o.p.x)
        if (d < best) {
          best = d
          this.stripCenter = i
        }
      }
    })
    if (!(st.a === 'strip' && st.mix === 0)) this.stripCenter = -1
    if (!ribbonOnly) this.ribbonCenter = -1
    void n

    this.renderer.render(this.scene, this.camera)
  }
}
