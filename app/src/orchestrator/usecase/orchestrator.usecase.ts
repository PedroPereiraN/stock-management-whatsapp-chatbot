import { GeminiService } from "../../services/agent-ai.service";
import { RedisService } from "../../services/redis.service";
import { Usecase } from "../../interfaces/usecase";
import { OrchestratorInputDto, OrchestratorOutputDto } from "../dtos";
import { EvolutionService } from "../../services/evolution-service";
import { ProductGateway } from "../../product/domain/gateway/product.gateway";
import { MovementGateway } from "../../movement/domain/gateway/movement.gateway";
import {
  CreateProductInputDto,
  CreateProductOutputDto,
  GetProductsInputDto,
  GetProductsOutputDto,
} from "../../product/dtos";
import { Product } from "../../product/domain/entity/product.entity";
import {
  CreateMovementInputDto,
  CreateMovementOutputDto,
  GenerateMovementPdfInputDto,
  GenerateMovementPdfOutputDto,
} from "../../movement/dtos";
import { Movement } from "../../movement/domain/entity/movement.entity";
import { PDFService } from "../../services/pdf.service";
import { ExecuteTechnicalActionOutput } from "../types";
import { TenantGateway } from "../../tenant/domain/gateway/tenant.gateway";
import { User } from "../../user/domain/entity/user.entity";
import { XLSXService } from "../../services/xlsx.service";

export class OrchestratorUsecase implements Usecase<
  OrchestratorInputDto,
  OrchestratorOutputDto
