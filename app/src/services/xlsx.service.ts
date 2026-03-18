import ExcelJS from "exceljs";
import { GetMovementOutputDto } from "../movement/dtos";
import { Tenant } from "../tenant/domain/entity/tenant.entity";
import { translateMovementSituationToPtBr } from "../utils/translate-movement-situation";

export class XLSXService {
  private constructor() {}

  public static create(): XLSXService {
    return new XLSXService();
  }

  /**
   * Orquestra a geração do Excel e retorna o Buffer
   */
  public async execute(
    movements: GetMovementOutputDto[],
    tenant: Tenant,
    firstDate: Date,
    lastDate: Date,
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Movimentações");

    // 1. Processamento de Dados (Mesma lógica do PDF)
    const { statsByProduct, grandTotal } = this.calculateStats(movements);

    // Configuração de colunas (larguras)
    worksheet.columns = [
      { width: 15 }, // A
      { width: 15 }, // B
      { width: 15 }, // C
      { width: 35 }, // D
      { width: 12 }, // E
      { width: 10 }, // F
      { width: 25 }, // G
    ];

    // 2. Cabeçalho do Relatório
    this.addHeader(worksheet, tenant, firstDate, lastDate);

    // 3. Tabela 1: Detalhamento
    this.addDetailsTable(worksheet, movements);

    // 4. Tabela 2: Resumo por Produto
    this.addProductSummaryTable(worksheet, statsByProduct);

    // 5. Tabela 3: Totais Gerais
    this.addGrandTotalsTable(worksheet, grandTotal);

    // Gera o buffer em memória
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private addHeader(
    sheet: ExcelJS.Worksheet,
    tenant: Tenant,
    first: Date,
    last: Date,
  ) {
    const tenantName = (tenant?.name || "EMPRESA NÃO INFORMADA").toUpperCase();

    const row1 = sheet.addRow([tenantName]);
    row1.font = { bold: true, size: 12, color: { argb: "FF7F8C8D" } };

    const row2 = sheet.addRow(["RELATÓRIO DE MOVIMENTAÇÕES DE ESTOQUE"]);
    row2.font = { bold: true, size: 16, color: { argb: "FF2C3E50" } };

    const row3 = sheet.addRow([
      `PERÍODO: ${first.toLocaleDateString("pt-BR")} até ${last.toLocaleDateString("pt-BR")}`,
    ]);
    row3.font = { bold: true, size: 11, color: { argb: "FF2C3E50" } };

    const row4 = sheet.addRow([
      `Gerado em: ${new Date().toLocaleString("pt-BR")}`,
    ]);
    row4.font = { italic: true, size: 10 };

    sheet.addRow([]); // Espaçador
  }

  private addDetailsTable(
    sheet: ExcelJS.Worksheet,
    movements: GetMovementOutputDto[],
  ) {
    sheet.addRow(["1. DETALHAMENTO DAS MOVIMENTAÇÕES"]).font = {
      bold: true,
      size: 13,
    };

    const headerRow = sheet.addRow([
      "Data",
      "Tipo",
      "Situação",
      "Produto",
      "Qtd",
      "U.M",
      "Responsável",
    ]);
    this.styleTableHeader(headerRow);

    movements.forEach((m) => {
      const row = sheet.addRow([
        new Date(m.createdAt).toLocaleDateString("pt-BR"),
        m.type === "input" ? "ENTRADA" : "SAÍDA",
        (translateMovementSituationToPtBr(m.situation) || "").toUpperCase(),
        `${m.product.internalCode} - ${m.product.genericName}`,
        m.quantity || 0,
        m.product?.unitOfMeasurement || "---",
        m.responsibleUser?.name ?? "---",
      ]);

      // Estilo condicional para Tipo (Entrada/Saída)
      const typeCell = row.getCell(2);
      typeCell.font = {
        bold: true,
        color: { argb: m.type === "input" ? "FF27AE60" : "FFC0392B" },
      };

      row.getCell(5).numFmt = "#,##0.00"; // Máscara de número
    });

    sheet.addRow([]); // Espaçador
  }

  private addProductSummaryTable(
    sheet: ExcelJS.Worksheet,
    stats: Map<string, any>,
  ) {
    sheet.addRow(["2. RESUMO POR PRODUTO"]).font = { bold: true, size: 13 };

    // Cabeçalho Complexo (Merge)
    const startRow = sheet.lastRow!.number + 1;
    const h1 = sheet.addRow([
      "Produto",
      "Entradas",
      "",
      "Saídas",
      "",
      "Total Acumulado",
      "",
    ]);
    const h2 = sheet.addRow([
      "",
      "Movim.",
      "Soma Qtd",
      "Movim.",
      "Soma Qtd",
      "Movim.",
      "Soma Qtd",
    ]);

    this.styleTableHeader(h1);
    this.styleTableHeader(h2);

    // Merges similares ao PDF (colSpan/rowSpan)
    sheet.mergeCells(startRow, 1, startRow + 1, 1); // Produto
    sheet.mergeCells(startRow, 2, startRow, 3); // Entradas
    sheet.mergeCells(startRow, 4, startRow, 5); // Saídas
    sheet.mergeCells(startRow, 6, startRow, 7); // Total Acumulado

    stats.forEach((s) => {
      const row = sheet.addRow([
        `${s.code} - ${s.name}`,
        s.inCount,
        s.inQty,
        s.outCount,
        s.outQty,
        s.inCount + s.outCount,
        s.inQty - s.outQty,
      ]);
      row.getCell(3).numFmt = "#,##0.00";
      row.getCell(5).numFmt = "#,##0.00";
      row.getCell(7).numFmt = "#,##0.00";
      row.getCell(6).font = { bold: true };
      row.getCell(7).font = { bold: true };
    });

    sheet.addRow([]);
  }

  private addGrandTotalsTable(sheet: ExcelJS.Worksheet, total: any) {
    sheet.addRow(["3. TOTAIS GERAIS DO PERÍODO"]).font = {
      bold: true,
      size: 13,
    };

    const h = sheet.addRow(["TIPO", "TOTAL MOVIMENTAÇÕES", "SOMA QUANTIDADES"]);
    this.styleTableHeader(h);

    const r1 = sheet.addRow(["ENTRADAS", total.inCount, total.inQty]);
    r1.getCell(1).font = { bold: true, color: { argb: "FF27AE60" } };

    const r2 = sheet.addRow(["SAÍDAS", total.outCount, total.outQty]);
    r2.getCell(1).font = { bold: true, color: { argb: "FFC0392B" } };

    const r3 = sheet.addRow([
      "TOTAL GERAL",
      total.inCount + total.outCount,
      total.inQty - total.outQty,
    ]);
    r3.eachCell((c) => {
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEEEEEE" },
      };
      c.font = { bold: true };
    });

    [r1, r2, r3].forEach((r) => {
      r.getCell(3).numFmt = "#,##0.00";
      r.getCell(2).alignment = { horizontal: "center" };
    });
  }

  private styleTableHeader(row: ExcelJS.Row) {
    row.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2C3E50" },
      };
      cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
      cell.alignment = { horizontal: "center", vertical: "middle" };
    });
  }

  private calculateStats(movements: GetMovementOutputDto[]) {
    const statsByProduct = new Map<string, any>();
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

    return { statsByProduct, grandTotal };
  }
}
