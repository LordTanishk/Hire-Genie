import { create } from "zustand";

interface AnalysisStore {
  analysis: any | null;
  setAnalysis: (data: any) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const useAnalysisStore = create<AnalysisStore>((set) => ({
  analysis: null,
  setAnalysis: (data) => set({ analysis: data }),
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
}));
