import React from "react";
import { Plate } from "../types";

interface MachineProps {
  plates: Plate[];
  unit: string;
}

const Machine: React.FC<MachineProps> = ({ plates, unit }) => {
  if (plates.length === 0) {
    return null;
  }

  // Sort plates from heaviest to lightest for correct visual stacking
  const sortedPlates = [...plates].sort((a, b) => b.weight - a.weight);

  return (
    <div className="mt-8 flex flex-col items-center">
      <h3 className="text-xl font-semibold text-slate-300 mb-4">
        Machine Loading (Single Stack)
      </h3>
      <div className="flex items-center h-52">
        {/* Machine Post */}
        <div className="h-16 bg-slate-500 rounded-l-md w-8 shadow-md border-2 border-slate-600"></div>

        {/* Plates */}
        <div className="flex items-center" data-testid="machine-plates">
          {sortedPlates.map((plate, index) => (
            <div
              key={`${plate.weight}-${index}`}
              className={`flex items-center justify-center rounded-md shadow-lg text-slate-800 font-bold ${plate.color} ${plate.widthClass} ${plate.heightClass}`}
            >
              <span className="text-xs text-center transform rotate-90 whitespace-nowrap">
                {plate.weight}
                {unit}
              </span>
            </div>
          ))}
        </div>

        {/* End cap */}
        <div className="h-12 bg-slate-600 rounded-r-md w-6 shadow-md border-2 border-slate-700"></div>
      </div>
    </div>
  );
};

export default Machine;
