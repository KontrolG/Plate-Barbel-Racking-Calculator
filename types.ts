export enum Unit {
  LB = "lb",
  KG = "kg",
}

export enum EquipmentMode {
  BARBELL = "barbell",
  DUMBBELL = "dumbbell",
  MACHINE = "machine",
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

export interface DumbbellResult {
  platesPerSide: Plate[];
  loadedWeight: number;
}

export interface DumbbellCalculationResult {
  dumbbell1: DumbbellResult;
  dumbbell2?: DumbbellResult;
  remainder: number;
  error?: string;
}

export interface MachineCalculationResult {
  plates: Plate[];
  loadedWeight: number;
  remainder: number;
  error?: string;
}

export interface Message {
  role: "user" | "model";
  content: string;
}
