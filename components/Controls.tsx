import React from 'react';
import { GlassConfig } from '../App';
import { Sliders, Maximize2, Minimize2, Zap, Layers } from 'lucide-react';

interface ControlsProps {
  config: GlassConfig;
  onChange: (newConfig: GlassConfig) => void;
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChangeKey: keyof GlassConfig;
  onValueChange: (key: keyof GlassConfig, value: number) => void;
}

const Slider: React.FC<SliderProps> = ({ label, value, min, max, step, onChangeKey, onValueChange }) => (
  <div className="flex flex-col gap-1">
    <div className="flex justify-between text-[10px] text-white/50 font-mono">
      <span>{label}</span>
      <span>{value.toFixed(1)}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onValueChange(onChangeKey, parseFloat(e.target.value))}
      className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white hover:accent-cyan-300 transition-all"
    />
  </div>
);

interface ControlGroupProps {
  label: string;
  icon: React.ElementType;
  children: React.ReactNode;
}

const ControlGroup: React.FC<ControlGroupProps> = ({ label, icon: Icon, children }) => (
  <div className="mb-6">
    <div className="flex items-center gap-2 mb-3 text-white/90">
      <Icon size={16} />
      <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
    </div>
    <div className="space-y-3">
      {children}
    </div>
  </div>
);

export const Controls: React.FC<ControlsProps> = ({ config, onChange }) => {
  
  const handleChange = (key: keyof GlassConfig, value: number) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl w-full sm:w-80 shadow-2xl text-white animate-in fade-in slide-in-from-bottom-10 duration-700">
      <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
        <h2 className="font-semibold text-sm">Properties</h2>
        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
      </div>

      <ControlGroup label="Optics" icon={Zap}>
        <Slider label="Refraction Index" value={config.refractIndex} min={0.1} max={2.0} step={0.01} onChangeKey="refractIndex" onValueChange={handleChange} />
        <Slider label="Refraction Intensity" value={config.refractIntensity} min={0.0} max={2.0} step={0.01} onChangeKey="refractIntensity" onValueChange={handleChange} />
        <Slider label="Thickness" value={config.thickness} min={1} max={100} step={1} onChangeKey="thickness" onValueChange={handleChange} />
      </ControlGroup>

      <ControlGroup label="Geometry" icon={Maximize2}>
         <div className="grid grid-cols-2 gap-4">
             <Slider label="Width" value={config.sizeX} min={50} max={400} step={10} onChangeKey="sizeX" onValueChange={handleChange} />
             <Slider label="Height" value={config.sizeY} min={50} max={400} step={10} onChangeKey="sizeY" onValueChange={handleChange} />
         </div>
      </ControlGroup>

      <ControlGroup label="Corners (Radius)" icon={Layers}>
        <div className="grid grid-cols-2 gap-3">
          <Slider label="Top Left" value={config.radiusTopLeft} min={0} max={100} step={1} onChangeKey="radiusTopLeft" onValueChange={handleChange} />
          <Slider label="Top Right" value={config.radiusTopRight} min={0} max={100} step={1} onChangeKey="radiusTopRight" onValueChange={handleChange} />
          <Slider label="Btm Left" value={config.radiusBottomLeft} min={0} max={100} step={1} onChangeKey="radiusBottomLeft" onValueChange={handleChange} />
          <Slider label="Btm Right" value={config.radiusBottomRight} min={0} max={100} step={1} onChangeKey="radiusBottomRight" onValueChange={handleChange} />
        </div>
      </ControlGroup>
      
      <div className="mt-4 pt-4 border-t border-white/10 text-[10px] text-white/40 text-center">
        Move cursor to interact
      </div>
    </div>
  );
};