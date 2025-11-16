import React, { useMemo } from "react";
import { Plate, PlateInventory, Unit } from "../types";
import Barbell from "./Barbell";

interface Combination {
  totalWeight: number;
  platesPerSide: Plate[];
  increment: { weight: number; percentage: number } | null;
}

interface CombinationsTableProps {
  barWeight: number;
  unit: Unit;
  plateInventory: PlateInventory;
  availablePlates: Plate[];
}

const formatPlates = (plates: Plate[], unit: Unit): string => {
  if (!plates || plates.length === 0) {
    return "Bar only";
  }
  const summary = plates.reduce((acc, plate) => {
    acc[plate.weight] = (acc[plate.weight] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  return Object.entries(summary)
    .sort(([weightA], [weightB]) => Number(weightB) - Number(weightA))
    .map(([weight, count]) => `${count} × ${weight}`)
    .join(", ");
};

const CombinationsTable: React.FC<CombinationsTableProps> = ({
  barWeight,
  unit,
  plateInventory,
  availablePlates,
}) => {
  const combinations = useMemo<Combination[]>(() => {
    // Only consider plates where we have at least 2 (one for each side)
    const platesInStock = availablePlates
      .map((plate) => ({
        plate,
        count: plateInventory[plate.weight] || 0,
        pairsAvailable: Math.floor((plateInventory[plate.weight] || 0) / 2),
      }))
      .filter((item) => item.pairsAvailable > 0 && item.plate.weight > 0);

    // Map where key is side weight, value is the array of plates for ONE side
    const combos = new Map<number, Plate[]>();
    combos.set(0, []);

    for (const { plate, pairsAvailable } of platesInStock) {
      const currentCombos = Array.from(combos.entries());
      // i represents the number of this plate type to use on ONE side
      for (let i = 1; i <= pairsAvailable; i++) {
        const addedWeight = i * plate.weight;
        const addedPlates = Array(i).fill(plate);

        for (const [existingWeight, existingPlates] of currentCombos) {
          const newWeight = existingWeight + addedWeight;
          // Only add if it's a new combination weight to avoid duplicates in the table
          if (!combos.has(newWeight)) {
            combos.set(newWeight, [...existingPlates, ...addedPlates]);
          }
        }
      }
    }

    const allLifts = Array.from(combos.entries()).map(
      ([sideWeight, plates]) => ({
        totalWeight: barWeight + sideWeight * 2,
        platesPerSide: plates,
      })
    );

    allLifts.sort((a, b) => a.totalWeight - b.totalWeight);

    const resultsWithIncrement: Combination[] = allLifts.map(
      (lift, index, arr) => {
        if (index === 0) {
          return { ...lift, increment: null };
        }
        const prevWeight = arr[index - 1].totalWeight;
        if (prevWeight <= 0) return { ...lift, increment: null };
        const weightDiff = lift.totalWeight - prevWeight;
        const percentage = (weightDiff / prevWeight) * 100;
        return { ...lift, increment: { weight: weightDiff, percentage } };
      }
    );

    return resultsWithIncrement;
  }, [barWeight, plateInventory, availablePlates]);

  if (
    !combinations ||
    (combinations.length <= 1 &&
      (!plateInventory || Object.values(plateInventory).every((q) => q === 0)))
  ) {
    return (
      <div className="mt-8 p-6 bg-slate-800 rounded-lg shadow-lg text-center">
        <h3 className="text-xl font-bold text-slate-300">
          Possible Lift Combinations
        </h3>
        <p className="text-slate-400 mt-2">
          Add plates to your inventory to see all possible lift combinations.
        </p>
      </div>
    );
  }

  return (
    <div
      className="mt-8 p-4 sm:p-6 bg-slate-800 rounded-lg shadow-lg"
      data-testid="combinations-table"
    >
      <h2 className="text-2xl font-bold text-center text-blue-400 mb-6">
        Possible Lift Combinations
      </h2>
      <div className="overflow-x-auto max-h-[60vh] rounded-md">
        <table className="w-full text-left table-auto">
          <thead className="bg-slate-700/50 sticky top-0">
            <tr>
              <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                Total Weight
              </th>
              <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                Plates Per Side
              </th>
              <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                Increase
              </th>
              <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                Visual
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {combinations.map(({ totalWeight, platesPerSide, increment }) => (
              <tr
                key={totalWeight}
                className="hover:bg-slate-700/30 transition-colors"
              >
                <td className="p-3 font-medium text-slate-200 whitespace-nowrap">
                  {totalWeight.toFixed(2)} {unit}
                </td>
                <td className="p-3 text-slate-300">
                  {formatPlates(platesPerSide, unit)}
                </td>
                <td className="p-3 text-slate-300 whitespace-nowrap">
                  {increment !== null && increment.weight > 0
                    ? `+${increment.weight.toFixed(
                        2
                      )} ${unit} (+${increment.percentage.toFixed(2)}%)`
                    : "—"}
                </td>
                <td className="p-3">
                  <Barbell plates={platesPerSide} unit={unit} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CombinationsTable;
