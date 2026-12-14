import { Body, Controller, Get, Patch } from "@nestjs/common";
import { type UpdateProfileInput, updateProfileSchema } from "@grove/shared";
import {
  type AuthenticatedUser,
  CurrentUser,
} from "../../common/decorators/current-user.decorator.js";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe.js";
import { UsersService } from "./users.service.js";

@Controller({ path: "me", version: "1" })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user);
  }

  @Patch()
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return this.usersService.updateMe(user, body);
  }
}
