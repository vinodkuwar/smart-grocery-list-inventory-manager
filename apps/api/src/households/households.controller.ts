import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { CurrentUser, AuthenticatedUser } from "../common/current-user";
import { AddMemberDto } from "./dto/add-member.dto";
import { CreateHouseholdDto } from "./dto/create-household.dto";
import { HouseholdsService } from "./households.service";

@Controller("households")
@UseGuards(AuthGuard("jwt"))
export class HouseholdsController {
  constructor(private readonly households: HouseholdsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.households.list(user.userId);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateHouseholdDto) {
    return this.households.create(user.userId, dto);
  }

  @Patch(":id")
  update(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: CreateHouseholdDto) {
    return this.households.update(user.userId, id, dto);
  }

  @Post(":id/members")
  addMember(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: AddMemberDto) {
    return this.households.addMember(user.userId, id, dto);
  }
}
