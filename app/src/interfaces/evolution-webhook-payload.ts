export interface EvolutionWebhookPayload {
  event: string;
  instance: string;
  data: {
    key: {
      remoteJid: string;
      fromMe: boolean;
      id: string;
    };
    pushName: string;
    message: {
      conversation?: string;
      extendedTextMessage?: { text: string };
      // Adicionado suporte para áudio
      audioMessage?: {
        url?: string;
        mimetype?: string; // Geralmente "audio/ogg; codecs=opus"
        seconds?: number;
        fileLength?: string | number;
        caption?: string;
        ptt?: boolean; // True se for mensagem de voz, False se for arquivo de áudio
        // A Evolution costuma injetar o base64 aqui se habilitado
        base64?: string;
      };
    };
    messageType:
      | "conversation"
      | "extendedTextMessage"
      | "audioMessage"
      | string;
    // Campo comum na Evolution para facilitar o acesso à mídia
    base64?: string;
    apikey: string;
  };
}
