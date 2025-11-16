import React from "react";
import { Plate, PlateInventory, Unit } from "../types";

export interface FilterState {
  minWeight: number | null;
  maxWeight: number | null;
  minIncrement: number | null;
  maxIncrement: number | null;
  minIncrementPercentage: number | null;
  maxIncrementPercentage: number | null;
  selectedPlateWeights: Set<number>;
}

interface FilterControlsProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  availablePlates: Plate[];
  plateInventory: PlateInventory;
  unit: Unit;
  minPossibleWeight?: number;
  maxPossibleWeight?: number;
}

const FilterControls: React.FC<FilterControlsProps> = ({
  filters,
  onFiltersChange,
  availablePlates,
  plateInventory,
  unit,
  minPossibleWeight,
  maxPossibleWeight,
}) => {
  const [isExpanded, setIsExpanded] = React.useState(false);

  // Filter to only show plates that are in inventory (quantity > 0)
  const platesInInventory = availablePlates.filter(
    (plate) => (plateInventory[plate.weight] || 0) > 0
  );

  const updateFilter = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const togglePlateWeight = (weight: number) => {
    const newSet = new Set<number>(filters.selectedPlateWeights);
    if (newSet.has(weight)) {
      newSet.delete(weight);
    } else {
      newSet.add(weight);
    }
    updateFilter("selectedPlateWeights", newSet);
  };

  const toggleAllPlates = () => {
    if (filters.selectedPlateWeights.size === platesInInventory.length) {
      // All selected, deselect all
      updateFilter("selectedPlateWeights", new Set());
    } else {
      // Some or none selected, select all
      updateFilter(
        "selectedPlateWeights",
        new Set(platesInInventory.map((p) => p.weight))
      );
    }
  };

  const clearAllFilters = () => {
    onFiltersChange({
      minWeight: null,
      maxWeight: null,
      minIncrement: null,
      maxIncrement: null,
      minIncrementPercentage: null,
      maxIncrementPercentage: null,
      selectedPlateWeights: new Set(platesInInventory.map((p) => p.weight)),
    });
  };

  const hasActiveFilters =
    filters.minWeight !== null ||
    filters.maxWeight !== null ||
    filters.minIncrement !== null ||
    filters.maxIncrement !== null ||
    filters.minIncrementPercentage !== null ||
    filters.maxIncrementPercentage !== null ||
    filters.selectedPlateWeights.size !== platesInInventory.length;

  return (
    <div className="mb-6 bg-slate-700/30 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
          Filter Combinations
        </h3>
        <div className="flex gap-2">
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="text-xs px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
            >
              Clear Filters
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-sm px-3 py-1 bg-slate-600 hover:bg-slate-500 text-slate-200 rounded transition-colors"
          >
            {isExpanded ? "Hide" : "Show"} Filters
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Weight Range */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 block">
              Total Weight Range ({unit})
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder={minPossibleWeight?.toFixed(2) || "Min"}
                value={filters.minWeight ?? ""}
                onChange={(e) =>
                  updateFilter(
                    "minWeight",
                    e.target.value ? parseFloat(e.target.value) : null
                  )
                }
                className="w-full px-3 py-2 bg-slate-600 text-slate-200 rounded border border-slate-500 focus:border-blue-400 focus:outline-none text-sm"
              />
              <span className="text-slate-400">to</span>
              <input
                type="number"
                placeholder={maxPossibleWeight?.toFixed(2) || "Max"}
                value={filters.maxWeight ?? ""}
                onChange={(e) =>
                  updateFilter(
                    "maxWeight",
                    e.target.value ? parseFloat(e.target.value) : null
                  )
                }
                className="w-full px-3 py-2 bg-slate-600 text-slate-200 rounded border border-slate-500 focus:border-blue-400 focus:outline-none text-sm"
              />
            </div>
          </div>

          {/* Increment Weight Range */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 block">
              Increment Weight Range ({unit})
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min"
                value={filters.minIncrement ?? ""}
                onChange={(e) =>
                  updateFilter(
                    "minIncrement",
                    e.target.value ? parseFloat(e.target.value) : null
                  )
                }
                className="w-full px-3 py-2 bg-slate-600 text-slate-200 rounded border border-slate-500 focus:border-blue-400 focus:outline-none text-sm"
              />
              <span className="text-slate-400">to</span>
              <input
                type="number"
                placeholder="Max"
                value={filters.maxIncrement ?? ""}
                onChange={(e) =>
                  updateFilter(
                    "maxIncrement",
                    e.target.value ? parseFloat(e.target.value) : null
                  )
                }
                className="w-full px-3 py-2 bg-slate-600 text-slate-200 rounded border border-slate-500 focus:border-blue-400 focus:outline-none text-sm"
              />
            </div>
          </div>

          {/* Increment Percentage Range */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 block">
              Increment Percentage Range (%)
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min %"
                value={filters.minIncrementPercentage ?? ""}
                onChange={(e) =>
                  updateFilter(
                    "minIncrementPercentage",
                    e.target.value ? parseFloat(e.target.value) : null
                  )
                }
                className="w-full px-3 py-2 bg-slate-600 text-slate-200 rounded border border-slate-500 focus:border-blue-400 focus:outline-none text-sm"
              />
              <span className="text-slate-400">to</span>
              <input
                type="number"
                placeholder="Max %"
                value={filters.maxIncrementPercentage ?? ""}
                onChange={(e) =>
                  updateFilter(
                    "maxIncrementPercentage",
                    e.target.value ? parseFloat(e.target.value) : null
                  )
                }
                className="w-full px-3 py-2 bg-slate-600 text-slate-200 rounded border border-slate-500 focus:border-blue-400 focus:outline-none text-sm"
              />
            </div>
          </div>

          {/* Plate Selection */}
          <div className="space-y-2 md:col-span-2 lg:col-span-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-300">
                Include Plates
              </label>
              <button
                onClick={toggleAllPlates}
                className="text-xs px-2 py-1 bg-slate-600 hover:bg-slate-500 text-slate-200 rounded transition-colors"
              >
                {filters.selectedPlateWeights.size === platesInInventory.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {platesInInventory
                .sort((a, b) => b.weight - a.weight)
                .map((plate) => {
                  const isSelected = filters.selectedPlateWeights.has(
                    plate.weight
                  );
                  const quantity = plateInventory[plate.weight] || 0;
                  return (
                    <button
                      key={plate.weight}
                      onClick={() => togglePlateWeight(plate.weight)}
                      className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-slate-600 text-slate-300 opacity-50"
                      }`}
                      style={{
                        borderLeft: isSelected
                          ? `4px solid ${plate.color}`
                          : undefined,
                      }}
                      title={`${quantity} available`}
                    >
                      {plate.weight} {unit}
                      <span className="ml-1 text-xs opacity-75">
                        ({quantity})
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Active Filters Summary */}
      {!isExpanded && hasActiveFilters && (
        <div className="mt-2 text-xs text-slate-400">
          <span className="font-medium">Active filters:</span>{" "}
          {[
            filters.minWeight !== null && `Min weight: ${filters.minWeight}`,
            filters.maxWeight !== null && `Max weight: ${filters.maxWeight}`,
            filters.minIncrement !== null &&
              `Min increment: ${filters.minIncrement}`,
            filters.maxIncrement !== null &&
              `Max increment: ${filters.maxIncrement}`,
            filters.minIncrementPercentage !== null &&
              `Min increment %: ${filters.minIncrementPercentage}`,
            filters.maxIncrementPercentage !== null &&
              `Max increment %: ${filters.maxIncrementPercentage}`,
            filters.selectedPlateWeights.size !== platesInInventory.length &&
              `${filters.selectedPlateWeights.size}/${platesInInventory.length} plates selected`,
          ]
            .filter(Boolean)
            .join(", ")}
        </div>
      )}
    </div>
  );
};

export default FilterControls;
