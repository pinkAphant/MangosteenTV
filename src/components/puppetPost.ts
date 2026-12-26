import * as THREE from 'three'

// Cheap lo-fi lens for the puppet picture: soft shallow depth of field, depth haze toward the
// set's fog color, and a small bloom on lamps and glow props.
// The scene renders into an MSAA HalfFloat target with a depth texture; one composite pass writes
// the result (linear) into the caller's target, or to the screen with tone mapping (gallery).

export interface PostParams {
  /** Camera-to-subject distance, world units. */
  focus: number
  /** Depth-of-field strength. */
  dof: number
  /** Max haze mix toward `hazeColor` for the farthest pixels. */
  haze: number
  hazeColor: THREE.Color
  /** Additive bloom strength. */
  bloom: number
}

/** The one look: gentle soft background blur, light haze, small bloom. */
export const POST_LOOK = { dof: 1, haze: 0.2, bloom: 0.22 }

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`

const BRIGHT_FRAG = `
uniform sampler2D tColor; uniform vec2 px; uniform float threshold; uniform float knee; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tColor, vUv + vec2(-px.x, -px.y)).rgb + texture2D(tColor, vUv + vec2(px.x, -px.y)).rgb
         + texture2D(tColor, vUv + vec2(-px.x, px.y)).rgb + texture2D(tColor, vUv + vec2(px.x, px.y)).rgb;
  c *= .25;
  float l = dot(c, vec3(.2126, .7152, .0722));
  gl_FragColor = vec4(c * smoothstep(threshold, threshold + knee, l), 1.);
}`

const BLUR_FRAG = `
uniform sampler2D tColor; uniform vec2 dir; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tColor, vUv).rgb * .227;
  c += (texture2D(tColor, vUv + dir * 1.385).rgb + texture2D(tColor, vUv - dir * 1.385).rgb) * .316;
  c += (texture2D(tColor, vUv + dir * 3.231).rgb + texture2D(tColor, vUv - dir * 3.231).rgb) * .07;
  gl_FragColor = vec4(c, 1.);
}`

const COMPOSITE_FRAG = `
uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tBloom;
uniform vec2 px; uniform float pxScale; uniform float near; uniform float far;
uniform float focus; uniform float dof; uniform float haze; uniform vec3 hazeColor;
uniform float bloom;
varying vec2 vUv;
float linZ(float d){ return near * far / (far - d * (far - near)); }
// Circle of confusion in pixels. Puppets within ~12% of the focus distance stay razor sharp;
// the near side blurs at half rate so the floor lip in front of the cast never smears.
float coc(float z){
  float r = (z - focus) / z;
  r = r > 0. ? r : min(-r, 1.) * .5;
  return clamp((r - .12) * 6.5 * dof, 0., 3.2) * pxScale;
}
void main(){
  vec2 uv = vUv;
  float z = linZ(texture2D(tDepth, uv).x);
  float r0 = coc(z);
  vec3 col = texture2D(tColor, uv).rgb;
  if (r0 > .35) {
    vec3 acc = col; float wsum = 1.;
    for (int i = 0; i < 12; i++) {
      float fi = float(i);
      float a = fi * 2.39996 + 0.7;
      vec2 o = vec2(cos(a), sin(a)) * sqrt((fi + .5) / 12.) * r0 * px;
      vec2 tuv = uv + o;
      // Sharp foreground taps (the cast) don't leak into the soft background around them.
      float w = clamp(coc(linZ(texture2D(tDepth, tuv).x)) / r0, 0., 1.);
      acc += texture2D(tColor, tuv).rgb * w; wsum += w;
    }
    col = acc / wsum;
  }
  col = mix(col, hazeColor, haze * smoothstep(focus + 1.2, focus + 15., z));
  col += texture2D(tBloom, uv).rgb * bloom;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export interface Post {
  /** Renders `scene` through the lens into `out` (null = screen, using the renderer's current viewport). */
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, out: THREE.WebGLRenderTarget | null, p: PostParams): void
  setSize(w: number, h: number): void
  dispose(): void
}

export function createPost(width: number, height: number): Post {
  const depth = new THREE.DepthTexture(width, height)
  const sceneRT = new THREE.WebGLRenderTarget(width, height, {
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    generateMipmaps: false,
    depthBuffer: true,
    depthTexture: depth,
    type: THREE.HalfFloatType,
    samples: 4,
  })
  sceneRT.texture.colorSpace = THREE.LinearSRGBColorSpace
  const small = () => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, type: THREE.HalfFloatType })
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace
    return rt
  }
  const bloomA = small()
  const bloomB = small()

  const bright = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: BRIGHT_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tColor: { value: sceneRT.texture }, px: { value: new THREE.Vector2() }, threshold: { value: 1.6 }, knee: { value: 0.8 } },
  })
  const blur = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tColor: { value: null as THREE.Texture | null }, dir: { value: new THREE.Vector2() } },
  })
  const composite = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: COMPOSITE_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      tColor: { value: sceneRT.texture }, tDepth: { value: depth }, tBloom: { value: bloomA.texture },
      px: { value: new THREE.Vector2() }, pxScale: { value: 1 }, near: { value: 0.1 }, far: { value: 60 },
      focus: { value: 5 }, dof: { value: 1 }, haze: { value: 0 }, hazeColor: { value: new THREE.Color() },
      bloom: { value: 0 },
    },
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composite)
  quad.frustumCulled = false
  const quadScene = new THREE.Scene()
  quadScene.add(quad)
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  let bw = 1
  let bh = 1

  const pass = (gl: THREE.WebGLRenderer, m: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
    quad.material = m
    gl.setRenderTarget(target)
    gl.render(quadScene, quadCam)
  }

  const post: Post = {
    setSize(w, h) {
      sceneRT.setSize(w, h)
      bw = Math.max(1, Math.round(w / 4))
      bh = Math.max(1, Math.round(h / 4))
      bloomA.setSize(bw, bh)
      bloomB.setSize(bw, bh)
      bright.uniforms.px.value.set(1 / w, 1 / h)
      composite.uniforms.px.value.set(1 / w, 1 / h)
      composite.uniforms.pxScale.value = h / 480
    },
    render(gl, scene, camera, out, p) {
      const prevTarget = gl.getRenderTarget()
      const prevAuto = gl.autoClear
      gl.autoClear = false
      gl.setRenderTarget(sceneRT)
      gl.clear()
      gl.render(scene, camera)
      if (p.bloom > 0) {
        pass(gl, bright, bloomA)
        blur.uniforms.tColor.value = bloomA.texture
        blur.uniforms.dir.value.set(1.4 / bw, 0)
        pass(gl, blur, bloomB)
        blur.uniforms.tColor.value = bloomB.texture
        blur.uniforms.dir.value.set(0, 1.4 / bh)
        pass(gl, blur, bloomA)
      }
      const u = composite.uniforms
      u.near.value = camera.near
      u.far.value = camera.far
      u.focus.value = p.focus
      u.dof.value = p.dof
      u.haze.value = p.haze
      u.hazeColor.value.copy(p.hazeColor)
      u.bloom.value = p.bloom
      pass(gl, composite, out)
      gl.autoClear = prevAuto
      gl.setRenderTarget(prevTarget)
    },
    dispose() {
      sceneRT.dispose()
      depth.dispose()
      bloomA.dispose()
      bloomB.dispose()
      bright.dispose()
      blur.dispose()
      composite.dispose()
      quad.geometry.dispose()
    },
  }
  post.setSize(width, height)
  return post
}
