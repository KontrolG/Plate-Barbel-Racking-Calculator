import React, { useMemo } from "react";
import { Plate, PlateInventory, Unit } from "../types";
import Machine from "./Machine";

interface Combination {
  totalWeight: number;
  plates: Plate[];
  increment: { weight: number; percentage: number } | null;
}

interface MachineCombinationsTableProps {
  unit: Unit;
  plateInventory: PlateInventory;
  availablePlates: Plate[];
}

const formatPlates = (plates: Plate[], unit: Unit): string => {
  if (!plates || plates.length === 0) {
    return "No plates";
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

const MachineCombinationsTable: React.FC<MachineCombinationsTableProps> = ({
  unit,
  plateInventory,
  availablePlates,
}) => {
  const combinations = useMemo<Combination[]>(() => {
    // For machines, we can use ALL available plates (no pairing needed)
    const platesInStock = availablePlates
      .map((plate) => ({
        plate,
        count: plateInventory[plate.weight] || 0,
      }))
      .filter((item) => item.count > 0 && item.plate.weight > 0);

    // Map where key is total weight, value is the array of plates
    const combos = new Map<number, Plate[]>();
    combos.set(0, []);

    for (const { plate, count } of platesInStock) {
      const currentCombos = Array.from(combos.entries());
      // i represents the number of this plate type to use
      for (let i = 1; i <= count; i++) {
        const addedWeight = i * plate.weight;
        const addedPlates = Array(i).fill(plate);

        for (const [existingWeight, existingPlates] of currentCombos) {
          const newWeight = existingWeight + addedWeight;
          // Only add if it's a new combination weight to avoid duplicates
          if (!combos.has(newWeight)) {
            combos.set(newWeight, [...existingPlates, ...addedPlates]);
          }
        }
      }
    }

    const allWeights = Array.from(combos.entries()).map(
      ([totalWeight, plates]) => ({
        totalWeight,
        plates,
      })
    );

    allWeights.sort((a, b) => a.totalWeight - b.totalWeight);

    const resultsWithIncrement: Combination[] = allWeights.map(
      (weight, index, arr) => {
        if (index === 0) {
          return { ...weight, increment: null };
        }
        const prevWeight = arr[index - 1].totalWeight;
        if (prevWeight <= 0) return { ...weight, increment: null };
        const weightDiff = weight.totalWeight - prevWeight;
        const percentage = (weightDiff / prevWeight) * 100;
        return { ...weight, increment: { weight: weightDiff, percentage } };
      }
    );

    return resultsWithIncrement;
  }, [plateInventory, availablePlates]);

  if (
    !combinations ||
    (combinations.length <= 1 &&
      (!plateInventory || Object.values(plateInventory).every((q) => q === 0)))
  ) {
    return (
      <div className="mt-8 p-6 bg-slate-800 rounded-lg shadow-lg text-center">
        <h3 className="text-xl font-bold text-slate-300">
          Possible Weight Combinations
        </h3>
        <p className="text-slate-400 mt-2">
          Add plates to your inventory to see all possible weight combinations.
        </p>
      </div>
    );
  }

  return (
    <div
      className="mt-8 p-4 sm:p-6 bg-slate-800 rounded-lg shadow-lg"
      data-testid="machine-combinations-table"
    >
      <h2 className="text-2xl font-bold text-center text-blue-400 mb-6">
        Possible Weight Combinations
      </h2>
      <div className="overflow-x-auto max-h-[60vh] rounded-md">
        <table className="w-full text-left table-auto">
          <thead className="bg-slate-700/50 sticky top-0">
            <tr>
              <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                Total Weight
              </th>
              <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                Plates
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
            {combinations.map(({ totalWeight, plates, increment }) => (
              <tr
                key={totalWeight}
                className="hover:bg-slate-700/30 transition-colors"
              >
                <td className="p-3 font-medium text-slate-200 whitespace-nowrap">
                  {totalWeight.toFixed(2)} {unit}
                </td>
                <td className="p-3 text-slate-300">
                  {formatPlates(plates, unit)}
                </td>
                <td className="p-3 text-slate-300 whitespace-nowrap">
                  {increment !== null && increment.weight > 0
                    ? `+${increment.weight.toFixed(
                        2
                      )} ${unit} (+${increment.percentage.toFixed(2)}%)`
                    : "—"}
                </td>
                <td className="p-3">
                  <Machine plates={plates} unit={unit} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MachineCombinationsTable;
