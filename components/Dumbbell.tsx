import React from "react";
import { Plate, Unit } from "../types";

interface DumbbellProps {
  plates: Plate[];
  unit: Unit;
  handleWeight: number;
  totalWeight: number;
  label?: string;
}

const Dumbbell: React.FC<DumbbellProps> = ({
  plates,
  unit,
  handleWeight,
  totalWeight,
  label,
}) => {
  return (
    <div className="mt-6 flex flex-col items-center">
      {label && (
        <h3 className="text-lg font-semibold text-slate-300 mb-2">{label}</h3>
      )}
      <div className="text-center mb-2">
        <p className="text-2xl font-bold text-blue-400">
          {totalWeight.toFixed(2)} {unit}
        </p>
        <p className="text-xs text-slate-400">
          (Handle: {handleWeight} {unit})
        </p>
      </div>
      <div className="flex items-center gap-1">
        {/* Left side plates */}
        <div className="flex items-center flex-row-reverse">
          {plates.map((plate, idx) => (
            <div
              key={`left-${idx}`}
              className={`${plate.color} ${plate.widthClass} ${plate.heightClass} rounded-sm border-2 border-slate-900 transition-transform hover:scale-105`}
              title={`${plate.weight} ${unit}`}
            />
          ))}
        </div>

        {/* Dumbbell handle */}
        <div className="flex items-center">
          {/* Left collar */}
          <div className="w-2 h-8 bg-slate-400 rounded-l" />

          {/* Handle */}
          <div className="w-20 h-6 bg-gradient-to-r from-slate-500 via-slate-400 to-slate-500 flex items-center justify-center">
            <div className="w-16 h-4 bg-slate-600 rounded-full" />
          </div>

          {/* Right collar */}
          <div className="w-2 h-8 bg-slate-400 rounded-r" />
        </div>

        {/* Right side plates (mirror of left) */}
        <div className="flex items-center">
          {plates.map((plate, idx) => (
            <div
              key={`right-${idx}`}
              className={`${plate.color} ${plate.widthClass} ${plate.heightClass} rounded-sm border-2 border-slate-900 transition-transform hover:scale-105`}
              title={`${plate.weight} ${unit}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dumbbell;
