export function makeFlameMaterial(T, clock, height, core = false) {
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.flameTime = clock;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      uniform float flameTime;
      varying float flameY;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      flameY = clamp(position.y / ${height.toFixed(3)}, 0.0, 1.0);
      float phase = flameTime * 9.0;
      #ifdef USE_INSTANCING
        phase += dot(instanceMatrix[3].xz, vec2(3.1, 4.7));
      #else
        phase += dot(modelMatrix[3].xz, vec2(3.1, 4.7));
      #endif
      transformed.x += ${height.toFixed(3)} * flameY * flameY * (0.13 * sin(phase) + 0.05 * sin(phase * 2.3));
      transformed.z += ${height.toFixed(3)} * flameY * flameY * 0.11 * cos(phase * 1.3);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying float flameY;
    `).replace('#include <opaque_fragment>', `
      float hotBand = smoothstep(0.03, 0.25, flameY);
      vec3 hot = mix(vec3(0.34, 0.42, 0.93), vec3(1.0, 0.75, 0.29), hotBand);
      outgoingLight = mix(hot, vec3(1.0, 0.23, 0.018), smoothstep(0.36, 1.0, flameY));
      diffuseColor.a *= (1.0 - smoothstep(0.67, 1.0, flameY)) * ${core ? '0.86' : '0.64'};
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => `flame-${height}-${core}`;
  return material;
}
