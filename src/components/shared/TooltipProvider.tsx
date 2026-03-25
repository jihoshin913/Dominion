import { createContext, useContext, type ReactNode } from 'react';

const TooltipContext = createContext<null>(null);

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipContext.Provider value={null}>
      {children}
    </TooltipContext.Provider>
  );
}

export function useTooltipContext() {
  return useContext(TooltipContext);
}
