import { PrismaClient } from "@prisma/client/extension";
import { ProductGateway } from "../domain/gateway/product.gateway";
import { Product } from "../domain/entity/product.entity";
import { ProductProps } from "../types";
import { GetProductsInputDto } from "../dtos";

export class ProductRepositoryPrisma implements ProductGateway {
  private constructor(private readonly prismaClient: PrismaClient) {}

  public static create(client: PrismaClient) {
    return new ProductRepositoryPrisma(client);
  }

  public async findById({
    id,
    tenantId,
  }: {
    id: string;
    tenantId: string;
  }): Promise<Product | null> {
    const p = await this.prismaClient.product.findFirst({
      where: {
        id,
        tenantId,
      },
    });

    if (!p) {
      return null;
    }

    const product = Product.with({
      id: p.id,
      genericName: p.genericName,
      internalCode: p.internalCode,
      totalQuantityOfInputs: p.totalQuantityOfInputs,
      totalQuantityOfOutputs: p.totalQuantityOfOutputs,
      unitOfMeasurement: p.unitOfMeasurement,
      balance: p.balance,
      tenantId: p.tenantId,
      extraInfo: p.extraInfo,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    });
    return product;
  }

  public async findByInternalCode({
    internalCode,
    tenantId,
  }: {
    internalCode: number;
    tenantId: string;
  }): Promise<Product | null> {
    const p = await this.prismaClient.product.findFirst({
      where: {
        internalCode,
        tenantId,
      },
    });

    if (!p) {
      return null;
    }

    const product = Product.with({
      id: p.id,
      genericName: p.genericName,
      internalCode: p.internalCode,
      totalQuantityOfInputs: p.totalQuantityOfInputs,
      totalQuantityOfOutputs: p.totalQuantityOfOutputs,
      unitOfMeasurement: p.unitOfMeasurement,
      balance: p.balance,
      tenantId: p.tenantId,
      extraInfo: p.extraInfo,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    });
    return product;
  }

  public async saveMultiple(products: Product[]): Promise<Product[]> {
    const ps: Product[] = [];
    await this.prismaClient.$transaction(async (tx: any) => {
      if (products.length === 0) return;

      const tenantId = products[0].tenantId;

      const lastProduct = await tx.product.findFirst({
        where: { tenantId },
        orderBy: { internalCode: "desc" },
        select: { internalCode: true },
      });

      let nextInternalCode = (lastProduct?.internalCode || 0) + 1;

      const data = products.map((product) => {
        const mapped = {
          id: product.id,
          genericName: product.genericName,
          internalCode: nextInternalCode++,
          totalQuantityOfInputs: product.totalQuantityOfInputs,
          totalQuantityOfOutputs: product.totalQuantityOfOutputs,
          balance: product.balance,
          tenantId: product.tenantId,
          extraInfo: product.extraInfo,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
        };

        return mapped;
      });

      await tx.product.createMany({ data });

      ps.push(...data.map((d: any) => Product.with(d)));
    });

    return ps;
  }

  public async getProducts({
    genericNames,
    internalCodes,
    keywords,
    tenantId,
  }: GetProductsInputDto): Promise<Product[]> {
    const orFilters: any[] = [];

    // 1. Busca por Códigos Internos (Exato e Rápido)
    if (internalCodes && internalCodes.length > 0) {
      const codes = (internalCodes || []).filter(
        (code) => code !== null && code !== undefined,
      );
      orFilters.push({
        internalCode: { in: codes },
      });
    }

    // 2. Busca por Nomes Genéricos (Múltiplos termos específicos)
    if (genericNames && genericNames.length > 0) {
      const names = (genericNames || []).filter(
        (name) => name !== null && name !== undefined,
      );
      names.forEach((name) => {
        console.log(name);
        const words = name
          .trim()
          .split(/\s+/)
          .filter((word) => word.length > 0);

        if (words.length > 0) {
          // Para cada nome, garantimos que todas as palavras informadas existam (AND)
          orFilters.push({
            AND: words.map((word) => ({
              genericName: {
                contains: word,
                mode: "insensitive",
              },
            })),
          });
        }
      });
    }

    // 3. Busca por Keywords (Busca ampla - OR entre as palavras)
    if (keywords && keywords.length > 0) {
      orFilters.push({
        OR: keywords.map((word) => ({
          genericName: {
            contains: word,
            mode: "insensitive",
          },
        })),
      });
    }

    // Construção da cláusula final
    const whereClause: any = {
      tenantId,
    };

    // Se houver algum filtro, aplicamos o OR global entre os grupos de filtros
    if (orFilters.length > 0) {
      whereClause.OR = orFilters;
    }

    const ps = await this.prismaClient.product.findMany({
      where: whereClause,
    });

    return ps.map((p: any) =>
      Product.with({
        id: p.id,
        genericName: p.genericName,
        internalCode: p.internalCode,
        unitOfMeasurement: p.unitOfMeasurement,
        totalQuantityOfInputs: p.totalQuantityOfInputs,
        totalQuantityOfOutputs: p.totalQuantityOfOutputs,
        balance: p.balance,
        tenantId: p.tenantId,
        extraInfo: p.extraInfo,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }),
    );
  }
}
