import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { CurrentUser, AuthenticatedUser } from "../common/current-user";
import { CreateInventoryDto } from "./dto/create-inventory.dto";
import { UpdateInventoryDto } from "./dto/update-inventory.dto";
import { InventoryService } from "./inventory.service";

@Controller("inventory")
@UseGuards(AuthGuard("jwt"))
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query("search") search?: string, @Query("category") category?: string) {
    return this.inventory.list(user.userId, search, category);
  }
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateInventoryDto) { return this.inventory.create(user.userId, dto); }
  @Get(":id")
  get(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) { return this.inventory.get(user.userId, id); }
  @Patch(":id")
  update(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: UpdateInventoryDto) { return this.inventory.update(user.userId, id, dto); }
  @Delete(":id")
  remove(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) { return this.inventory.remove(user.userId, id); }
}
