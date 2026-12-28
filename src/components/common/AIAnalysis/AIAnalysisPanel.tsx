import type React from "react";
import type { AIAnalysisType } from "../../../types";

interface AIAnalysisProps {
  analysisType: AIAnalysisType;
  context: Record<string, unknown>;
  networkName: string;
  networkCurrency: string;
  cacheKey: string;
}

// OmegaXi release scope: AI analysis is not enabled. Analysis belongs to OmegaPsi.
const AIAnalysisPanel: React.FC<AIAnalysisProps> = () => null;
export default AIAnalysisPanel;
