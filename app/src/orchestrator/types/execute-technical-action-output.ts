import { AIActions } from "../../utils/types";

export type ExecuteTechnicalActionOutput =
  | {
      success: true;
      action: AIActions;
      outputInfo: any | Buffer;
    }
  | {
      success: false;
      action: AIActions;
      supportingData: any | null;
      error: string;
    };
