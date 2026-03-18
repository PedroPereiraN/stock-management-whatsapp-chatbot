import pdfmake from "pdfmake";
import { TDocumentDefinitions } from "pdfmake/interfaces";
import { GetMovementOutputDto } from "../movement/dtos";
import { numberMask } from "../utils/masks";
import path from "path";
import { translateMovementSituationToPtBr } from "../utils/translate-movement-situation";
import { Tenant } from "../tenant/domain/entity/tenant.entity";
//import { writeFileSync, mkdirSync, existsSync } from "node:fs";
//import { join } from "node:path";

export class PDFService {
  private fonts = {
    Roboto: {
      normal: path.join(process.cwd(), "src", "fonts", "Roboto-Black.ttf"),
      bold: path.join(process.cwd(), "src", "fonts", "Roboto-Bold.ttf"),
      italics: path.join(
        process.cwd(),
        "src",
        "fonts",
        "Roboto-BlackItalic.ttf",
      ),
      bolditalics: path.join(
        process.cwd(),
        "src",
        "fonts",
        "Roboto-BoldItalic.ttf",
      ),
    },
  };

  private constructor() {}

  public static create(): PDFService {
    return new PDFService();
  }

  public generateMovementContent(
    movements: GetMovementOutputDto[],
    tenant: Tenant,
    firstDate: Date,
    lastDate: Date,
  ): TDocumentDefinitions {
    // 1. Lógica de Agregação de Totais
    const statsByProduct = new Map<
      string,
      {
        name: string;
        code: number;
        inCount: number;
        outCount: number;
        inQty: number;
        outQty: number;
      }
    >();

    let grandTotal = { inCount: 0, outCount: 0, inQty: 0, outQty: 0 };

    movements.forEach((m) => {
      const pId = m.product.internalCode.toString();
      if (!statsByProduct.has(pId)) {
        statsByProduct.set(pId, {
          name: m.product.genericName,
          code: m.product.internalCode,
          inCount: 0,
          outCount: 0,
          inQty: 0,
          outQty: 0,
        });
      }

      const stats = statsByProduct.get(pId)!;
      const qty = m.quantity || 0;

      if (m.type === "input") {
        stats.inCount++;
        stats.inQty += qty;
        grandTotal.inCount++;
        grandTotal.inQty += qty;
      } else {
        stats.outCount++;
        stats.outQty += qty;
        grandTotal.outCount++;
        grandTotal.outQty += qty;
      }
    });

    // 2. Montagem da Tabela de Detalhes
    const tableBody: any[][] = [
      [
        { text: "Data", style: "tableHeader" },
        { text: "Tipo", style: "tableHeader" },
        { text: "Situação", style: "tableHeader" },
        { text: "Produto", style: "tableHeader" },
        { text: "Qtd", style: "tableHeader" },
        { text: "U.M", style: "tableHeader" },
        { text: "Responsável", style: "tableHeader" },
      ],
    ];

    movements.forEach((m) => {
      tableBody.push([
        {
          text: new Date(m.createdAt).toLocaleDateString("pt-BR"),
          fontSize: 10,
        },
        {
          text: m.type === "input" ? "ENTRADA" : "SAÍDA",
          style: m.type === "input" ? "typeInput" : "typeOutput",
        },
        {
          text: (
            translateMovementSituationToPtBr(m.situation) || ""
          ).toUpperCase(),
          fontSize: 9,
          italics: true,
        },
        {
          text: `${m.product.internalCode} - ${m.product.genericName}`,
          fontSize: 10,
        },
        {
          text: numberMask(m.quantity || 0, 2),
          fontSize: 10,
          alignment: "center",
        },
        { text: m.product?.unitOfMeasurement || "---", fontSize: 10 },
        { text: m.responsibleUser?.name ?? "---", fontSize: 10 },
      ]);
    });

    // 3. Montagem da Tabela de Totais por Produto
    const productTotalsBody: any[][] = [
      // Linha 1 do Cabeçalho
      [
        { text: "Produto", style: "tableHeader", rowSpan: 2 },
        { text: "Entradas", style: "tableHeader", colSpan: 2 },
        {}, // Placeholder Entradas
        { text: "Saídas", style: "tableHeader", colSpan: 2 },
        {}, // Placeholder Saídas
        { text: "Total Acumulado", style: "tableHeader", colSpan: 2 }, // Colunas 6 e 7
        {}, // Placeholder Total
      ],
      // Linha 2 do Cabeçalho
      [
        {}, // Placeholder Produto (rowSpan)
        { text: "Movim.", style: "tableHeader" },
        { text: "Soma Qtd", style: "tableHeader" },
        { text: "Movim.", style: "tableHeader" },
        { text: "Soma Qtd", style: "tableHeader" },
        { text: "Movim.", style: "tableHeader" }, // Sub-coluna 1 do Total
        { text: "Soma Qtd", style: "tableHeader" }, // Sub-coluna 2 do Total
      ],
    ];

    // Inserção dos dados (Garantindo 7 colunas exatas)
    statsByProduct.forEach((s) => {
      productTotalsBody.push([
        { text: `${s.code} - ${s.name}`, fontSize: 10 },
        { text: s.inCount, alignment: "center" },
        { text: numberMask(s.inQty, 2), alignment: "right" },
        { text: s.outCount, alignment: "center" },
        { text: numberMask(s.outQty, 2), alignment: "right" },
        { text: s.inCount + s.outCount, alignment: "center", bold: true }, // Coluna 6
        {
          text: numberMask(s.inQty - s.outQty, 2),
          alignment: "right",
          bold: true,
        }, // Coluna 7
      ]);
    });

    const tenantName = tenant?.name || "Nome de empresa não informado.";

    return {
      content: [
        { text: tenantName.toUpperCase(), style: "companyTitle" },
        { text: "RELATÓRIO DE MOVIMENTAÇÕES DE ESTOQUE", style: "header" },
        {
          text: `PERÍODO: ${firstDate.toLocaleDateString("pt-BR")} até ${lastDate.toLocaleDateString("pt-BR")}`,
          style: "periodHeader",
        }, // INFORMAÇÃO DO PERÍODO ADICIONADA
        {
          text: `Gerado em: ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} (Horário de Brasília)`,
          style: "subheader",
        },

        // TABELA DE DETALHES
        { text: "1. DETALHAMENTO DAS MOVIMENTAÇÕES", style: "sectionTitle" },
        {
          style: "tableExample",
          table: {
            headerRows: 1,
            widths: ["auto", "auto", "auto", "*", "auto", "auto", "auto"],
            body: tableBody,
          },
          layout: "lightHorizontalLines",
        },

        // TABELA DE TOTAIS POR PRODUTO
        {
          text: "2. RESUMO POR PRODUTO",
          style: "sectionTitle",
          pageBreak: "before",
        },
        {
          style: "tableExample",
          table: {
            headerRows: 2,
            widths: ["*", "auto", "auto", "auto", "auto", "auto", "auto"],
            body: productTotalsBody,
          },
          layout: "lightHorizontalLines",
        },

        // RESUMO GERAL
        { text: "3. TOTAIS GERAIS DO PERÍODO", style: "sectionTitle" },
        {
          style: "summaryBox",
          table: {
            widths: ["*", "*", "*"],
            body: [
              [
                { text: "TIPO", style: "tableHeader" },
                { text: "TOTAL MOVIMENTAÇÕES", style: "tableHeader" },
                { text: "SOMA QUANTIDADES", style: "tableHeader" },
              ],
              [
                { text: "ENTRADAS", style: "typeInput" },
                { text: grandTotal.inCount, alignment: "center" },
                { text: numberMask(grandTotal.inQty, 2), alignment: "right" },
              ],
              [
                { text: "SAÍDAS", style: "typeOutput" },
                { text: grandTotal.outCount, alignment: "center" },
                { text: numberMask(grandTotal.outQty, 2), alignment: "right" },
              ],
              [
                { text: "TOTAL GERAL", bold: true, fillColor: "#eeeeee" },
                {
                  text: grandTotal.inCount + grandTotal.outCount,
                  bold: true,
                  alignment: "center",
                  fillColor: "#eeeeee",
                },
                {
                  text: numberMask(grandTotal.inQty - grandTotal.outQty, 2),
                  alignment: "center",
                  fillColor: "#eeeeee",
                },
              ],
            ],
          },
        },
      ],
      styles: {
        header: {
          fontSize: 18,
          bold: true,
          margin: [0, 0, 0, 5],
          color: "#2c3e50",
        },
        periodHeader: {
          fontSize: 12,
          bold: true,
          color: "#2c3e50",
          margin: [0, 0, 0, 5],
        },
        subheader: { fontSize: 10, italics: true, margin: [0, 0, 0, 20] },
        sectionTitle: {
          fontSize: 14,
          bold: true,
          color: "#2c3e50",
          margin: [0, 15, 0, 5],
        },
        tableHeader: {
          bold: true,
          fontSize: 10,
          color: "white",
          fillColor: "#2c3e50",
          alignment: "center",
        },
        typeInput: { fontSize: 10, bold: true, color: "#27ae60" },
        typeOutput: { fontSize: 10, bold: true, color: "#c0392b" },
        tableExample: { margin: [0, 5, 0, 15] },
        summaryBox: { margin: [0, 5, 0, 15] },
        companyTitle: { fontSize: 12, bold: true, color: "#7f8c8d" },
      },
      defaultStyle: { font: "Roboto" },
    };
  }

  public async execute(
    documentDefinitions: TDocumentDefinitions,
  ): Promise<Buffer> {
    console.log("DEBUG: Gerando PDF em memória...");

    try {
      pdfmake.addFonts(this.fonts);
      const pdf = pdfmake.createPdf(documentDefinitions);

      // Obtém o buffer do PDF sem tocar no disco
      const buffer = await pdf.getBuffer();

      if (!buffer || buffer.length === 0) {
        throw new Error("Falha ao gerar o Buffer do PDF");
      }

      console.log(
        `DEBUG: PDF gerado com sucesso! Tamanho: ${(buffer.length / 1024).toFixed(2)} KB`,
      );

      return buffer;
    } catch (error) {
      console.error("DEBUG: Erro na geração do PDF:", error);
      throw error;
    }
  }
}
