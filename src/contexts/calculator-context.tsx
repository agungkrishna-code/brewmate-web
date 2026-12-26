/** Keeps the calculator's plan while the user visits other pages. */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useBrewPlan, type BrewPlan } from '@/hooks/use-brew-plan';

interface CalculatorValue {
  plan: BrewPlan;
  /** Null until the user picks one here; the page then suggests the usual grinder. */
  grinderId: string | null;
  setGrinderId: (id: string | null) => void;
  grindSetting: number | null;
  setGrindSetting: (setting: number | null) => void;
}

const CalculatorContext = createContext<CalculatorValue | null>(null);

export function CalculatorProvider({ children }: { children: ReactNode }) {
  const plan = useBrewPlan();
  const [grinderId, setGrinderId] = useState<string | null>(null);
  const [grindSetting, setGrindSetting] = useState<number | null>(null);
  const value = useMemo(
    () => ({ plan, grinderId, setGrinderId, grindSetting, setGrindSetting }),
    [plan, grinderId, grindSetting]
  );
  return <CalculatorContext.Provider value={value}>{children}</CalculatorContext.Provider>;
}

export function useCalculator(): CalculatorValue {
  const context = useContext(CalculatorContext);
  if (!context) throw new Error('useCalculator must be used inside CalculatorProvider');
  return context;
}
