import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { CurrentUser, AuthenticatedUser } from "../common/current-user";
import { RecipesService } from "./recipes.service";

@Controller("recipes")
@UseGuards(AuthGuard("jwt"))
export class RecipesController {
  constructor(private readonly recipes: RecipesService) {}
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) { return this.recipes.list(user.userId); }
  @Get(":id")
  get(@Param("id") id: string) { return this.recipes.get(id); }
}
