import React, { useState, useMemo, useCallback, useEffect } from "react";
import { Unit, Plate, PlateInventory, CalculationResult } from "./types";
import { LB_PLATES, KG_PLATES, PLATE_COLORS } from "./constants";
import Barbell from "./components/Barbell";
import Chatbot from "./components/Chatbot";
import CombinationsTable from "./components/CombinationsTable";

const LOCAL_STORAGE_KEY = "barbell-calculator-data-v2";

const App: React.FC = () => {
  const [totalLift, setTotalLift] = useState<string>("225");
  const [barWeight, setBarWeight] = useState<string>("45");
  const [unit, setUnit] = useState<Unit>(Unit.LB);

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
        const { unit, inventory, customPlates } = JSON.parse(savedData);
        setUnit(unit || Unit.LB);
        setPlateInventory(inventory || {});
        setCustomPlates(customPlates || { lb: [], kg: [] });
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
      });
      localStorage.setItem(LOCAL_STORAGE_KEY, dataToSave);
    }
  }, [unit, plateInventory, customPlates]);

  const availablePlates = useMemo(() => {
    const standardPlates = unit === Unit.LB ? LB_PLATES : KG_PLATES;
    const currentCustomPlates = customPlates[unit] || [];
    return [...standardPlates, ...currentCustomPlates].sort(
      (a, b) => b.weight - a.weight,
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
        `Are you sure you want to remove the ${weightToRemove} ${unit} plate? This cannot be undone.`,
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
      {} as Record<number, number>,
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

  return (
    <div className="min-h-screen p-4 sm:p-6 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
            Plate Barbell Racking Calculator
          </h1>
          <p className="mt-2 text-lg text-slate-400">
            Calculate the plates you need to load on your barbell
          </p>
        </header>

        <main className="bg-slate-800 p-6 sm:p-8 rounded-xl shadow-2xl">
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

          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setShowCombinations((s) => !s);
                if (!showCombinations) setCalculationResult(null); // Clear single result when showing all
              }}
              className="px-6 py-2 text-sm bg-slate-700 text-slate-300 font-semibold rounded-md hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-800 transition"
            >
              {showCombinations
                ? "Hide All Possible Lifts"
                : "Show All Possible Lifts"}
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
                            parseInt(e.target.value),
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
                            className={`w-7 h-7 rounded-full ${colorClass} transition-transform transform hover:scale-110 ${customColor === colorClass ? "ring-2 ring-offset-2 ring-offset-slate-800 ring-cyan-400" : ""}`}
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
                  Enter the quantity of each plate available for one side of the
                  bar.
                </p>
              </div>
            </details>
          </div>
        </main>

        {renderResult()}

        {showCombinations && (
          <CombinationsTable
            barWeight={parseFloat(barWeight) || 0}
            unit={unit}
            plateInventory={plateInventory}
            availablePlates={availablePlates}
          />
        )}

        <Chatbot />
      </div>
    </div>
  );
};

export default App;
