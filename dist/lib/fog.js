import * as THREE from '../vendor/three.module.js';

// Analytic integration of exponential height fog along the world-space ray.
// Stable for horizontal views, with no screen history, sprites, or edge samples.
export function installHeightFog() {
  THREE.ShaderChunk.fog_pars_vertex = `
    #ifdef USE_FOG
      varying vec3 vFogWorld;
    #endif`;
  THREE.ShaderChunk.fog_vertex = `
    #ifdef USE_FOG
      vec4 fogPosition=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        fogPosition=instanceMatrix*fogPosition;
      #endif
      vFogWorld=(modelMatrix*fogPosition).xyz;
    #endif`;
  THREE.ShaderChunk.fog_pars_fragment = `
    #ifdef USE_FOG
      uniform vec3 fogColor;
      uniform float fogDensity;
      varying vec3 vFogWorld;
    #endif`;
  THREE.ShaderChunk.fog_fragment = `
    #ifdef USE_FOG
      vec3 fogRay=vFogWorld-cameraPosition;
      float fogLength=length(fogRay);
      float heightDelta=clamp(fogRay.y*.055,-20.0,20.0);
      float heightIntegral=abs(heightDelta)<.001
        ? 1.0-heightDelta*.5
        : (1.0-exp(-heightDelta))/heightDelta;
      float airDensity=exp(clamp(-cameraPosition.y*.055,-20.0,20.0));
      float opticalDepth=fogDensity*max(0.0,fogLength-7.0)*airDensity*heightIntegral;
      float fogFactor=1.0-exp(-opticalDepth);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(fogFactor,0.0,.97));
    #endif`;
}
