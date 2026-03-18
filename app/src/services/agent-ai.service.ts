// nesse arquivo eu defino como passo os valores para a IA
// também é definido como é retornado os dados para que o
// sistema possa processar esses dados e agir de acordo
// input (user/system) -> AI -> defined output

import { GenerativeModel, GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";
import { AgentAI } from "../interfaces/agente-ai";
import { MovementSituation, MovementType } from "../movement/types";

// Definição dos tipos de dados de saída
export type AgentAICreateProductData = {
  products: {
    genericName: string;
    unitOfMeasurement: string | null;
  }[];
};
export type AgentAICreateMovementData = {
  genericName: string | null;
  internalCode: number | null;
  movements: {
    type: MovementType;
    situation: MovementSituation;
    responsibleUserId: string;
    quantity: number;
    description: string | null;
    movementDate: string;
  }[];
};
export type AgentAIMovementReportData = {
  firstDate: string;
  lastDate: string;
};
export type AgentAISearchProductData = {
  // if the user is searching for a specific name
  genericName: string | null;
  // if the user is searching for multiple specific products like, 'i want jeans and shirts' so the AI is going to get the 'jeans' and 'shirts' as keywords
  keywords: string[] | null;
};
export type AgentAIMessageData = { message: string };

// Contrato de saída estruturado para o Dispatcher

export type AgentAIOutput =
  | { action: "MESSAGE"; data: AgentAIMessageData }
  | {
      action: "CREATE_PRODUCTS";
      data: AgentAICreateProductData;
    }
  | {
      action: "GET_PRODUCTS";
      data: AgentAISearchProductData;
    }
  | {
      action: "CREATE_MOVEMENTS";
      data: AgentAICreateMovementData;
    }
  | {
      action: "GENERATE_REPORT";
      data: AgentAIMovementReportData;
    };

export type AgentAIInput = {
  userMessage: string;
  history: any[]; // Histórico recuperado do Redis
};

export class GeminiService implements AgentAI<AgentAIInput, AgentAIOutput> {
  private model: GenerativeModel;

  private constructor(
    private readonly genAI: GoogleGenerativeAI,
    systemInstructionPath: string,
  ) {
    const instructions = this.loadSystemInstructions(systemInstructionPath);

    this.model = this.genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: instructions,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.4,
      },
    });
  }

  public static create(
    apiKey: string,
    instructionFileName: string,
  ): GeminiService {
    const genAI = new GoogleGenerativeAI(apiKey);

    const instructionPath = path.resolve(
      process.cwd(),
      "instructions",
      instructionFileName,
    );

    return new GeminiService(genAI, instructionPath);
  }

  private loadSystemInstructions(filePath: string): string {
    try {
      if (!fs.existsSync(filePath)) {
        console.warn(`Instructions file not found: ${filePath}`);
        return "";
      }

      const systemInstructionsTemplate = fs.readFileSync(filePath, "utf-8");

      // Gera a data no formato ISO (YYYY-MM-DD)
      const currentDate = new Date().toISOString().split("T")[0];
      return systemInstructionsTemplate.replace(
        "{{ currentDate }}",
        currentDate,
      );
    } catch (error) {
      console.error("Error reading instructions file:", error);
      return "";
    }
  }

  public async execute({
    userMessage,
    history,
  }: AgentAIInput): Promise<AgentAIOutput> {
    try {
      // Inicia o chat com o histórico que o Orchestrator buscou no Redis
      const chat = this.model.startChat({
        history: history,
        generationConfig: {
          maxOutputTokens: 4000,
          temperature: 0.1,
        },
      });

      const result = await chat.sendMessage(userMessage);
      const responseText = result.response.text();

      // Converte a string da IA para o objeto JSON que o Dispatcher espera

      // 1. Tenta encontrar um bloco de JSON na resposta (Regex brava)
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);

      if (jsonMatch) {
        const actionData = JSON.parse(jsonMatch[0]);
        return actionData;
      }

      // 2. Se não achou JSON, mas o bot mandou texto, assume que é uma mensagem
      // Isso protege você mesmo quando ela ignora a action "MESSAGE"
      return {
        action: "MESSAGE",
        data: { message: responseText.trim() },
      };
    } catch (error) {
      console.error("Erro na execução do GeminiService:", error);

      // Retorno de fallback caso a IA falhe ou o JSON venha corrompido
      return {
        action: "MESSAGE",
        data: {
          message: "Desculpe, tive um problema ao processar sua solicitação.",
        },
      };
    }
  }
}
