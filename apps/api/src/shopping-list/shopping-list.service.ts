import { Injectable, NotFoundException } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateShoppingItemDto } from "./dto/create-shopping-item.dto";
import { UpdateShoppingItemDto } from "./dto/update-shopping-item.dto";

@Injectable()
export class ShoppingListService {
  constructor(private readonly prisma: PrismaService, private readonly access: HouseholdAccessService) {}

  async list(userId: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    return this.prisma.shoppingListItem.findMany({ where: { householdId }, orderBy: [{ purchased: "asc" }, { createdAt: "desc" }] });
  }

  async create(userId: string, dto: CreateShoppingItemDto) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    return this.prisma.shoppingListItem.create({
      data: {
        ...dto,
        quantity: dto.quantity ?? 1,
        unit: dto.unit || "pcs",
        category: dto.category || "Pantry",
        price: dto.price ?? 0,
        householdId,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateShoppingItemDto) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const result = await this.prisma.shoppingListItem.updateMany({ where: { id, householdId }, data: dto });
    if (!result.count) throw new NotFoundException("Shopping list item not found.");
    return this.prisma.shoppingListItem.findUnique({ where: { id } });
  }

  async remove(userId: string, id: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const result = await this.prisma.shoppingListItem.deleteMany({ where: { id, householdId } });
    if (!result.count) throw new NotFoundException("Shopping list item not found.");
  }
}
