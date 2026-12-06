import { Injectable } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService, private readonly access: HouseholdAccessService) {}

  async getSummary(userId: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const [inventory, shopping] = await Promise.all([
      this.prisma.inventoryItem.findMany({ where: { householdId } }),
      this.prisma.shoppingListItem.findMany({ where: { householdId } }),
    ]);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfExpiryWindow = new Date(startOfToday);
    endOfExpiryWindow.setDate(endOfExpiryWindow.getDate() + 3);
    endOfExpiryWindow.setHours(23, 59, 59, 999);
    const recentActivity = [
      ...inventory.map((item) => ({
        id: `inventory-${item.id}`,
        description: `Added ${item.name} to inventory`,
        createdAt: item.createdAt,
      })),
      ...shopping.map((item) => ({
        id: `shopping-${item.id}`,
        description: `${item.purchased ? "Purchased" : "Added"} ${item.name} ${item.purchased ? "" : "to shopping list"}`.trim(),
        createdAt: item.createdAt,
      })),
    ]
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
      .slice(0, 5);

    return {
      totalItems: inventory.length,
      lowStockCount: inventory.filter((item) => item.quantity <= item.minimumStock).length,
      expiringSoonCount: inventory.filter((item) => item.expiryDate >= startOfToday && item.expiryDate <= endOfExpiryWindow).length,
      shoppingListCount: shopping.filter((item) => !item.purchased).length,
      inventoryValue: inventory.reduce((sum, item) => sum + item.quantity * item.purchasePrice, 0),
      recentActivity,
    };
  }
}
