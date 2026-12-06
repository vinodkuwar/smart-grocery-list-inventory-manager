import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class HouseholdAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async getDefaultHouseholdId(userId: string): Promise<string> {
    const membership = await this.prisma.householdMember.findFirst({
      where: { userId },
      orderBy: { household: { createdAt: "asc" } },
      select: { householdId: true },
    });
    if (!membership) throw new NotFoundException("Create a household before managing groceries.");
    return membership.householdId;
  }

  async assertMembership(userId: string, householdId: string): Promise<void> {
    const membership = await this.prisma.householdMember.findUnique({
      where: { userId_householdId: { userId, householdId } },
      select: { id: true },
    });
    if (!membership) throw new ForbiddenException("You do not have access to this household.");
  }
}
