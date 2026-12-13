'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useMotion } from '@/lib/motion'

/* 3D simplex noise: Ashima Arts / Stefan Gustavson, MIT licence. */
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`

const vertex = /* glsl */ `
uniform float uTime; uniform float uAmp; uniform vec3 uPointer; uniform float uPull;
varying vec3 vNormal; varying vec3 vView; varying float vNoise;
${NOISE}
float field(vec3 p){
  float n = snoise(p * 1.35 + vec3(uTime * 0.22));
  n += 0.45 * snoise(p * 2.9 - vec3(uTime * 0.31));
  float d = distance(normalize(p), normalize(uPointer));
  return n * uAmp + uPull * smoothstep(0.9, 0.0, d);
}
void main(){
  vec3 p = position + normal * field(position);
  // Normal from neighbouring samples on the tangent plane.
  vec3 t = normalize(cross(normal, vec3(0.0, 1.0, 0.001)));
  vec3 b = normalize(cross(normal, t));
  float e = 0.01;
  vec3 pt = position + t * e; pt += normalize(pt) * field(pt);
  vec3 pb = position + b * e; pb += normalize(pb) * field(pb);
  vec3 n = normalize(cross(pt - p, pb - p));
  vNormal = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = normalize(-mv.xyz);
  vNoise = field(position);
  gl_Position = projectionMatrix * mv;
}`

const fragment = /* glsl */ `
uniform vec3 uLime;
varying vec3 vNormal; varying vec3 vView; varying float vNoise;
void main(){
  vec3 n = normalize(vNormal);
  float fres = pow(1.0 - max(dot(n, vView), 0.0), 2.6);
  vec3 l = normalize(vec3(0.4, 0.8, 0.6));
  float spec = pow(max(dot(reflect(-l, n), vView), 0.0), 48.0);
  float bands = 0.5 + 0.5 * sin(vNoise * 18.0);
  vec3 base = mix(vec3(0.02), vec3(0.11, 0.12, 0.08), bands * 0.6);
  vec3 col = base + uLime * fres * 1.1 + vec3(spec) * 0.9;
  gl_FragColor = vec4(col, 1.0);
}`

function Blob({ still }: { still: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const { viewport } = useThree()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.22 },
      uPull: { value: 0 },
      uPointer: { value: new THREE.Vector3(0, 0, 1) },
      uLime: { value: new THREE.Color('#d4ff2a') },
    }),
    [],
  )
  const pull = useRef(0)
  const pulse = useRef(0)

  useFrame((state, dt) => {
    const u = uniforms
    if (!still) u.uTime.value += dt
    // Pointer in world space on the sphere's front.
    const px = (state.pointer.x * viewport.width) / 2
    const py = (state.pointer.y * viewport.height) / 2
    u.uPointer.value.lerp(new THREE.Vector3(px, py, 1.2), 0.1)
    const near = Math.max(0, 1 - Math.hypot(px, py) / 2.4)
    pull.current += (near * 0.45 - pull.current) * 0.08
    pulse.current *= 0.94
    u.uPull.value = pull.current
    u.uAmp.value = 0.2 + pulse.current
    if (mesh.current && !still) mesh.current.rotation.y += dt * 0.12
  })

  return (
    <mesh ref={mesh} onPointerDown={() => (pulse.current = 0.45)}>
      <icosahedronGeometry args={[1.25, 96]} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  )
}

export default function LiquidMatter() {
  const { still } = useMotion()
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 4.3], fov: 42 }} gl={{ antialias: true }} className="touch-none">
      <color attach="background" args={['#000000']} />
      <Blob still={still} />
    </Canvas>
  )
}
