import React from "react";
import { Plate } from "../types";

interface BarbellProps {
  plates: Plate[];
  unit: string;
}

const Barbell: React.FC<BarbellProps> = ({ plates, unit }) => {
  if (plates.length === 0) {
    return null;
  }

  // Sort plates from heaviest to lightest for correct visual stacking
  const sortedPlates = [...plates].sort((a, b) => b.weight - a.weight);

  return (
    <div className="mt-8 flex flex-col items-center">
      <h3 className="text-xl font-semibold text-slate-300 mb-4">
        Barbell Loading (One Side)
      </h3>
      <div className="flex items-center h-52">
        {/* Bar Sleeve */}
        <div className="h-8 bg-slate-400 rounded-l-md w-16 shadow-inner"></div>
        <div className="h-12 bg-slate-500 w-4 shadow-md z-10"></div>

        {/* Plates */}
        <div className="flex items-center" data-testid="barbell-plates">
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
        {/* End of bar */}
        <div className="h-8 bg-slate-400 rounded-r-md flex-grow min-w-[4rem] shadow-inner"></div>
      </div>
    </div>
  );
};

export default Barbell;
