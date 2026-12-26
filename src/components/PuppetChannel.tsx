import { useMemo, useRef } from 'react'
import type { ShaderMaterial } from 'three'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
import type { CableChannelSpec } from '../engine/interdimensionalCable'
import { H, W } from './puppetHud'
import { usePuppetPlayer } from './usePuppetPlayer'

const CRT_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`
const CRT_FRAG = `
uniform sampler2D map; uniform float time; varying vec2 vUv;
vec2 bend(vec2 uv){ uv = uv*2.-1.; vec2 o = abs(uv.yx)/vec2(9.,6.5); uv += uv*o*o; return uv*.5+.5; }
vec3 acesFilm(vec3 x){
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0., 1.);
}
void main(){
  vec2 uv = bend(vUv);
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){ gl_FragColor = vec4(0.,0.,0.,1.); return; }
  vec2 px = vec2(1./${W}.,1./${H}.);
  vec3 c = texture2D(map,uv).rgb*.7 + (texture2D(map,uv-vec2(px.x,0.)).rgb + texture2D(map,uv+vec2(px.x,0.)).rgb)*.15;
  c.r = mix(c.r, texture2D(map,uv+vec2(px.x*.6,0.)).r, .5);
  c.b = mix(c.b, texture2D(map,uv-vec2(px.x*.6,0.)).b, .5);
  // Tone-map linear HalfFloat FBO via ACES Filmic so bright sets & pastel puppets never clip
  c = acesFilm(c * 1.02);
  float row = fract(uv.y*${H}.);
  c *= 1. - .26*smoothstep(.5,1.,row);
  float col = mod(floor(uv.x*${W}.),3.);
  c *= .88 + .12*vec3(step(abs(col),.5), step(abs(col-1.),.5), step(abs(col-2.),.5));
  c *= mix(.58,1.,smoothstep(1.0,.32,length((uv-.5)*vec2(1.,.9))));
  c *= 1.01 + .004*sin(time*24.);
  c += .016*smoothstep(.92,1.,sin((uv.y - time*.08)*6.2831));
  gl_FragColor = vec4(c,1.);
  #include <colorspace_fragment>
}`

export function PuppetChannel({ placement, channel }: { placement: ScreenPlacement; channel: CableChannelSpec }) {
  // Plain objects only, no GPU resources: safe if React discards and rebuilds the memo.
  // The shader material below is declarative, so R3F disposes it; the player owns the render target.
  const uniforms = useMemo(() => ({ map: { value: null }, time: { value: 0 } }), [])
  const crt = useRef<ShaderMaterial>(null)
  usePuppetPlayer(channel, crt)

  // Fit an exact 4:3 picture inside whatever the glass currently is.
  const width = Math.min(placement.sizeX, (placement.sizeY * 4) / 3)
  const height = (width * 3) / 4

  return (
    <group>
      {/* The CRT shader bends the picture, so the quad itself stays flat. */}
      <mesh raycast={() => null}>
        <planeGeometry args={[width, height]} />
        <shaderMaterial ref={crt} uniforms={uniforms} vertexShader={CRT_VERT} fragmentShader={CRT_FRAG} toneMapped={false} />
      </mesh>
      <mesh
        position={[0, 0, 0.0004]}
        onPointerDown={(e) => {
          e.stopPropagation()
          if (e.button !== 0) return
          window.dispatchEvent(new Event('mango-playback'))
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <planeGeometry args={[placement.sizeX, placement.sizeY]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  )
}
