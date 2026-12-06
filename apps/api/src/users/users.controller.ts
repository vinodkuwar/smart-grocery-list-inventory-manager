import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { CurrentUser, AuthenticatedUser } from "../common/current-user";
import { AuthService } from "../auth/auth.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";

@Controller("users")
@UseGuards(AuthGuard("jwt"))
export class UsersController {
  constructor(private readonly auth: AuthService) {}

  @Get("me")
  profile(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.profile(user.userId);
  }

  @Patch("me")
  updateProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateProfileDto) {
    return this.auth.updateProfile(user.userId, dto.name);
  }
}
