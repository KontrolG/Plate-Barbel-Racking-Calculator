import React, { useMemo, useState } from "react";
import { Plate, PlateInventory, Unit } from "../types";
import Dumbbell from "./Dumbbell";
import FilterControls, { FilterState } from "./FilterControls";

interface DumbbellCombination {
  weight: number;
  platesPerSide: Plate[];
  increment: { weight: number; percentage: number } | null;
}

interface PairCombination {
  dumbbell1Weight: number;
  dumbbell1Plates: Plate[];
  dumbbell2Weight: number;
  dumbbell2Plates: Plate[];
  totalWeight: number;
  increment: { weight: number; percentage: number } | null;
}

interface DumbbellCombinationsTableProps {
  handleWeight: number;
  unit: Unit;
  plateInventory: PlateInventory;
  availablePlates: Plate[];
  dumbbellCount: 1 | 2;
}

const formatPlates = (plates: Plate[], unit: Unit): string => {
  if (!plates || plates.length === 0) {
    return "Handle only";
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

const DumbbellCombinationsTable: React.FC<DumbbellCombinationsTableProps> = ({
  handleWeight,
  unit,
  plateInventory,
  availablePlates,
  dumbbellCount,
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

  const singleDumbbellCombinations = useMemo<DumbbellCombination[]>(() => {
    if (dumbbellCount !== 1) return [];

    // For a single dumbbell, we can use all available plates (2 per side = 1 pair)
    const platesInStock = availablePlates
      .map((plate) => ({
        plate,
        count: plateInventory[plate.weight] || 0,
      }))
      .filter((item) => item.count > 0 && item.plate.weight > 0);

    // Map where key is side weight, value is the array of plates for ONE side
    const combos = new Map<number, Plate[]>();
    combos.set(0, []);

    for (const { plate, count } of platesInStock) {
      const maxPerSide = Math.floor(count / 2);
      if (maxPerSide === 0) continue;

      const currentCombos = Array.from(combos.entries());
      // i represents the number of this plate type to use on ONE side
      for (let i = 1; i <= maxPerSide; i++) {
        const addedWeight = i * plate.weight;
        const addedPlates = Array(i).fill(plate);

        for (const [existingWeight, existingPlates] of currentCombos) {
          const newWeight = existingWeight + addedWeight;
          if (!combos.has(newWeight)) {
            combos.set(newWeight, [...existingPlates, ...addedPlates]);
          }
        }
      }
    }

    const allWeights = Array.from(combos.entries()).map(
      ([sideWeight, plates]) => ({
        weight: handleWeight + sideWeight * 2,
        platesPerSide: plates,
      })
    );

    allWeights.sort((a, b) => a.weight - b.weight);

    const resultsWithIncrement: DumbbellCombination[] = allWeights.map(
      (combo, index, arr) => {
        if (index === 0) {
          return { ...combo, increment: null };
        }
        const prevWeight = arr[index - 1].weight;
        if (prevWeight <= 0) return { ...combo, increment: null };
        const weightDiff = combo.weight - prevWeight;
        const percentage = (weightDiff / prevWeight) * 100;
        return { ...combo, increment: { weight: weightDiff, percentage } };
      }
    );

    return resultsWithIncrement;
  }, [handleWeight, plateInventory, availablePlates, dumbbellCount]);

  const filteredSingleDumbbellCombinations = useMemo(() => {
    const filtered = singleDumbbellCombinations.filter((combo) => {
      // Weight filters
      if (filters.minWeight !== null && combo.weight < filters.minWeight) {
        return false;
      }
      if (filters.maxWeight !== null && combo.weight > filters.maxWeight) {
        return false;
      }

      // Plate selection filter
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
      const prevWeight = arr[index - 1].weight;
      if (prevWeight <= 0) return { ...combo, increment: null };
      const weightDiff = combo.weight - prevWeight;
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
  }, [singleDumbbellCombinations, filters, availablePlates.length]);

  const pairCombinations = useMemo<PairCombination[]>(() => {
    if (dumbbellCount !== 2) return [];

    // For the combinations view, show only MATCHING PAIRS (practical for actual workouts)
    // Both dumbbells should have the SAME weight using pairs of plates
    const platesInStock = availablePlates
      .map((plate) => ({
        plate,
        count: plateInventory[plate.weight] || 0,
      }))
      .filter((item) => item.count > 0 && item.plate.weight > 0);

    // Generate all possible side weight combinations for matching pairs
    const generateMatchingPairCombinations = (): Map<number, Plate[]> => {
      const combos = new Map<number, Plate[]>();
      combos.set(0, []);

      for (const { plate, count } of platesInStock) {
        // For matching pairs, we need at least 4 plates per increment (2 per dumbbell)
        // Using i plates per side on each dumbbell requires i * 4 total plates
        const maxPerSide = Math.floor(count / 4);
        if (maxPerSide === 0) continue;

        const currentCombos = Array.from(combos.entries());
        // i represents the number of this plate type to use on ONE side of ONE dumbbell
        for (let i = 1; i <= maxPerSide; i++) {
          const addedWeight = i * plate.weight;
          const addedPlates = Array(i).fill(plate);

          for (const [existingWeight, existingPlates] of currentCombos) {
            const newWeight = existingWeight + addedWeight;
            if (!combos.has(newWeight)) {
              combos.set(newWeight, [...existingPlates, ...addedPlates]);
            }
          }
        }
      }

      return combos;
    };

    const allPairs: PairCombination[] = [];
    const matchingCombos = generateMatchingPairCombinations();

    // Each combination represents what goes on one side of one dumbbell
    // Since both dumbbells are identical, they both get the same plates
    for (const [sideWeight, plates] of matchingCombos.entries()) {
      const dumbbellWeight = handleWeight + sideWeight * 2;

      allPairs.push({
        dumbbell1Weight: dumbbellWeight,
        dumbbell1Plates: plates,
        dumbbell2Weight: dumbbellWeight,
        dumbbell2Plates: plates, // Same plates for matching pair
        totalWeight: dumbbellWeight * 2,
        increment: null,
      });
    }

    // Sort by individual dumbbell weight (they're all matching pairs)
    allPairs.sort((a, b) => a.dumbbell1Weight - b.dumbbell1Weight);

    // Add increment calculation based on individual dumbbell weight
    const resultsWithIncrement: PairCombination[] = allPairs.map(
      (combo, index, arr) => {
        if (index === 0) {
          return { ...combo, increment: null };
        }
        const prevWeight = arr[index - 1].dumbbell1Weight;
        if (prevWeight <= 0) return { ...combo, increment: null };
        const weightDiff = combo.dumbbell1Weight - prevWeight;
        const percentage = (weightDiff / prevWeight) * 100;
        return { ...combo, increment: { weight: weightDiff, percentage } };
      }
    );

    return resultsWithIncrement;
  }, [handleWeight, plateInventory, availablePlates, dumbbellCount]);

  const filteredPairCombinations = useMemo(() => {
    const filtered = pairCombinations.filter((combo) => {
      // For pairs, use dumbbell1Weight as the reference weight
      if (
        filters.minWeight !== null &&
        combo.dumbbell1Weight < filters.minWeight
      ) {
        return false;
      }
      if (
        filters.maxWeight !== null &&
        combo.dumbbell1Weight > filters.maxWeight
      ) {
        return false;
      }

      // Plate selection filter
      if (filters.selectedPlateWeights.size < availablePlates.length) {
        const usesOnlySelectedPlates = combo.dumbbell1Plates.every((plate) =>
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
      const prevWeight = arr[index - 1].dumbbell1Weight;
      if (prevWeight <= 0) return { ...combo, increment: null };
      const weightDiff = combo.dumbbell1Weight - prevWeight;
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
  }, [pairCombinations, filters, availablePlates.length]);

  // Calculate min and max possible weights
  const minPossibleWeight =
    dumbbellCount === 1
      ? singleDumbbellCombinations[0]?.weight
      : pairCombinations[0]?.dumbbell1Weight;

  const maxPossibleWeight =
    dumbbellCount === 1
      ? singleDumbbellCombinations[singleDumbbellCombinations.length - 1]
          ?.weight
      : pairCombinations[pairCombinations.length - 1]?.dumbbell1Weight;

  const hasInventory =
    plateInventory &&
    Object.values(plateInventory).some((q) => (q as number) > 0);

  if (!hasInventory) {
    return (
      <div className="mt-8 p-6 bg-slate-800 rounded-lg shadow-lg text-center">
        <h3 className="text-xl font-bold text-slate-300">
          Possible Dumbbell Combinations
        </h3>
        <p className="text-slate-400 mt-2">
          Add plates to your inventory to see all possible dumbbell
          combinations.
        </p>
      </div>
    );
  }

  if (dumbbellCount === 1) {
    return (
      <div
        className="mt-8 p-4 sm:p-6 bg-slate-800 rounded-lg shadow-lg"
        data-testid="dumbbell-combinations-table"
      >
        <h2 className="text-2xl font-bold text-center text-blue-400 mb-6">
          Possible Dumbbell Weights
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

        {filteredSingleDumbbellCombinations.length === 0 ? (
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
                    Weight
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
                {filteredSingleDumbbellCombinations.map(
                  ({ weight, platesPerSide, increment }) => (
                    <tr
                      key={`${weight}-${platesPerSide.length}`}
                      className="hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="p-3 font-medium text-slate-200 whitespace-nowrap">
                        {weight.toFixed(2)} {unit}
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
                        <Dumbbell
                          plates={platesPerSide}
                          unit={unit}
                          handleWeight={handleWeight}
                          totalWeight={weight}
                        />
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
                          {filteredSingleDumbbellCombinations.length}
                        </span>
                      </div>
                      <div className="text-center">
                        <span className="text-slate-400 block">
                          Weight Range
                        </span>
                        <span className="text-slate-200 font-semibold text-lg">
                          {filteredSingleDumbbellCombinations[0]?.weight.toFixed(
                            2
                          )}{" "}
                          -{" "}
                          {filteredSingleDumbbellCombinations[
                            filteredSingleDumbbellCombinations.length - 1
                          ]?.weight.toFixed(2)}{" "}
                          {unit}
                        </span>
                      </div>
                      <div className="text-center">
                        <span className="text-slate-400 block">
                          Avg. Increment
                        </span>
                        <span className="text-slate-200 font-semibold text-lg">
                          {(() => {
                            const increments =
                              filteredSingleDumbbellCombinations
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
  }

  // Pair of dumbbells
  return (
    <div
      className="mt-8 p-4 sm:p-6 bg-slate-800 rounded-lg shadow-lg"
      data-testid="dumbbell-pair-combinations-table"
    >
      <h2 className="text-2xl font-bold text-center text-blue-400 mb-6">
        Possible Matching Dumbbell Pairs
      </h2>
      <p className="text-center text-slate-400 mb-4 text-sm">
        Showing matching pairs where both dumbbells have identical weight
        (practical for workouts)
      </p>

      <FilterControls
        filters={filters}
        onFiltersChange={setFilters}
        availablePlates={availablePlates}
        plateInventory={plateInventory}
        unit={unit}
        minPossibleWeight={minPossibleWeight}
        maxPossibleWeight={maxPossibleWeight}
      />

      {filteredPairCombinations.length === 0 ? (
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
                  Weight Per Dumbbell
                </th>
                <th className="p-3 text-sm font-semibold text-slate-300 tracking-wider">
                  Total (Both)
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
              {filteredPairCombinations.map((combo, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-slate-700/30 transition-colors"
                >
                  <td className="p-3 font-medium text-slate-200 whitespace-nowrap">
                    {combo.dumbbell1Weight.toFixed(2)} {unit}
                  </td>
                  <td className="p-3 text-slate-300 whitespace-nowrap">
                    {combo.totalWeight.toFixed(2)} {unit}
                  </td>
                  <td className="p-3 text-slate-300">
                    {formatPlates(combo.dumbbell1Plates, unit)}
                  </td>
                  <td className="p-3 text-slate-300 whitespace-nowrap">
                    {combo.increment !== null && combo.increment.weight > 0
                      ? `+${combo.increment.weight.toFixed(
                          2
                        )} ${unit} (+${combo.increment.percentage.toFixed(2)}%)`
                      : "—"}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-col gap-2">
                      <Dumbbell
                        plates={combo.dumbbell1Plates}
                        unit={unit}
                        handleWeight={handleWeight}
                        totalWeight={combo.dumbbell1Weight}
                        label="DB1"
                      />
                      <Dumbbell
                        plates={combo.dumbbell2Plates}
                        unit={unit}
                        handleWeight={handleWeight}
                        totalWeight={combo.dumbbell2Weight}
                        label="DB2"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-700/70 border-t-2 border-slate-600 sticky bottom-0">
              <tr>
                <td colSpan={5} className="p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <span className="text-slate-400 block">
                        Total Combinations
                      </span>
                      <span className="text-slate-200 font-semibold text-lg">
                        {filteredPairCombinations.length}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-slate-400 block">
                        Weight Range (Per DB)
                      </span>
                      <span className="text-slate-200 font-semibold text-lg">
                        {filteredPairCombinations[0]?.dumbbell1Weight.toFixed(
                          2
                        )}{" "}
                        -{" "}
                        {filteredPairCombinations[
                          filteredPairCombinations.length - 1
                        ]?.dumbbell1Weight.toFixed(2)}{" "}
                        {unit}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-slate-400 block">
                        Avg. Increment
                      </span>
                      <span className="text-slate-200 font-semibold text-lg">
                        {(() => {
                          const increments = filteredPairCombinations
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

export default DumbbellCombinationsTable;
