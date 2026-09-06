import * as THREE from '../vendor/three.module.js';

export function createPost(renderer, camera, mobile) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: true,
    samples: Math.min(renderer.capabilities.maxSamples, mobile ? 2 : 4)
  });
  const scene = new THREE.Scene();
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {tColor: {value: target.texture}, exposure: {value: 1.05}};
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec2 vUv;
      void main() {vUv=uv; gl_Position=vec4(position.xy,0.0,1.0);}`,
    fragmentShader: `
      precision highp float;
      uniform sampler2D tColor;
      uniform float exposure;
      varying vec2 vUv;
      vec3 film(vec3 x) {
        return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
      }
      void main() {
        // Atmosphere is evaluated in world space. No radial screen blur.
        vec3 c=film(texture2D(tColor,vUv).rgb*exposure);
        c*=1.-.055*smoothstep(.3,.82,distance(vUv,vec2(.5)));
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,
          step(vec3(.0031308),c));
        gl_FragColor=vec4(c,1.);
      }`
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  renderer.info.autoReset = false;
  return {
    uniforms, target,
    resize() {renderer.getDrawingBufferSize(size); target.setSize(size.x, size.y);},
    render(world) {
      renderer.info.reset();
      renderer.setRenderTarget(target);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, ortho);
    }
  };
}
