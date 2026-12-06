import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { CurrentUser, AuthenticatedUser } from "../common/current-user";
import { PriceHistoryService } from "./price-history.service";

@Controller("price-history")
@UseGuards(AuthGuard("jwt"))
export class PriceHistoryController {
  constructor(private readonly prices: PriceHistoryService) {}
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) { return this.prices.list(user.userId); }
}
