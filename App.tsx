import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { LiquidGlassScene } from './components/LiquidGlassScene';
import { Controls } from './components/Controls';
import { Loader } from 'lucide-react';

// Default configuration matching the shader logic
export interface GlassConfig {
  thickness: number;
  refractIndex: number;
  refractIntensity: number;
  radiusTopLeft: number;
  radiusTopRight: number;
  radiusBottomRight: number;
  radiusBottomLeft: number;
  sizeX: number;
  sizeY: number;
}

const App: React.FC = () => {
  const [config, setConfig] = useState<GlassConfig>({
    thickness: 30.0,
    refractIndex: 0.7, // Visual sweet spot for glass
    refractIntensity: 1.0,
    radiusTopLeft: 40.0,
    radiusTopRight: 40.0,
    radiusBottomRight: 40.0,
    radiusBottomLeft: 40.0,
    sizeX: 150,
    sizeY: 200,
  });

  return (
    <div className="relative w-full h-full bg-black">
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Canvas dpr={[1, 2]} orthographic camera={{ zoom: 1, position: [0, 0, 100] }}>
          <Suspense fallback={null}>
             <LiquidGlassScene config={config} />
          </Suspense>
        </Canvas>
      </div>

      {/* Overlay UI */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-end sm:justify-center sm:items-end p-6">
        <div className="pointer-events-auto">
          <Controls config={config} onChange={setConfig} />
        </div>
      </div>

      {/* Loading Indicator (if suspense hits) */}
      <div className="absolute top-4 left-4 z-20 text-white/50 pointer-events-none">
        <h1 className="text-xl font-bold tracking-wider">LIQUID GLASS</h1>
        <p className="text-xs opacity-70 font-mono">SHADER IMPLEMENTATION</p>
      </div>
    </div>
  );
};

export default App;