> {
  private constructor(
    private readonly geminiService: GeminiService,
    private readonly redisService: RedisService,
    private readonly evolutionService: EvolutionService,
    private readonly tenantGateway: TenantGateway,
    private readonly productGateway: ProductGateway,
    private readonly movementGateway: MovementGateway,
    private readonly pdfService: PDFService,
    private readonly xlsxService: XLSXService,
  ) {}

  // --- STATIC FACTORY ---

  public static create(
    geminiService: GeminiService,
    redisService: RedisService,
    evolutionService: EvolutionService,
    tenantGateway: TenantGateway,
    productGateway: ProductGateway,
    movementGateway: MovementGateway,
    pdfService: PDFService,
    xlsxService: XLSXService,
  ): OrchestratorUsecase {
    return new OrchestratorUsecase(
      geminiService,
      redisService,
      evolutionService,
      tenantGateway,
      productGateway,
      movementGateway,
      pdfService,
      xlsxService,
    );
  }

  // --- PUBLIC METHODS ---

  public async execute({
    jid,
    user,
    userMessage,
  }: OrchestratorInputDto): Promise<void> {
    const history = await this.redisService.getChatContext(jid);
    const aiOutput = await this.geminiService.execute({ userMessage, history });

    if (aiOutput.action === "MESSAGE") {
      await this.finalize(jid, userMessage, aiOutput.data.message);
      return;
    }

    const technicalResult: any = await this.executeTechnicalAction(
      aiOutput,
      user,
    );

    if (Buffer.isBuffer(technicalResult.outputInfo.buffer)) {
      await this.evolutionService.sendMedia(
        jid,
        technicalResult.outputInfo.buffer.toString("base64"),
        `report.${technicalResult.outputInfo.type}`,
      );
    } else {
      const naturalMessage = await this.generateNaturalResponse(
        userMessage,
        technicalResult,
        history,
      );

      await this.finalize(jid, userMessage, naturalMessage);
    }
  }

  // --- ORCHESTRATION ---

  private async executeTechnicalAction(
    aiOutput: any,
    user: User,
  ): Promise<ExecuteTechnicalActionOutput> {
    const { action, data } = aiOutput;
    const tenantId = user.tenantId;

    switch (action) {
      case "GET_PRODUCTS": {
        const products = await this.getProducts({ ...data, tenantId });

        return {
          action,
          outputInfo: products,
          success: true,
        };
      }

      case "CREATE_PRODUCTS": {
        const createProductsOutput = await this.createProducts(
          data.products.map((p: any) => ({ ...p, tenantId })),
        );

        return {
          action,
          outputInfo: createProductsOutput,
          success: true,
        };
      }

      case "CREATE_MOVEMENTS": {
        const createMovementsOutput: any[] = [];

        for (const createMovementData of data.values) {
          const { genericName, internalCode, movements } = createMovementData;

          if (!genericName && !internalCode) {
            return {
              action,
              error:
                "Generic name and internal code were not informed, could not find a product to create the movement.",
              success: false,
              supportingData: null,
            };
          }

          const listOfProducts = await this.getProducts({
            internalCodes: [internalCode],
            genericNames: [genericName],
            tenantId: tenantId,
            keywords: null,
          });

          const product = listOfProducts.items[0];

          if (!product) {
            return {
              action,
              error:
                "Could not find a product with the informed internal code or generic name.",
              success: false,
              supportingData: null,
            };
          }

          if (Array.isArray(product)) {
            return {
              action,
              success: false,
              error:
                "Could not find a specific product to create the movement, multiple products found instead.",
              supportingData: {
                productsFound: product,
              },
            };
          }

          const createdMovements = await this.createMovements(
            movements.map((m: any) => ({
              ...m,
              tenantId,
              productId: product.id,
              responsibleUserId: user.id,
            })),
          );

          createMovementsOutput.push({
            genericName,
            internalCode,
            createdMovements,
          });
        }

        return {
          action,
          success: true,
          outputInfo: `Number of movements created: ${createMovementsOutput.length}`,
        };
      }

      case "MOVEMENT_REPORT": {
        const payload = await this.movementReport({
          tenantId,
          ...data,
        });

        return {
          action,
          success: true,
          outputInfo: payload,
        };
      }

      default:
        return {
          action,
          error: "Unknown action.",
          success: false,
          supportingData: null,
        };
    }
  }

  /**
   * Sends the raw technical result back to the AI to generate a natural language response.
   */
  private async generateNaturalResponse(
    userMessage: string,
    technicalResult: any,
    history: any[],
  ): Promise<string> {
    const feedbackPrompt = `
      # SYSTEM TECHNICAL DATA
      ${JSON.stringify(technicalResult)}

      # TASK
      1. The user asked: "${userMessage}"
      2. Based on the technical result above, create a short, natural, and professional response.
      3. If successful, confirm the operation. If there is an error (e.g., product not found or duplicate), ask the user for clarification.
      4. If the result is a list of products, format it in a readable way.
      5. Respond ONLY with the JSON for the "MESSAGE" action.
    `;

    const response = (await this.geminiService.execute({
      userMessage: feedbackPrompt,
      history,
    })) as { data: { message: string } };

    return response.data.message;
  }

  /**
   * Sends the final message to the user and saves the conversation context.
   */
  private async finalize(
    jid: string,
    userMsg: string,
    aiMsg: string,
  ): Promise<void> {
    console.log(`[BOT]: ${aiMsg}`);
    await this.evolutionService.sendText(jid, aiMsg);
    await this.redisService.saveChatContextForGemini(jid, userMsg, aiMsg);
  }

  // --- PRIVATE DOMAIN METHODS ---

  private async createProducts(
    values: CreateProductInputDto[],
  ): Promise<CreateProductOutputDto[]> {
    const products = values.map((value) => Product.create(value));
    const output = await this.productGateway.saveMultiple(products);

    return output.map((product) => ({
      internalCode: product.internalCode,
      id: product.id,
      genericName: product.genericName,
    }));
  }

  private async getProducts(
    data: GetProductsInputDto,
  ): Promise<GetProductsOutputDto> {
    const products = await this.productGateway.getProducts({ ...data });

    return {
      items: products.map((product) => ({
        id: product.id,
        genericName: product.genericName,
        internalCode: product.internalCode,
        totalQuantityOfInputs: product.totalQuantityOfInputs,
        totalQuantityOfOutputs: product.totalQuantityOfOutputs,
        balance: product.balance,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      })),
    };
  }

  private async createMovements(
    values: CreateMovementInputDto[],
  ): Promise<CreateMovementOutputDto[]> {
    const movements = values.map((value) =>
      Movement.create({
        ...value,
        movementDate: new Date(value.movementDate).toISOString(),
      }),
    );

    await this.movementGateway.saveMultiple({ movements });

    return movements.map((movement) => ({
      id: movement.id,
      movementDate: movement.movementDate,
      situation: movement.situation,
      quantity: movement.quantity,
    }));
  }

  private async movementReport({
    tenantId,
    firstDate,
    lastDate,
    type,
    productsGenericNames,
    productsInternalCodes,
    productsKeywords,
  }: GenerateMovementPdfInputDto): Promise<GenerateMovementPdfOutputDto> {
    const tenant = await this.tenantGateway.findById(tenantId);

    if (!tenant) {
      throw new Error("Tenant not found.");
    }

    const { items: products } = await this.getProducts({
      tenantId,
      genericNames: productsGenericNames,
      internalCodes: productsInternalCodes,
      keywords: productsKeywords,
    });

    const first = new Date(firstDate);
    first.setHours(0, 0, 0, 0);

    const last = new Date(lastDate);
    last.setHours(23, 59, 59, 999);

    const movements = await this.movementGateway.getMovementsByPeriod({
      tenantId,
      firstDate: first,
      lastDate: last,
      productsIds: products.map((p) => p.id),
    });

    if (type === "xlsx") {
      const buffer = await this.xlsxService.execute(
        movements,
        tenant,
        first,
        last,
      );

      return { type, buffer };
    }

    const buffer = await this.pdfService.execute(
      this.pdfService.generateMovementContent(movements, tenant, first, last),
    );

    return { type, buffer };
  }
}
