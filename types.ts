export enum Unit {
  LB = "lb",
  KG = "kg",
}

export interface Plate {
  weight: number;
  color: string;
  widthClass: string;
  heightClass: string;
  isCustom?: boolean;
}

export type PlateInventory = Record<number, number>;

export interface CalculationResult {
  platesPerSide: Plate[];
  loadedWeight: number;
  remainder: number;
  error?: string;
}

export interface Message {
  role: "user" | "model";
  content: string;
}
