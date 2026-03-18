import { PrismaClient } from "@prisma/client/extension";
import { MovementGateway } from "../domain/gateway/movement.gateway";
import { Movement } from "../domain/entity/movement.entity";
import { GetMovementInputDto, GetMovementOutputDto } from "../dtos";

export class MovementRepository implements MovementGateway {
  private constructor(private readonly prismaClient: PrismaClient) {}

  public static create(client: PrismaClient): MovementRepository {
    return new MovementRepository(client);
  }

  public async saveMultiple({
    movements,
  }: {
    movements: Movement[];
  }): Promise<void> {
    if (movements.length === 0) return;

    await this.prismaClient.$transaction(async (tx: any) => {
      // 1️⃣ Criar movimentações em batch
      await tx.productMovement.createMany({
        data: movements.map((movement) => ({
          id: movement.id,
          type: movement.type,
          situation: movement.situation,
          productId: movement.productId,
          tenantId: movement.tenantId,
          responsibleUserId: movement.responsibleUserId,
          quantity: movement.quantity,
          description: movement.description,
          movementDate: movement.movementDate,
          createdAt: movement.createdAt,
          updatedAt: movement.updatedAt,
        })),
      });

      // 2️⃣ Agrupar impacto por produto
      const productImpactMap = new Map<
        string,
        {
          input: number;
          output: number;
          balance: number;
        }
      >();

      for (const movement of movements) {
        const multiplier = movement.type.toLowerCase() === "input" ? 1 : -1;

        const quantityChange = movement.quantity * multiplier;

        if (!productImpactMap.has(movement.productId)) {
          productImpactMap.set(movement.productId, {
            input: 0,
            output: 0,
            balance: 0,
          });
        }

        const current = productImpactMap.get(movement.productId)!;

        if (movement.type.toLowerCase() === "input") {
          current.input += movement.quantity;
        } else {
          current.output += movement.quantity;
        }

        current.balance += quantityChange;
      }

      // 3️⃣ Atualizar cada produto apenas uma vez
      for (const [productId, impact] of productImpactMap.entries()) {
        await tx.product.update({
          where: { id: productId },
          data: {
            totalQuantityOfInputs: {
              increment: impact.input,
            },
            totalQuantityOfOutputs: {
              increment: impact.output,
            },
            balance: {
              increment: impact.balance,
            },
          },
        });
      }
    });
  }

  public async getMovementsByPeriod({
    tenantId,
    firstDate,
    lastDate,
    productsIds,
  }: GetMovementInputDto): Promise<any[]> {
    const movements = await this.prismaClient.productMovement.findMany({
      where: {
        tenantId: tenantId,
        createdAt: {
          gte: firstDate, // Greater than or equal (Início)
          lte: lastDate, // Less than or equal (Fim)
        },
        ...(productsIds &&
          productsIds.length > 0 && {
            productId: { in: productsIds },
          }),
      },
      include: {
        product: true,
        responsibleUser: true,
        tenant: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const mapData: GetMovementOutputDto[] = movements.map((mov: any) => ({
      id: mov.id,
      type: mov.type,
      situation: mov.situation,
      product: {
        genericName: mov.product.genericName,
        internalCode: mov.product.internalCode,
        balance: mov.product.balance,
        createdAt: mov.product.createdAt,
        updatedAt: mov.product.updatedAt,
        unitOfMeasurement: mov.product.unitOfMeasurement,
      },
      responsibleUser: {
        phone: mov.responsibleUser.phone,
        name: mov.responsibleUser?.name,
      },
      quantity: mov.quantity,
      description: mov.description,
      createdAt: mov.createdAt,
      updatedAt: mov.updatedAt,
    }));

    return mapData;
  }
}
