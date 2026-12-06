import { Injectable } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PriceHistoryService {
  constructor(private readonly prisma: PrismaService, private readonly access: HouseholdAccessService) {}
  async list(userId: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    return this.prisma.priceHistory.findMany({ where: { householdId }, orderBy: { recordedAt: "desc" }, take: 100 });
  }
}
