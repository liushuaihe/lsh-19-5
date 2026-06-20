import type { UnitConversion } from "@/types";

const COMMON_UNITS = [
  "kg", "g", "mg",
  "L", "mL",
  "个", "只", "条", "片", "根",
  "袋", "箱", "桶", "瓶", "包", "罐",
  "勺", "杯", "碗", "把", "撮",
  "斤", "两", "钱",
];

export function getCommonUnits(): string[] {
  return [...COMMON_UNITS];
}

export function getAllUnits(conversions: UnitConversion[]): string[] {
  const set = new Set<string>(COMMON_UNITS);
  for (const c of conversions) {
    if (c.fromUnit) set.add(c.fromUnit);
    if (c.toUnit) set.add(c.toUnit);
  }
  return Array.from(set);
}

export interface ConversionValidationResult {
  valid: boolean;
  error?: string;
}

export function validateConversion(
  fromUnit: string,
  toUnit: string,
  factor: number,
  conversions: UnitConversion[]
): ConversionValidationResult {
  if (!fromUnit.trim() || !toUnit.trim()) {
    return { valid: false, error: "源单位和目标单位都不能为空" };
  }
  if (fromUnit.trim() === toUnit.trim()) {
    return { valid: false, error: "源单位和目标单位不能相同" };
  }
  if (!isFinite(factor) || factor <= 0) {
    return { valid: false, error: "换算系数必须大于 0" };
  }
  const exists = conversions.some(
    (c) =>
      c.fromUnit === fromUnit.trim() && c.toUnit === toUnit.trim()
  );
  if (exists) {
    return {
      valid: false,
      error: `已存在规则 ${fromUnit.trim()} → ${toUnit.trim()}，请勿重复添加`,
    };
  }
  return { valid: true };
}

export interface PathStep {
  fromUnit: string;
  toUnit: string;
  factor: number;
}

export interface ConversionPathResult {
  path: PathStep[];
  totalFactor: number;
}

export function getConversionPathDetails(
  fromUnit: string,
  toUnit: string,
  conversions: UnitConversion[]
): ConversionPathResult | null {
  if (fromUnit === toUnit) {
    return { path: [], totalFactor: 1 };
  }

  const direct = conversions.find(
    (c) => c.fromUnit === fromUnit && c.toUnit === toUnit
  );
  if (direct) {
    return {
      path: [{ fromUnit, toUnit, factor: direct.factor }],
      totalFactor: direct.factor,
    };
  }

  const reverse = conversions.find(
    (c) => c.fromUnit === toUnit && c.toUnit === fromUnit
  );
  if (reverse && reverse.factor !== 0) {
    const reverseFactor = 1 / reverse.factor;
    return {
      path: [{ fromUnit, toUnit, factor: reverseFactor }],
      totalFactor: reverseFactor,
    };
  }

  const pathSteps = findPathSteps(fromUnit, toUnit, conversions);
  if (pathSteps !== null) {
    const totalFactor = pathSteps.reduce((acc, s) => acc * s.factor, 1);
    return { path: pathSteps, totalFactor };
  }

  return null;
}

function findPathSteps(
  fromUnit: string,
  toUnit: string,
  conversions: UnitConversion[]
): PathStep[] | null {
  const visited = new Set<string>();
  const queue: { unit: string; steps: PathStep[] }[] = [
    { unit: fromUnit, steps: [] },
  ];
  visited.add(fromUnit);

  while (queue.length > 0) {
    const current = queue.shift()!;

    for (const conv of conversions) {
      if (conv.fromUnit === current.unit && !visited.has(conv.toUnit)) {
        const newSteps = [
          ...current.steps,
          { fromUnit: conv.fromUnit, toUnit: conv.toUnit, factor: conv.factor },
        ];
        if (conv.toUnit === toUnit) return newSteps;
        visited.add(conv.toUnit);
        queue.push({ unit: conv.toUnit, steps: newSteps });
      }

      if (conv.toUnit === current.unit && !visited.has(conv.fromUnit)) {
        const reverseFactor = conv.factor !== 0 ? 1 / conv.factor : Infinity;
        if (!isFinite(reverseFactor)) continue;
        const newSteps = [
          ...current.steps,
          { fromUnit: conv.toUnit, toUnit: conv.fromUnit, factor: reverseFactor },
        ];
        if (conv.fromUnit === toUnit) return newSteps;
        visited.add(conv.fromUnit);
        queue.push({ unit: conv.fromUnit, steps: newSteps });
      }
    }
  }

  return null;
}

