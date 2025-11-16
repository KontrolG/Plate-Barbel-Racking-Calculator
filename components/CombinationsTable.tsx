import React, { useMemo, useState } from "react";
import { Plate, PlateInventory, Unit } from "../types";
import Barbell from "./Barbell";
import FilterControls, { FilterState } from "./FilterControls";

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
  const [filters, setFilters] = useState<FilterState>({
    minWeight: null,
    maxWeight: null,
    minIncrement: null,
    maxIncrement: null,
    minIncrementPercentage: null,
    maxIncrementPercentage: null,
    selectedPlateWeights: new Set(availablePlates.map((p) => p.weight)),
  });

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

  const filteredCombinations = useMemo(() => {
    const filtered = combinations.filter((combo) => {
      // Weight filters
      if (filters.minWeight !== null && combo.totalWeight < filters.minWeight) {
        return false;
      }
      if (filters.maxWeight !== null && combo.totalWeight > filters.maxWeight) {
        return false;
      }

      // Plate selection filter
      // Only show combinations that use ONLY the selected plates
      if (filters.selectedPlateWeights.size < availablePlates.length) {
        const usesOnlySelectedPlates = combo.platesPerSide.every((plate) =>
          filters.selectedPlateWeights.has(plate.weight)
        );
        if (!usesOnlySelectedPlates) {
          return false;
        }
      }

      return true;
    });

    // Recalculate increments based on filtered results
    const withRecalculatedIncrements = filtered.map((combo, index, arr) => {
      if (index === 0) {
        return { ...combo, increment: null };
      }
      const prevWeight = arr[index - 1].totalWeight;
      if (prevWeight <= 0) return { ...combo, increment: null };
      const weightDiff = combo.totalWeight - prevWeight;
      const percentage = (weightDiff / prevWeight) * 100;
      return { ...combo, increment: { weight: weightDiff, percentage } };
    });

    // Now apply increment filters to the recalculated data
    return withRecalculatedIncrements.filter((combo) => {
      if (combo.increment !== null) {
        if (
          filters.minIncrement !== null &&
          combo.increment.weight < filters.minIncrement
        ) {
          return false;
        }
        if (
          filters.maxIncrement !== null &&
          combo.increment.weight > filters.maxIncrement
        ) {
          return false;
        }

        // Increment percentage filters
        if (
          filters.minIncrementPercentage !== null &&
          combo.increment.percentage < filters.minIncrementPercentage
        ) {
          return false;
        }
        if (
          filters.maxIncrementPercentage !== null &&
          combo.increment.percentage > filters.maxIncrementPercentage
        ) {
          return false;
        }
      }

      return true;
    });
  }, [combinations, filters, availablePlates.length]);

  const minPossibleWeight = combinations[0]?.totalWeight;
  const maxPossibleWeight = combinations[combinations.length - 1]?.totalWeight;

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

      <FilterControls
        filters={filters}
        onFiltersChange={setFilters}
        availablePlates={availablePlates}
        plateInventory={plateInventory}
        unit={unit}
        minPossibleWeight={minPossibleWeight}
        maxPossibleWeight={maxPossibleWeight}
      />

      {filteredCombinations.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <p>No combinations match the current filters.</p>
          <p className="text-sm mt-2">Try adjusting your filter settings.</p>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[80vh] rounded-md">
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
              {filteredCombinations.map(
                ({ totalWeight, platesPerSide, increment }) => (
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
                )
              )}
            </tbody>
            <tfoot className="bg-slate-700/70 border-t-2 border-slate-600 sticky bottom-0">
              <tr>
                <td colSpan={4} className="p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <span className="text-slate-400 block">
                        Total Combinations
                      </span>
                      <span className="text-slate-200 font-semibold text-lg">
                        {filteredCombinations.length}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-slate-400 block">Weight Range</span>
                      <span className="text-slate-200 font-semibold text-lg">
                        {filteredCombinations[0]?.totalWeight.toFixed(2)} -{" "}
                        {filteredCombinations[
                          filteredCombinations.length - 1
                        ]?.totalWeight.toFixed(2)}{" "}
                        {unit}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-slate-400 block">
                        Avg. Increment
                      </span>
                      <span className="text-slate-200 font-semibold text-lg">
                        {(() => {
                          const increments = filteredCombinations
                            .map((c) => c.increment?.weight)
                            .filter(
                              (w): w is number =>
                                w !== null && w !== undefined && w > 0
                            );
                          const avg =
                            increments.length > 0
                              ? increments.reduce((a, b) => a + b, 0) /
                                increments.length
                              : 0;
                          return `${avg.toFixed(2)} ${unit}`;
                        })()}
                      </span>
                    </div>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};

export default CombinationsTable;
