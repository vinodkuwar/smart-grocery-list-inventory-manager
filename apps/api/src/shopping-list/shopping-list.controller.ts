import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { CurrentUser, AuthenticatedUser } from "../common/current-user";
import { CreateShoppingItemDto } from "./dto/create-shopping-item.dto";
import { UpdateShoppingItemDto } from "./dto/update-shopping-item.dto";
import { ShoppingListService } from "./shopping-list.service";

@Controller("shopping-list")
@UseGuards(AuthGuard("jwt"))
export class ShoppingListController {
  constructor(private readonly shopping: ShoppingListService) {}
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) { return this.shopping.list(user.userId); }
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateShoppingItemDto) { return this.shopping.create(user.userId, dto); }
  @Patch(":id")
  update(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: UpdateShoppingItemDto) { return this.shopping.update(user.userId, id, dto); }
  @Delete(":id")
  remove(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) { return this.shopping.remove(user.userId, id); }
}
