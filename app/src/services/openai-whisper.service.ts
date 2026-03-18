import OpenAI, { toFile } from "openai";

export class OpenAIWhisperService {
  private openai: OpenAI;

  private constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY, // Certifique-se de ter essa env
    });
  }

  public static create(): OpenAIWhisperService {
    return new OpenAIWhisperService();
  }

  /**
   * Transcreve um áudio a partir de um Buffer
   * @param audioBuffer O buffer do áudio vindo do Webhook
   * @param fileName Nome do arquivo (opcional, mas ajuda a definir o formato)
   */
  public async execute(
    audioBuffer: Buffer,
    fileName: string = "audio.ogg",
  ): Promise<string> {
    try {
      console.log(`DEBUG: Iniciando transcrição do arquivo ${fileName}...`);

      // O Whisper exige um objeto 'File'. A função 'toFile' da SDK
      // converte o Buffer sem precisar salvar nada no seu disco físico.
      const file = await toFile(audioBuffer, fileName);

      const transcription = await this.openai.audio.transcriptions.create({
        file: file,
        model: "whisper-1",
        language: "pt", // Opcional: força o português para maior precisão
        response_format: "text", // Retorna diretamente a string da transcrição
      });

      console.log("DEBUG: Transcrição concluída com sucesso.");

      // Se response_format for 'text', a tipagem da SDK pode reclamar,
      // então tratamos o retorno como string.
      return transcription as unknown as string;
    } catch (error: any) {
      console.error("DEBUG: Erro no WhisperService:", error?.message || error);
      throw new Error("Falha ao transcrever áudio com OpenAI Whisper.");
    }
  }
}
