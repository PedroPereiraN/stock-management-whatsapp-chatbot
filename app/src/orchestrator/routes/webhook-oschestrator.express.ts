import { Request, Response } from "express";
import { HttpMethod, Route } from "../../infra/api/route";
import { OrchestratorUsecase } from "../usecase/orchestrator.usecase";
import { EvolutionWebhookPayload } from "../../interfaces/evolution-webhook-payload";
import { OpenAIWhisperService } from "../../services/openai-whisper.service";
import axios from "axios";
import { AuthUserUsecase } from "../../user/usecases/auth-user.usecase";

export class OrchestratorWebhookRoute implements Route {
  private constructor(
    private readonly path: string,
    private readonly method: HttpMethod,
    private readonly authUserUsecase: AuthUserUsecase,
    private readonly orchestratorUsecase: OrchestratorUsecase,
    private readonly openaiWhisperService: OpenAIWhisperService,
  ) {}

  public static create(
    authUserUsecase: AuthUserUsecase,
    usecase: OrchestratorUsecase,
    openaiWhisperService: OpenAIWhisperService,
  ): OrchestratorWebhookRoute {
    return new OrchestratorWebhookRoute(
      "/orchestrator/webhook",
      HttpMethod.POST,
      authUserUsecase,
      usecase,
      openaiWhisperService,
    );
  }

  public getHandler() {
    return async (request: Request, response: Response) => {
      const payload = request.body as EvolutionWebhookPayload;
      const userPhone = payload.data.key.remoteJid.split("@")[0];
      let userMessage = "";

      // Authenticate user by phone number
      const { user } = await this.authUserUsecase.execute({ phone: userPhone });

      if (!user) {
        console.log("User not found");
        response.sendStatus(201);
        return;
      }

      // Ignore messages sent by the bot itself
      if (payload.data.key.fromMe) {
        response.sendStatus(201);
        return;
      }

      // Handle text messages
      if (
        payload.data.messageType === "conversation" ||
        payload.data.messageType === "extendedTextMessage"
      ) {
        const text =
          payload.data.message.conversation ||
          payload.data.message.extendedTextMessage?.text ||
          "";

        // Only process messages that start with "."
        if (!text.startsWith(".")) {
          console.log("Text message ignored (not a command)");
          response.sendStatus(201);
          return;
        }

        userMessage = text;
      }

      // Handle audio messages
      if (payload.data.messageType === "audioMessage") {
        const instanceName = payload.instance;
        const evolutionUrl = process.env.EVOLUTION_URL;
        const apiKey = process.env.EVOLUTION_API_KEY;

        try {
          console.log(
            `DEBUG: Attempting getBase64FromMediaMessage route for message ID ${payload.data.key.id}`,
          );

          const mediaResponse = await axios.post(
            `${evolutionUrl}/chat/getBase64FromMediaMessage/${instanceName}`,
            {
              message: {
                key: {
                  id: payload.data.key.id,
                },
              },
              convertToMp4: false,
            },
            { headers: { apikey: apiKey } },
          );

          const base64Data =
            typeof mediaResponse.data === "string"
              ? mediaResponse.data
              : mediaResponse.data.base64;

          if (!base64Data) {
            throw new Error("The API did not return base64 data.");
          }

          // Remove data URI prefix if present
          const cleanBase64 = base64Data.includes(",")
            ? base64Data.split(",")[1]
            : base64Data;

          const audioBuffer = Buffer.from(cleanBase64, "base64");

          // Transcribe audio using Whisper
          userMessage = await this.openaiWhisperService.execute(audioBuffer);
        } catch (error: any) {
          console.error("ERROR:", error.response?.status || error.message);
          response.sendStatus(201);
          return;
        }
      }

      // Ignore empty messages
      if (!userMessage || userMessage.trim() === "") {
        response.sendStatus(201);
        return;
      }

      // Execute the orchestrator use case
      try {
        await this.orchestratorUsecase.execute({
          jid: payload.data.key.remoteJid,
          user,
          userMessage,
        });

        response.status(201).send();
        return;
      } catch (err: any) {
        console.error("ERROR IN USECASE:", err.message);
        response.status(500).json({
          message: "Internal processing error",
          details: err.message,
        });
        return;
      }
    };
  }

  public getPath(): string {
    return this.path;
  }

  public getMethod(): HttpMethod {
    return this.method;
  }
}