export function convertUnit(
  quantity: number,
  fromUnit: string,
  toUnit: string,
  conversions: UnitConversion[]
): number {
  if (fromUnit === toUnit) return quantity;

  const direct = conversions.find(
    (c) => c.fromUnit === fromUnit && c.toUnit === toUnit
  );
  if (direct) return quantity * direct.factor;

  const reverse = conversions.find(
    (c) => c.fromUnit === toUnit && c.toUnit === fromUnit
  );
  if (reverse && reverse.factor !== 0) return quantity / reverse.factor;

  const path = findConversionPath(fromUnit, toUnit, conversions);
  if (path !== null) {
    let result = quantity;
    for (const factor of path) {
      result *= factor;
    }
    return result;
  }

  return quantity;
}

function findConversionPath(
  fromUnit: string,
  toUnit: string,
  conversions: UnitConversion[]
): number[] | null {
  const visited = new Set<string>();
  const queue: { unit: string; factors: number[] }[] = [
    { unit: fromUnit, factors: [] },
  ];
  visited.add(fromUnit);

  while (queue.length > 0) {
    const current = queue.shift()!;

    for (const conv of conversions) {
      if (conv.fromUnit === current.unit && !visited.has(conv.toUnit)) {
        const newFactors = [...current.factors, conv.factor];
        if (conv.toUnit === toUnit) return newFactors;
        visited.add(conv.toUnit);
        queue.push({ unit: conv.toUnit, factors: newFactors });
      }

      if (conv.toUnit === current.unit && !visited.has(conv.fromUnit)) {
        const reverseFactor =
          conv.factor !== 0 ? 1 / conv.factor : Infinity;
        if (!isFinite(reverseFactor)) continue;
        const newFactors = [...current.factors, reverseFactor];
        if (conv.fromUnit === toUnit) return newFactors;
        visited.add(conv.fromUnit);
        queue.push({ unit: conv.fromUnit, factors: newFactors });
      }
    }
  }

  return null;
}

export function getConversionHint(
  fromUnit: string,
  toUnit: string,
  conversions: UnitConversion[]
): string | null {
  if (fromUnit === toUnit) return null;

  const direct = conversions.find(
    (c) => c.fromUnit === fromUnit && c.toUnit === toUnit
  );
  if (direct) return `1 ${fromUnit} = ${direct.factor} ${toUnit}`;

  const reverse = conversions.find(
    (c) => c.fromUnit === toUnit && c.toUnit === fromUnit
  );
  if (reverse && reverse.factor !== 0) {
    return `1 ${fromUnit} = ${(1 / reverse.factor).toFixed(4)} ${toUnit}`;
  }

  return null;
}

export const DEFAULT_CONVERSIONS: Omit<UnitConversion, "id">[] = [
  { fromUnit: "袋", toUnit: "kg", factor: 25 },
  { fromUnit: "箱", toUnit: "kg", factor: 10 },
  { fromUnit: "桶", toUnit: "L", factor: 5 },
  { fromUnit: "瓶", toUnit: "mL", factor: 500 },
  { fromUnit: "包", toUnit: "g", factor: 500 },
  { fromUnit: "罐", toUnit: "g", factor: 400 },
  { fromUnit: "斤", toUnit: "g", factor: 500 },
  { fromUnit: "两", toUnit: "g", factor: 50 },
  { fromUnit: "钱", toUnit: "g", factor: 5 },
  { fromUnit: "kg", toUnit: "g", factor: 1000 },
  { fromUnit: "g", toUnit: "mg", factor: 1000 },
  { fromUnit: "L", toUnit: "mL", factor: 1000 },
  { fromUnit: "杯", toUnit: "mL", factor: 250 },
  { fromUnit: "勺", toUnit: "mL", factor: 15 },
];
