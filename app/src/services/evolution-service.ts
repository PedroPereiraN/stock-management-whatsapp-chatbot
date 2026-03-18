import axios from "axios";

export class EvolutionService {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly instance: string;

  private constructor() {
    this.baseUrl = process.env.EVOLUTION_URL!; // Ex: http://localhost:8080
    this.apiKey = process.env.EVOLUTION_API_KEY!;
    this.instance = process.env.EVOLUTION_INSTANCE!; // Nome da sua instância
  }

  public static create(): EvolutionService {
    return new EvolutionService();
  }

  public async sendText(jid: string, text: string) {
    await axios.post(
      `${this.baseUrl}/message/sendText/${this.instance}`,
      {
        number: jid,
        text: text,
      },
      { headers: { apikey: this.apiKey } },
    );
  }

  public async sendMedia(jid: string, base64: string, fileName: string) {
    const cleanJid = jid.split("@")[0];

    try {
      await axios.post(
        `${this.baseUrl}/message/sendMedia/${this.instance}`,
        {
          number: cleanJid, // Algumas versões usam 'remoteJid'
          mediatype: "document",
          fileName: fileName,
          caption: "Relatório solicitado.",
          media: base64,
        },
        {
          headers: { apikey: this.apiKey, "Content-Type": "application/json" },
        },
      );
    } catch (error: any) {
      console.error(
        "❌ Erro Evolution API:",
        error.response?.data || error.message,
      );
      throw error;
    }
  }
}
