import Redis from "ioredis";

export class RedisService {
  private constructor(private readonly redis: Redis) {}

  public static create(redis: Redis): RedisService {
    return new RedisService(redis);
  }

  public async getChatContext(jid: string) {
    const key = `chat_history:${jid}`;

    const historyRaw = await this.redis.lrange(key, 0, -1);

    const history = historyRaw.map((item) => JSON.parse(item));

    return history;
  }

  public async saveChatContextForGemini(
    jid: string,
    userMessage: string,
    modelResponse: string,
  ): Promise<void> {
    const key = `chat_history:${jid}`;

    // 1. Criamos os objetos no formato oficial do Google Generative AI
    const userEntry = JSON.stringify({
      role: "user",
      parts: [{ text: userMessage }],
    });

    const modelEntry = JSON.stringify({
      role: "model",
      parts: [{ text: modelResponse }],
    });

    try {
      await this.redis.rpush(key, userEntry, modelEntry);

      // 3. Mantemos apenas as últimas 10 mensagens
      // LTRIM corta a lista. O índice -10 até -1 garante os 10 itens mais recentes.
      await this.redis.ltrim(key, -10, -1);

      // Opcional: Define uma expiração de 24h para não entulhar o Redis com chats velhos
      await this.redis.expire(key, 10800);
    } catch (error) {
      console.error(
        `Erro while trying to update new context on chat: ${jid}:`,
        error,
      );
    }
  }
}
