import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { PrismaService } from "../prisma/prisma.service";
import { AddMemberDto } from "./dto/add-member.dto";
import { CreateHouseholdDto } from "./dto/create-household.dto";

@Injectable()
export class HouseholdsService {
  constructor(private readonly prisma: PrismaService, private readonly access: HouseholdAccessService) {}

  list(userId: string) {
    return this.prisma.household.findMany({
      where: { members: { some: { userId } } },
      include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
      orderBy: { createdAt: "asc" },
    });
  }

  create(userId: string, dto: CreateHouseholdDto) {
    return this.prisma.household.create({
      data: { name: dto.name.trim(), members: { create: { userId, role: "ADMIN" } } },
      include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });
  }

  async update(userId: string, householdId: string, dto: CreateHouseholdDto) {
    await this.access.assertMembership(userId, householdId);
    return this.prisma.household.update({
      where: { id: householdId },
      data: { name: dto.name.trim() },
      include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });
  }

  async addMember(userId: string, householdId: string, dto: AddMemberDto) {
    await this.access.assertMembership(userId, householdId);
    const targetUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      select: { id: true },
    });
    if (!targetUser) {
      throw new NotFoundException("No registered Gather account found with that email address.");
    }
    const existing = await this.prisma.householdMember.findUnique({
      where: { userId_householdId: { userId: targetUser.id, householdId } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException("This person is already a member of your household.");
    }
    await this.prisma.householdMember.create({
      data: { userId: targetUser.id, householdId, role: "MEMBER" },
    });
    return this.prisma.household.findUnique({
      where: { id: householdId },
      include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });
  }
}
