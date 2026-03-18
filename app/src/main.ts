import { UserRepositoryPrisma } from "./user/repository/user.repository";
import prisma from "./lib/prisma";
import { ApiExpress } from "./infra/api/express";
import { ProductRepositoryPrisma } from "./product/repository/product.repository";
import { MovementRepository } from "./movement/repository/movement.repository";
import { PDFService } from "./services/pdf.service";
import { OrchestratorUsecase } from "./orchestrator/usecase/orchestrator.usecase";
import { AuthUserUsecase } from "./user/usecases/auth-user.usecase";
import { GeminiService } from "./services/agent-ai.service";
import { RedisService } from "./services/redis.service";
import Redis from "ioredis";
import { EvolutionService } from "./services/evolution-service";
import { OrchestratorWebhookRoute } from "./orchestrator/routes/webhook-oschestrator.express";
import { TenantRepositoryPrisma } from "./tenant/repository/tenant.repository";
import { XLSXService } from "./services/xlsx.service";
import { OpenAIWhisperService } from "./services/openai-whisper.service";

// Server configuration
const port = process.env.PORT ? parseInt(process.env.PORT) : 4000;

// User
const uRepository = UserRepositoryPrisma.create(prisma);
const authUsecase = AuthUserUsecase.create(uRepository);

// Product
const pRepository = ProductRepositoryPrisma.create(prisma);

// Movement
const mRepository = MovementRepository.create(prisma);

// Services
const pdfService = PDFService.create();
const xlsxService = XLSXService.create();
const evolutionService = EvolutionService.create();
const openaiWhisperService = OpenAIWhisperService.create();

// AI
const geminiService = GeminiService.create(
  process.env.GEMINI_API_KEY!,
  "how-to-correctly-interpret-user-messages.md",
);

// Redis
// Tip: Add retryStrategy to avoid crashing the app if Redis takes time to start
const redis = new Redis({
  host: process.env.REDIS_HOST || "redis",
  port: Number(process.env.REDIS_PORT) || 6379,
  password: "default",
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});
const redisService = RedisService.create(redis);

// Tenant
const tRepository = TenantRepositoryPrisma.create(prisma);

// Orchestrator
const orchestratorUsecase = OrchestratorUsecase.create(
  geminiService,
  redisService,
  evolutionService,
  tRepository,
  pRepository,
  mRepository,
  pdfService,
  xlsxService,
);

const webhookOrchestratorRoute = OrchestratorWebhookRoute.create(
  authUsecase,
  orchestratorUsecase,
  openaiWhisperService,
);

// API
const api = ApiExpress.create([webhookOrchestratorRoute]);

api.start(port);
