import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree, extend } from '@react-three/fiber';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { GlassConfig } from '../App';

// Define the ShaderMaterial
const LiquidGlassShaderMaterial = {
  uniforms: {
    uTexture: { value: null },
    uResolution: { value: new THREE.Vector2() },
    uCenter: { value: new THREE.Vector2() },
    uSize: { value: new THREE.Vector2() },
    uRadius: { value: new THREE.Vector4() }, // TL, TR, BR, BL
    uThickness: { value: 0.0 },
    uRefractIndex: { value: 0.0 },
    uRefractIntensity: { value: 0.0 },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uTexture;
    uniform vec2 uResolution;
    uniform vec2 uCenter;
    uniform vec2 uSize;
    uniform vec4 uRadius; // (TopLeft, TopRight, BottomRight, BottomLeft) matching typical CSS order logic or specifically the shader logic
    uniform float uThickness;
    uniform float uRefractIndex;
    uniform float uRefractIntensity;
    
    varying vec2 vUv;

    // Original SDF Logic translated to GLSL
    // Note: The original AGSL logic for selecting radius:
    // r.xy = (p.x > 0.0) ? r.xy : r.zw;
    // r.x = (p.y > 0.0) ? r.x : r.y;
    // This implies input uRadius is likely (BottomRight, TopRight, TopLeft, BottomLeft) or similar based on quadrant check.
    // Let's map standard CSS order (TL, TR, BR, BL) to the shader's quadrant logic.
    // Shader Quadrants relative to center (0,0):
    // (+x, +y) -> Bottom Right (in WebGL uv coords, +y is up, but screen coords +y is down usually. 
    // Let's assume standard Cartesian:
    // Top-Right (+x, +y), Top-Left (-x, +y), Bottom-Left (-x, -y), Bottom-Right (+x, -y).
    
    // However, the AGSL code uses:
    // r.xy = (p.x > 0.0) ? r.xy : r.zw; -> if right side, use first pair. if left side, use second pair.
    // r.x = (p.y > 0.0) ? r.x : r.y;    -> if top side, use first. if bottom side, use second.
    
    // So:
    // (+x, +y) -> takes r.x from first pair -> index 0
    // (+x, -y) -> takes r.y from first pair -> index 1
    // (-x, +y) -> takes r.x from second pair -> index 2
    // (-x, -y) -> takes r.y from second pair -> index 3
    
    // We will pass uRadius as vec4(TR, BR, TL, BL).
    
    float sdfRect(vec2 p, vec4 r) {
        vec2 r_select = (p.x > 0.0) ? r.xy : r.zw;
        float r_final = (p.y > 0.0) ? r_select.x : r_select.y;
        
        vec2 q = abs(p) - uSize + r_final;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r_final;
    }

    void main() {
        // Convert vUv (0..1) to pixel coordinates
        vec2 fragCoord = vUv * uResolution;
        
        // Flip Y for center calculation if needed, but let's keep it consistent
        vec2 p = fragCoord - uCenter;
        
        // The shader assumes standard Cartesian where center is (0,0)
        
        float sd = sdfRect(p, uRadius);
        vec2 uv = vUv;

        if (sd < 0.0) {
            float eps = 1.0;
            float sdX = sdfRect(p + vec2(eps, 0.0), uRadius);
            float sdY = sdfRect(p + vec2(0.0, eps), uRadius);

            float n_cos = max(uThickness + sd, 0.0) / uThickness;
            float n_cos2 = n_cos * n_cos;
            float n_sin = sqrt(1.0 - n_cos2);
            
            vec3 normal = normalize(vec3((sdX - sd) * n_cos, (sdY - sd) * n_cos, n_sin));

            // refract(I, N, eta)
            // Incident vector is (0,0,-1) looking down Z
            vec3 refract_vec = refract(vec3(0.0, 0.0, -1.0), normal, 1.0 / uRefractIndex);
            
            // Depth calculation from snippet
            float h = (sd < -uThickness) ? uThickness : sqrt(sd * (-2.0 * uThickness - sd));
            float refract_length = (h + 8.0 * uThickness) / -refract_vec.z;

            // Apply refraction to UV
            // We need to convert the pixel offset back to UV space
            vec2 offset = refract_vec.xy * refract_length * uRefractIntensity;
            uv += offset / uResolution;
        }

        gl_FragColor = texture2D(uTexture, uv);
    }
  `
};

interface LiquidGlassSceneProps {
  config: GlassConfig;
}

export const LiquidGlassScene: React.FC<LiquidGlassSceneProps> = ({ config }) => {
  const { size, viewport } = useThree();
  const texture = useTexture('https://picsum.photos/1920/1080');
  
  // Create a shader material instance
  const materialRef = useRef<THREE.ShaderMaterial>(new THREE.ShaderMaterial(LiquidGlassShaderMaterial));
  
  // Mouse tracking
  const mouseRef = useRef(new THREE.Vector2(size.width / 2, size.height / 2));

  // Update uniforms on resize or config change
  useEffect(() => {
    materialRef.current.uniforms.uResolution.value.set(size.width, size.height);
    materialRef.current.uniforms.uTexture.value = texture;
  }, [size, texture]);

  useFrame(({ pointer }) => {
    // Smooth mouse follow
    const targetX = (pointer.x * viewport.width) / 2 + size.width / 2;
    const targetY = (pointer.y * viewport.height) / 2 + size.height / 2;
    
    mouseRef.current.lerp(new THREE.Vector2(targetX, targetY), 0.1);

    // Update uniforms
    const uniforms = materialRef.current.uniforms;
    uniforms.uCenter.value.copy(mouseRef.current);
    uniforms.uSize.value.set(config.sizeX, config.sizeY);
    
    // Map radius config to shader logic: vec4(TR, BR, TL, BL)
    // Note: WebGL UV Y is up. If we want Top-Right to be visual Top-Right...
    // Let's stick to Cartesian mapping: (+x, +y) is Top Right.
    uniforms.uRadius.value.set(
        config.radiusTopRight,
        config.radiusBottomRight,
        config.radiusTopLeft,
        config.radiusBottomLeft
    );
    
    uniforms.uThickness.value = config.thickness;
    uniforms.uRefractIndex.value = config.refractIndex;
    uniforms.uRefractIntensity.value = config.refractIntensity;
  });

  return (
    <mesh>
      <planeGeometry args={[size.width, size.height]} />
      <primitive object={materialRef.current} attach="material" />
    </mesh>
  );
};