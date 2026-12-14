import { Controller, Get } from "@nestjs/common";
import {
  type AuthenticatedUser,
  CurrentUser,
} from "../../common/decorators/current-user.decorator.js";
import { ActivitiesService } from "./activities.service.js";

@Controller({ path: "activities", version: "1" })
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.activitiesService.listForUser(user.id);
  }
}
