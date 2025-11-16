import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  Unit,
  Plate,
  PlateInventory,
  CalculationResult,
  EquipmentMode,
  DumbbellCalculationResult,
  DumbbellResult,
  MachineCalculationResult,
} from "./types";
import { LB_PLATES, KG_PLATES, PLATE_COLORS } from "./constants";
import Barbell from "./components/Barbell";
import Dumbbell from "./components/Dumbbell";
import Machine from "./components/Machine";
import Chatbot from "./components/Chatbot";
import CombinationsTable from "./components/CombinationsTable";
import DumbbellCombinationsTable from "./components/DumbbellCombinationsTable";
import MachineCombinationsTable from "./components/MachineCombinationsTable";

const LOCAL_STORAGE_KEY = "barbell-calculator-data-v2";

const App: React.FC = () => {
  const [totalLift, setTotalLift] = useState<string>("225");
  const [barWeight, setBarWeight] = useState<string>("45");
  const [unit, setUnit] = useState<Unit>(Unit.LB);

  // Dumbbells-specific state
  const [equipmentMode, setEquipmentMode] = useState<EquipmentMode>(
    EquipmentMode.BARBELL
  );
  const [dumbbellCount, setDumbbellCount] = useState<1 | 2>(2);
  const [handleWeight, setHandleWeight] = useState<string>("5");
  const [dumbbellCalculationResult, setDumbbellCalculationResult] =
    useState<DumbbellCalculationResult | null>(null);

  // Machine-specific state
  const [machineCalculationResult, setMachineCalculationResult] =
    useState<MachineCalculationResult | null>(null);

  const [plateInventory, setPlateInventory] = useState<PlateInventory>({});
  const [customPlates, setCustomPlates] = useState<{ [key in Unit]: Plate[] }>({
    lb: [],
    kg: [],
  });
  const [calculationResult, setCalculationResult] =
    useState<CalculationResult | null>(null);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customWeight, setCustomWeight] = useState("");
  const [customColor, setCustomColor] = useState(PLATE_COLORS.BLACK);
  const [showCombinations, setShowCombinations] = useState(false);

  useEffect(() => {
    try {
      const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedData) {
        const {
          unit,
          inventory,
          customPlates,
          totalLift,
          barWeight,
          handleWeight,
          equipmentMode,
          dumbbellCount,
        } = JSON.parse(savedData);
        setUnit(unit || Unit.LB);
        setPlateInventory(inventory || {});
        setCustomPlates(customPlates || { lb: [], kg: [] });
        if (totalLift !== undefined) setTotalLift(totalLift);
        if (barWeight !== undefined) setBarWeight(barWeight);
        if (handleWeight !== undefined) setHandleWeight(handleWeight);
        if (equipmentMode !== undefined) setEquipmentMode(equipmentMode);
        if (dumbbellCount !== undefined) setDumbbellCount(dumbbellCount);
      } else {
        const initialInventory = {
          ...Object.fromEntries(LB_PLATES.map((p) => [p.weight, 0])),
          ...Object.fromEntries(KG_PLATES.map((p) => [p.weight, 0])),
        };
        setPlateInventory(initialInventory);
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
      const initialInventory = {
        ...Object.fromEntries(LB_PLATES.map((p) => [p.weight, 0])),
        ...Object.fromEntries(KG_PLATES.map((p) => [p.weight, 0])),
      };
      setPlateInventory(initialInventory);
    }
  }, []);

  useEffect(() => {
    if (Object.keys(plateInventory).length > 0) {
      const dataToSave = JSON.stringify({
        unit,
        inventory: plateInventory,
        customPlates,
        totalLift,
        barWeight,
        handleWeight,
        equipmentMode,
        dumbbellCount,
      });
      localStorage.setItem(LOCAL_STORAGE_KEY, dataToSave);
    }
  }, [
    unit,
    plateInventory,
    customPlates,
    totalLift,
    barWeight,
    handleWeight,
    equipmentMode,
    dumbbellCount,
  ]);

  const availablePlates = useMemo(() => {
    const standardPlates = unit === Unit.LB ? LB_PLATES : KG_PLATES;
    const currentCustomPlates = customPlates[unit] || [];
    return [...standardPlates, ...currentCustomPlates].sort(
      (a, b) => b.weight - a.weight
    );
  }, [unit, customPlates]);

  const handleUnitChange = (newUnit: Unit) => {
    if (unit === newUnit) return;

    const isSwitchingToKg = newUnit === Unit.KG;
    const conversionFactor = 2.20462;

    const convert = (value: string) => {
      const num = parseFloat(value);
      if (isNaN(num)) return value;
      return (
        isSwitchingToKg ? num / conversionFactor : num * conversionFactor
      ).toFixed(2);
    };

    setTotalLift(convert);
    setBarWeight(convert);
    setUnit(newUnit);
    setCalculationResult(null);
  };

  const handleInventoryChange = (weight: number, quantity: number) => {
    setPlateInventory((prev) => ({
      ...prev,
      [weight]: isNaN(quantity) || quantity < 0 ? 0 : quantity,
    }));
  };

  const getCustomPlate = (weight: number, color: string): Plate => {
    let size = 0;
    const w = unit === Unit.KG ? weight * 2.20462 : weight; // Compare based on LB for sizing
    if (w >= 55) size = 6;
    else if (w >= 45) size = 5;
    else if (w >= 35) size = 4;
    else if (w >= 25) size = 3;
    else if (w >= 15) size = 2;
    else if (w >= 10) size = 1;

    const sizeMap: Record<number, { width: string; height: string }> = {
      6: { width: "w-8", height: "h-48" },
      5: { width: "w-7", height: "h-44" },
      4: { width: "w-6", height: "h-40" },
      3: { width: "w-5", height: "h-36" },
      2: { width: "w-4", height: "h-32" },
      1: { width: "w-3", height: "h-28" },
      0: { width: "w-2", height: "h-24" },
    };
    return {
      weight,
      color,
      widthClass: sizeMap[size].width,
      heightClass: sizeMap[size].height,
      isCustom: true,
    };
  };

  const handleAddCustomPlate = (e: React.FormEvent) => {
    e.preventDefault();
    const weight = parseFloat(customWeight);
    if (!weight || weight <= 0) return;
    if (availablePlates.some((p) => p.weight === weight)) {
      alert("A plate with this weight already exists.");
      return;
    }

    const newPlate = getCustomPlate(weight, customColor);
    setCustomPlates((prev) => ({ ...prev, [unit]: [...prev[unit], newPlate] }));
    setPlateInventory((prev) => ({ ...prev, [weight]: 0 }));
    setCustomWeight("");
    setCustomColor(PLATE_COLORS.BLACK);
    setShowCustomForm(false);
  };

  const handleRemoveCustomPlate = (weightToRemove: number) => {
    if (
      !window.confirm(
        `Are you sure you want to remove the ${weightToRemove} ${unit} plate? This cannot be undone.`
      )
    )
      return;

    setCustomPlates((prev) => ({
      ...prev,
      [unit]: prev[unit].filter((p) => p.weight !== weightToRemove),
    }));
    setPlateInventory((prev) => {
      const newInventory = { ...prev };
      delete newInventory[String(weightToRemove)];
      return newInventory;
    });
  };

  const calculatePlates = useCallback(() => {
    setShowCombinations(false); // Hide combinations table when calculating a specific weight
    const total = parseFloat(totalLift);
    const bar = parseFloat(barWeight);

    if (isNaN(total) || isNaN(bar) || total <= 0) {
      setCalculationResult({
        error: "Please enter valid, positive weights.",
        platesPerSide: [],
        loadedWeight: bar,
        remainder: 0,
      });
      return;
    }

    if (total < bar) {
      setCalculationResult({
        error: "Total lift cannot be less than the bar weight.",
        platesPerSide: [],
        loadedWeight: bar,
        remainder: 0,
      });
      return;
    }

    if (total === bar) {
      setCalculationResult({
        platesPerSide: [],
        loadedWeight: bar,
        remainder: 0,
      });
      return;
    }

    let weightForPlates = total - bar;
    let weightPerSide = weightForPlates / 2;

    const tempInventory = { ...plateInventory };
    const platesPerSide: Plate[] = [];

    for (const plate of availablePlates) {
      const plateWeight = plate.weight;
      let plateCount = tempInventory[plateWeight] || 0;

      while (weightPerSide >= plateWeight && plateCount > 0) {
        platesPerSide.push(plate);
        weightPerSide -= plateWeight;
        plateCount--;
      }
    }

    const loadedWeight = total - weightPerSide * 2;
    setCalculationResult({
      platesPerSide,
      loadedWeight,
      remainder: weightPerSide * 2,
    });
  }, [totalLift, barWeight, plateInventory, availablePlates]);

  const calculateDumbbells = useCallback(() => {
    setShowCombinations(false);
    const targetWeight = parseFloat(totalLift);
    const handle = parseFloat(handleWeight);

    if (
      isNaN(targetWeight) ||
      isNaN(handle) ||
      targetWeight <= 0 ||
      handle < 0
    ) {
      setDumbbellCalculationResult({
        error: "Please enter valid, positive weights.",
        dumbbell1: { platesPerSide: [], loadedWeight: handle },
        remainder: 0,
      });
      return;
    }

    if (targetWeight < handle) {
      setDumbbellCalculationResult({
        error: "Target weight cannot be less than the handle weight.",
        dumbbell1: { platesPerSide: [], loadedWeight: handle },
        remainder: 0,
      });
      return;
    }

    // Weight needed for plates per dumbbell
    const weightForPlatesPerDumbbell = targetWeight - handle;
    const weightPerSide = weightForPlatesPerDumbbell / 2;

    if (dumbbellCount === 1) {
      // For a single dumbbell, inventory counts represent total plates.
      // Each plate added to one side requires a matching plate on the other side.
      const dumbbell1Plates: Plate[] = [];
      let remainingWeight = weightPerSide;

      for (const plate of availablePlates) {
        const plateWeight = plate.weight;
        const totalAvailable = plateInventory[plateWeight] || 0;
        let pairsAvailable = Math.floor(totalAvailable / 2);

        while (remainingWeight >= plateWeight && pairsAvailable > 0) {
          dumbbell1Plates.push(plate);
          remainingWeight -= plateWeight;
          pairsAvailable--;
        }
      }

      const dumbbell1Weight = handle + (weightPerSide - remainingWeight) * 2;
      const totalRemainder = remainingWeight * 2;

      setDumbbellCalculationResult({
        dumbbell1: {
          platesPerSide: dumbbell1Plates,
          loadedWeight: dumbbell1Weight,
        },
        remainder: totalRemainder,
      });
    } else {
      // For a pair of dumbbells, find ALL possible ways to distribute plates
      // and show the one that gets closest to the target weight
      const generateCombinations = (
        inventory: PlateInventory
      ): Array<{ sideWeight: number; plates: Plate[] }> => {
        const combos: Map<number, Plate[]> = new Map();
        combos.set(0, []);

        for (const plate of availablePlates) {
          const totalAvailable = inventory[plate.weight] || 0;
          const availablePairs = Math.floor(totalAvailable / 2);
          if (availablePairs === 0) continue;

          const currentCombos = Array.from(combos.entries());
          for (let i = 1; i <= availablePairs; i++) {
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

        return Array.from(combos.entries()).map(([sideWeight, plates]) => ({
          sideWeight,
          plates,
        }));
      };

      // Generate all possible combinations for dumbbell 1
      const db1Combinations = generateCombinations(plateInventory);

      let bestCombination: {
        db1Plates: Plate[];
        db2Plates: Plate[];
        db1Weight: number;
        db2Weight: number;
        totalDifference: number;
      } | null = null;

      // Try each combination for dumbbell 1
      for (const {
        sideWeight: db1SideWeight,
        plates: db1Plates,
      } of db1Combinations) {
        // Calculate remaining inventory
        const remainingInventory = { ...plateInventory };
        const db1PlateCounts = db1Plates.reduce<Record<number, number>>(
          (acc, plate) => {
            acc[plate.weight] = (acc[plate.weight] || 0) + 1;
            return acc;
          },
          {}
        );

        for (const [weight, count] of Object.entries(db1PlateCounts)) {
          const numericWeight = Number(weight);
          remainingInventory[numericWeight] = Math.max(
            0,
            (remainingInventory[numericWeight] || 0) - count * 2
          );
        }

        // Generate combinations for dumbbell 2 with remaining inventory
        const db2Combinations = generateCombinations(remainingInventory);

        for (const {
          sideWeight: db2SideWeight,
          plates: db2Plates,
        } of db2Combinations) {
          const db1Weight = handle + db1SideWeight * 2;
          const db2Weight = handle + db2SideWeight * 2;

          // Calculate how far we are from target (for both dumbbells)
          const db1Difference = Math.abs(targetWeight - db1Weight);
          const db2Difference = Math.abs(targetWeight - db2Weight);
          const totalDifference = db1Difference + db2Difference;

          // Keep track of the best combination (closest to target)
          if (
            !bestCombination ||
            totalDifference < bestCombination.totalDifference
          ) {
            bestCombination = {
              db1Plates,
              db2Plates,
              db1Weight,
              db2Weight,
              totalDifference,
            };
          }
        }
      }

      if (bestCombination) {
        const totalRemainder =
          Math.abs(targetWeight - bestCombination.db1Weight) +
          Math.abs(targetWeight - bestCombination.db2Weight);

        setDumbbellCalculationResult({
          dumbbell1: {
            platesPerSide: bestCombination.db1Plates,
            loadedWeight: bestCombination.db1Weight,
          },
          dumbbell2: {
            platesPerSide: bestCombination.db2Plates,
            loadedWeight: bestCombination.db2Weight,
          },
          remainder: totalRemainder,
        });
      } else {
        // No plates available
        setDumbbellCalculationResult({
          dumbbell1: {
            platesPerSide: [],
            loadedWeight: handle,
          },
          dumbbell2: {
            platesPerSide: [],
            loadedWeight: handle,
          },
          remainder: (targetWeight - handle) * 2,
        });
      }
    }
  }, [totalLift, handleWeight, plateInventory, availablePlates, dumbbellCount]);

  const calculateMachine = useCallback(() => {
    setShowCombinations(false);
    const targetWeight = parseFloat(totalLift);

    if (isNaN(targetWeight) || targetWeight <= 0) {
      setMachineCalculationResult({
        error: "Please enter a valid, positive weight.",
        plates: [],
        loadedWeight: 0,
        remainder: 0,
      });
      return;
    }

    // For machines, we can use ALL available plates (no pairing needed)
    let remainingWeight = targetWeight;
    const plates: Plate[] = [];

    for (const plate of availablePlates) {
      const plateWeight = plate.weight;
      let plateCount = plateInventory[plateWeight] || 0;

      while (remainingWeight >= plateWeight && plateCount > 0) {
        plates.push(plate);
        remainingWeight -= plateWeight;
        plateCount--;
      }
    }

    const loadedWeight = targetWeight - remainingWeight;
    setMachineCalculationResult({
      plates,
      loadedWeight,
      remainder: remainingWeight,
    });
  }, [totalLift, plateInventory, availablePlates]);

  const renderResult = () => {
    if (!calculationResult) return null;
    if (calculationResult.error) {
      return (
        <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-md">
          {calculationResult.error}
        </div>
      );
    }

    const plateSummary = calculationResult.platesPerSide.reduce(
      (acc, plate) => {
        acc[plate.weight] = (acc[plate.weight] || 0) + 1;
        return acc;
      },
      {} as Record<number, number>
    );

    return (
      <div className="mt-8 p-6 bg-slate-800 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center text-blue-400 mb-4">
          Calculation Result
        </h2>
        <div className="text-center mb-4">
          <p className="text-lg text-slate-300">Total Loaded Weight</p>
          <p className="text-4xl font-bold tracking-tight">
            {calculationResult.loadedWeight.toFixed(2)} {unit}
          </p>
          {calculationResult.remainder > 0.01 && (
            <p className="text-sm text-yellow-400 mt-1">
              (Could not make exact weight, off by{" "}
              {calculationResult.remainder.toFixed(2)} {unit})
            </p>
          )}
        </div>

        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-lg font-semibold text-slate-300 mb-2">
            Plates Per Side:
          </h3>
          {Object.keys(plateSummary).length > 0 ? (
            <ul className="list-disc list-inside space-y-1 text-slate-300">
              {Object.entries(plateSummary).map(([weight, count]) => (
                <li key={weight}>
                  {count} x {weight} {unit}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-400">No plates needed, just the bar.</p>
          )}
        </div>
        <Barbell plates={calculationResult.platesPerSide} unit={unit} />
      </div>
    );
  };

  const renderDumbbellResult = () => {
    if (!dumbbellCalculationResult) return null;
    if (dumbbellCalculationResult.error) {
      return (
        <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-md">
          {dumbbellCalculationResult.error}
        </div>
      );
    }

    const getPlateSummary = (plates: Plate[]) => {
      return plates.reduce((acc, plate) => {
        acc[plate.weight] = (acc[plate.weight] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);
    };

    return (
      <div className="mt-8 p-6 bg-slate-800 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center text-blue-400 mb-4">
          Dumbbell{dumbbellCount === 2 ? "s" : ""} Calculation Result
        </h2>

        {dumbbellCalculationResult.remainder > 0.01 && (
          <div className="text-center mb-4">
            <p className="text-sm text-yellow-400">
              Could not make exact weight, total off by{" "}
              {dumbbellCalculationResult.remainder.toFixed(2)} {unit}
            </p>
          </div>
        )}

        <div
          className={`grid ${
            dumbbellCount === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
          } gap-6`}
        >
          {/* Dumbbell 1 */}
          <div className="border border-slate-700 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-center text-slate-300 mb-2">
              {dumbbellCount === 2 ? "Dumbbell 1" : "Dumbbell"}
            </h3>
            <div className="border-t border-slate-700 pt-4 mb-4">
              <h4 className="text-sm font-semibold text-slate-300 mb-2">
                Plates Per Side:
              </h4>
              {dumbbellCalculationResult.dumbbell1.platesPerSide.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-slate-300 text-sm">
                  {Object.entries(
                    getPlateSummary(
                      dumbbellCalculationResult.dumbbell1.platesPerSide
                    )
                  ).map(([weight, count]) => (
                    <li key={weight}>
                      {count} x {weight} {unit}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-400 text-sm">
                  No plates needed, just the handle.
                </p>
              )}
            </div>
            <Dumbbell
              plates={dumbbellCalculationResult.dumbbell1.platesPerSide}
              unit={unit}
              handleWeight={parseFloat(handleWeight)}
              totalWeight={dumbbellCalculationResult.dumbbell1.loadedWeight}
            />
          </div>

          {/* Dumbbell 2 */}
          {dumbbellCount === 2 && dumbbellCalculationResult.dumbbell2 && (
            <div className="border border-slate-700 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-center text-slate-300 mb-2">
                Dumbbell 2
              </h3>
              <div className="border-t border-slate-700 pt-4 mb-4">
                <h4 className="text-sm font-semibold text-slate-300 mb-2">
                  Plates Per Side:
                </h4>
                {dumbbellCalculationResult.dumbbell2.platesPerSide.length >
                0 ? (
                  <ul className="list-disc list-inside space-y-1 text-slate-300 text-sm">
                    {Object.entries(
                      getPlateSummary(
                        dumbbellCalculationResult.dumbbell2.platesPerSide
                      )
                    ).map(([weight, count]) => (
                      <li key={weight}>
                        {count} x {weight} {unit}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-400 text-sm">
                    No plates needed, just the handle.
                  </p>
                )}
              </div>
              <Dumbbell
                plates={dumbbellCalculationResult.dumbbell2.platesPerSide}
                unit={unit}
                handleWeight={parseFloat(handleWeight)}
                totalWeight={dumbbellCalculationResult.dumbbell2.loadedWeight}
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderMachineResult = () => {
    if (!machineCalculationResult) return null;
    if (machineCalculationResult.error) {
      return (
        <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-md">
          {machineCalculationResult.error}
        </div>
      );
    }

    const plateSummary = machineCalculationResult.plates.reduce(
      (acc, plate) => {
        acc[plate.weight] = (acc[plate.weight] || 0) + 1;
        return acc;
      },
      {} as Record<number, number>
    );

    return (
      <div className="mt-8 p-6 bg-slate-800 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center text-blue-400 mb-4">
          Machine Calculation Result
        </h2>
        <div className="text-center mb-4">
          <p className="text-lg text-slate-300">Total Loaded Weight</p>
          <p className="text-4xl font-bold tracking-tight">
            {machineCalculationResult.loadedWeight.toFixed(2)} {unit}
          </p>
          {machineCalculationResult.remainder > 0.01 && (
            <p className="text-sm text-yellow-400 mt-1">
              (Could not make exact weight, off by{" "}
              {machineCalculationResult.remainder.toFixed(2)} {unit})
            </p>
          )}
        </div>

        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-lg font-semibold text-slate-300 mb-2">Plates:</h3>
          {Object.keys(plateSummary).length > 0 ? (
            <ul className="list-disc list-inside space-y-1 text-slate-300">
              {Object.entries(plateSummary).map(([weight, count]) => (
                <li key={weight}>
                  {count} x {weight} {unit}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-400">No plates needed.</p>
          )}
        </div>
        <Machine plates={machineCalculationResult.plates} unit={unit} />
      </div>
    );
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
            Plate{" "}
            {equipmentMode === EquipmentMode.BARBELL
              ? "Barbell"
              : equipmentMode === EquipmentMode.DUMBBELL
              ? "Dumbbell"
              : "Machine"}{" "}
            Racking Calculator
          </h1>
          <p className="mt-2 text-lg text-slate-400">
            Calculate the plates you need to load on your{" "}
            {equipmentMode === EquipmentMode.BARBELL
              ? "barbell"
              : equipmentMode === EquipmentMode.DUMBBELL
              ? "dumbbells"
              : "machine"}
          </p>
        </header>

        <main className="bg-slate-800 p-6 sm:p-8 rounded-xl shadow-2xl">
          {/* Equipment Mode Toggle */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2 text-center">
              Equipment Type
            </label>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => {
                  setEquipmentMode(EquipmentMode.BARBELL);
                  setCalculationResult(null);
                  setDumbbellCalculationResult(null);
                  setMachineCalculationResult(null);
                }}
                className={`px-6 py-2 rounded-md font-semibold transition-all ${
                  equipmentMode === EquipmentMode.BARBELL
                    ? "bg-blue-600 text-white ring-2 ring-blue-400"
                    : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                }`}
              >
                Barbell
              </button>
              <button
                onClick={() => {
                  setEquipmentMode(EquipmentMode.DUMBBELL);
                  setCalculationResult(null);
                  setDumbbellCalculationResult(null);
                  setMachineCalculationResult(null);
                }}
                className={`px-6 py-2 rounded-md font-semibold transition-all ${
                  equipmentMode === EquipmentMode.DUMBBELL
                    ? "bg-blue-600 text-white ring-2 ring-blue-400"
                    : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                }`}
              >
                Dumbbell
              </button>
              <button
                onClick={() => {
                  setEquipmentMode(EquipmentMode.MACHINE);
                  setCalculationResult(null);
                  setDumbbellCalculationResult(null);
                  setMachineCalculationResult(null);
                }}
                className={`px-6 py-2 rounded-md font-semibold transition-all ${
                  equipmentMode === EquipmentMode.MACHINE
                    ? "bg-blue-600 text-white ring-2 ring-blue-400"
                    : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                }`}
              >
                Machine
              </button>
            </div>
          </div>

          {/* Barbell Mode Inputs */}
          {equipmentMode === EquipmentMode.BARBELL && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                <div>
                  <label
                    htmlFor="total-lift"
                    className="block text-sm font-medium text-slate-300 mb-1"
                  >
                    Total Lift
                  </label>
                  <div className="flex">
                    <input
                      id="total-lift"
                      type="number"
                      value={totalLift}
                      onChange={(e) => setTotalLift(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      placeholder="e.g., 225"
                    />
                    <button
                      onClick={() =>
                        handleUnitChange(unit === Unit.LB ? Unit.KG : Unit.LB)
                      }
                      className="px-4 py-2 bg-slate-600 border border-slate-600 rounded-r-md hover:bg-slate-500 font-semibold transition-colors"
                    >
                      {unit}
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="bar-weight"
                    className="block text-sm font-medium text-slate-300 mb-1"
                  >
                    Bar Weight
                  </label>
                  <div className="flex">
                    <input
                      id="bar-weight"
                      type="number"
                      value={barWeight}
                      onChange={(e) => setBarWeight(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      placeholder="e.g., 45"
                    />
                    <button
                      onClick={() =>
                        handleUnitChange(unit === Unit.LB ? Unit.KG : Unit.LB)
                      }
                      className="px-4 py-2 bg-slate-600 border border-slate-600 rounded-r-md hover:bg-slate-500 font-semibold transition-colors"
                    >
                      {unit}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button
                  onClick={calculatePlates}
                  className="w-full py-3 bg-blue-600 text-white font-bold text-lg rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-800 transition-transform active:scale-95"
                >
                  Calculate Plates
                </button>
              </div>
            </>
          )}

          {/* Dumbbell Mode Inputs */}
          {equipmentMode === EquipmentMode.DUMBBELL && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                <div>
                  <label
                    htmlFor="dumbbell-weight"
                    className="block text-sm font-medium text-slate-300 mb-1"
                  >
                    Target Weight (per dumbbell)
                  </label>
                  <div className="flex">
                    <input
                      id="dumbbell-weight"
                      type="number"
                      value={totalLift}
                      onChange={(e) => setTotalLift(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      placeholder="e.g., 50"
                    />
                    <button
                      onClick={() =>
                        handleUnitChange(unit === Unit.LB ? Unit.KG : Unit.LB)
                      }
                      className="px-4 py-2 bg-slate-600 border border-slate-600 rounded-r-md hover:bg-slate-500 font-semibold transition-colors"
                    >
                      {unit}
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="handle-weight"
                    className="block text-sm font-medium text-slate-300 mb-1"
                  >
                    Handle Weight
                  </label>
                  <div className="flex">
                    <input
                      id="handle-weight"
                      type="number"
                      value={handleWeight}
                      onChange={(e) => setHandleWeight(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      placeholder="e.g., 5"
                    />
                    <button
                      onClick={() =>
                        handleUnitChange(unit === Unit.LB ? Unit.KG : Unit.LB)
                      }
                      className="px-4 py-2 bg-slate-600 border border-slate-600 rounded-r-md hover:bg-slate-500 font-semibold transition-colors"
                    >
                      {unit}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Number of Dumbbells
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setDumbbellCount(1)}
                    className={`flex-1 px-4 py-2 rounded-md font-semibold transition-all ${
                      dumbbellCount === 1
                        ? "bg-blue-600 text-white ring-2 ring-blue-400"
                        : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                    }`}
                  >
                    1 Dumbbell
                  </button>
                  <button
                    onClick={() => setDumbbellCount(2)}
                    className={`flex-1 px-4 py-2 rounded-md font-semibold transition-all ${
                      dumbbellCount === 2
                        ? "bg-blue-600 text-white ring-2 ring-blue-400"
                        : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                    }`}
                  >
                    2 Dumbbells (Pair)
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  {dumbbellCount === 2
                    ? "Shows the best way to distribute available plates across both dumbbells to get closest to target weight"
                    : "All available plates will be used for a single dumbbell"}
                </p>
              </div>

              <div className="mt-6">
                <button
                  onClick={calculateDumbbells}
                  className="w-full py-3 bg-blue-600 text-white font-bold text-lg rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-800 transition-transform active:scale-95"
                >
                  Calculate Plates
                </button>
              </div>
            </>
          )}

          {/* Machine Mode Inputs */}
          {equipmentMode === EquipmentMode.MACHINE && (
            <>
              <div className="grid grid-cols-1 gap-6 items-end">
                <div>
                  <label
                    htmlFor="machine-weight"
                    className="block text-sm font-medium text-slate-300 mb-1"
                  >
                    Target Weight
                  </label>
                  <div className="flex">
                    <input
                      id="machine-weight"
                      type="number"
                      value={totalLift}
                      onChange={(e) => setTotalLift(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      placeholder="e.g., 100"
                    />
                    <button
                      onClick={() =>
                        handleUnitChange(unit === Unit.LB ? Unit.KG : Unit.LB)
                      }
                      className="px-4 py-2 bg-slate-600 border border-slate-600 rounded-r-md hover:bg-slate-500 font-semibold transition-colors"
                    >
                      {unit}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">
                    Only plate weight is counted (no bar or handle weight
                    needed)
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <button
                  onClick={calculateMachine}
                  className="w-full py-3 bg-blue-600 text-white font-bold text-lg rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-800 transition-transform active:scale-95"
                >
                  Calculate Plates
                </button>
              </div>
            </>
          )}

          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setShowCombinations((s) => !s);
                if (!showCombinations) {
                  setCalculationResult(null);
                  setDumbbellCalculationResult(null);
                  setMachineCalculationResult(null);
                }
              }}
              className="px-6 py-2 text-sm bg-slate-700 text-slate-300 font-semibold rounded-md hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-800 transition"
            >
              {showCombinations
                ? `Hide All Possible ${
                    equipmentMode === EquipmentMode.BARBELL
                      ? "Lifts"
                      : "Weights"
                  }`
                : `Show All Possible ${
                    equipmentMode === EquipmentMode.BARBELL
                      ? "Lifts"
                      : "Weights"
                  }`}
            </button>
          </div>

          <div className="mt-8">
            <details className="bg-slate-900/50 rounded-lg">
              <summary className="p-3 cursor-pointer text-slate-300 font-semibold hover:bg-slate-700/50 rounded-t-lg transition-colors">
                Customize Available Plates
              </summary>
              <div className="p-4 border-t border-slate-700">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {availablePlates.map((plate) => (
                    <div key={plate.weight}>
                      <label
                        htmlFor={`plate-${plate.weight}`}
                        className="block text-sm font-medium text-slate-400 mb-1 flex items-center"
                      >
                        {plate.weight} {unit}
                        {plate.isCustom && (
                          <button
                            onClick={() =>
                              handleRemoveCustomPlate(plate.weight)
                            }
                            className="ml-2 text-red-400 hover:text-red-300"
                            title="Remove custom plate"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </button>
                        )}
                      </label>
                      <input
                        id={`plate-${plate.weight}`}
                        type="number"
                        value={plateInventory[plate.weight] || 0}
                        onChange={(e) =>
                          handleInventoryChange(
                            plate.weight,
                            parseInt(e.target.value)
                          )
                        }
                        className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                        min="0"
                      />
                    </div>
                  ))}
                </div>
                {!showCustomForm && (
                  <button
                    onClick={() => setShowCustomForm(true)}
                    className="mt-6 w-full text-sm py-2 bg-slate-700/80 text-slate-300 font-semibold rounded-md hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900 transition"
                  >
                    + Add Custom Plate
                  </button>
                )}
                {showCustomForm && (
                  <form
                    onSubmit={handleAddCustomPlate}
                    className="mt-6 p-4 bg-slate-800/70 rounded-md border border-slate-700 space-y-4"
                  >
                    <h4 className="font-semibold text-slate-200">
                      New Custom Plate
                    </h4>
                    <div>
                      <label
                        htmlFor="custom-weight"
                        className="block text-sm font-medium text-slate-400 mb-1"
                      >
                        Weight ({unit})
                      </label>
                      <input
                        id="custom-weight"
                        type="number"
                        value={customWeight}
                        onChange={(e) => setCustomWeight(e.target.value)}
                        className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded-md"
                        placeholder="e.g., 75"
                        required
                        step="any"
                        min="0.01"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">
                        Color
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {Object.values(PLATE_COLORS).map((colorClass) => (
                          <button
                            key={colorClass}
                            type="button"
                            onClick={() => setCustomColor(colorClass)}
                            className={`w-7 h-7 rounded-full ${colorClass} transition-transform transform hover:scale-110 ${
                              customColor === colorClass
                                ? "ring-2 ring-offset-2 ring-offset-slate-800 ring-cyan-400"
                                : ""
                            }`}
                          ></button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setShowCustomForm(false)}
                        className="px-4 py-1.5 text-sm bg-slate-600 rounded-md hover:bg-slate-500 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-sm bg-blue-600 rounded-md hover:bg-blue-700 transition"
                      >
                        Add Plate
                      </button>
                    </div>
                  </form>
                )}
                <p className="text-xs text-slate-500 mt-4">
                  {equipmentMode === EquipmentMode.BARBELL
                    ? "Enter the quantity of each plate available for one side of the bar."
                    : equipmentMode === EquipmentMode.DUMBBELL
                    ? "Enter the total quantity of each plate available (will be distributed across dumbbells)."
                    : "Enter the total quantity of each plate available (all plates can be used on the single stack)."}
                </p>
              </div>
            </details>
          </div>
        </main>

        {equipmentMode === EquipmentMode.BARBELL
          ? renderResult()
          : equipmentMode === EquipmentMode.DUMBBELL
          ? renderDumbbellResult()
          : renderMachineResult()}

        {showCombinations && (
          <>
            {equipmentMode === EquipmentMode.BARBELL ? (
              <CombinationsTable
                barWeight={parseFloat(barWeight) || 0}
                unit={unit}
                plateInventory={plateInventory}
                availablePlates={availablePlates}
              />
            ) : equipmentMode === EquipmentMode.DUMBBELL ? (
              <DumbbellCombinationsTable
                handleWeight={parseFloat(handleWeight) || 0}
                unit={unit}
                plateInventory={plateInventory}
                availablePlates={availablePlates}
                dumbbellCount={dumbbellCount}
              />
            ) : (
              <MachineCombinationsTable
                unit={unit}
                plateInventory={plateInventory}
                availablePlates={availablePlates}
              />
            )}
          </>
        )}

        <Chatbot />
      </div>
    </div>
  );
};

export default App;
