import { Plate } from './types';

export const PLATE_COLORS: Record<string, string> = {
  RED: 'bg-red-600',
  BLUE: 'bg-blue-600',
  YELLOW: 'bg-yellow-400',
  GREEN: 'bg-green-600',
  WHITE: 'bg-gray-200',
  BLACK: 'bg-gray-800 border border-gray-600',
  // Fractional plates
  ORANGE: 'bg-orange-500',
  PURPLE: 'bg-purple-500',
  GRAY: 'bg-gray-500',
  PINK: 'bg-pink-400',
};

const getPlate = (weight: number, color: string, size: number): Plate => {
    const sizeMap: Record<number, { width: string; height: string }> = {
        6: { width: 'w-8', height: 'h-48' }, // 55lb / 25kg
        5: { width: 'w-7', height: 'h-44' }, // 45lb / 20kg
        4: { width: 'w-6', height: 'h-40' }, // 35lb / 15kg
        3: { width: 'w-5', height: 'h-36' }, // 25lb / 10kg
        2: { width: 'w-4', height: 'h-32' }, // 15lb / 5kg
        1: { width: 'w-3', height: 'h-28' }, // 10lb / 2.5kg
        0: { width: 'w-2', height: 'h-24' }, // fractional
    };
    return {
        weight,
        color,
        widthClass: sizeMap[size].width,
        heightClass: sizeMap[size].height,
    };
};

export const LB_PLATES: Plate[] = [
    getPlate(55, PLATE_COLORS.RED, 6),
    getPlate(45, PLATE_COLORS.BLUE, 5),
    getPlate(35, PLATE_COLORS.YELLOW, 4),
    getPlate(25, PLATE_COLORS.GREEN, 3),
    getPlate(15, PLATE_COLORS.WHITE, 2),
    getPlate(10, PLATE_COLORS.BLACK, 1),
    getPlate(5, PLATE_COLORS.ORANGE, 0),
    getPlate(2.5, PLATE_COLORS.PURPLE, 0),
    getPlate(1.25, PLATE_COLORS.GRAY, 0),
];

export const KG_PLATES: Plate[] = [
    getPlate(25, PLATE_COLORS.RED, 6),
    getPlate(20, PLATE_COLORS.BLUE, 5),
    getPlate(15, PLATE_COLORS.YELLOW, 4),
    getPlate(10, PLATE_COLORS.GREEN, 3),
    getPlate(5, PLATE_COLORS.WHITE, 2),
    getPlate(2.5, PLATE_COLORS.BLACK, 1),
    getPlate(1.25, PLATE_COLORS.ORANGE, 0),
    getPlate(0.5, PLATE_COLORS.PURPLE, 0),
    getPlate(0.25, PLATE_COLORS.GRAY, 0),
];
