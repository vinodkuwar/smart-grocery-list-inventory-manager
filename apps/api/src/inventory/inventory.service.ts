import { Injectable, NotFoundException } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateInventoryDto } from "./dto/create-inventory.dto";
import { UpdateInventoryDto } from "./dto/update-inventory.dto";

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService, private readonly access: HouseholdAccessService) {}

  async list(userId: string, search?: string, category?: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    return this.prisma.inventoryItem.findMany({
      where: {
        householdId,
        ...(category ? { category } : {}),
        ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: [{ expiryDate: "asc" }, { name: "asc" }],
    });
  }

  async get(userId: string, id: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const item = await this.prisma.inventoryItem.findFirst({ where: { id, householdId } });
    if (!item) throw new NotFoundException("Inventory item not found.");
    return item;
  }

  async create(userId: string, dto: CreateInventoryDto) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    return this.prisma.inventoryItem.create({
      data: { ...dto, expiryDate: new Date(dto.expiryDate), location: dto.location || "Pantry", householdId },
    });
  }

  async update(userId: string, id: string, dto: UpdateInventoryDto) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const exists = await this.prisma.inventoryItem.findFirst({ where: { id, householdId }, select: { id: true } });
    if (!exists) throw new NotFoundException("Inventory item not found.");
    const { expiryDate, ...rest } = dto;
    return this.prisma.inventoryItem.update({
      where: { id },
      data: { ...rest, ...(expiryDate ? { expiryDate: new Date(expiryDate) } : {}) },
    });
  }

  async remove(userId: string, id: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const result = await this.prisma.inventoryItem.deleteMany({ where: { id, householdId } });
    if (!result.count) throw new NotFoundException("Inventory item not found.");
  }
}
