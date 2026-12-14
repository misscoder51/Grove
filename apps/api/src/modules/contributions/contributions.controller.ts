import { Controller, Get, Query } from "@nestjs/common";
import {
  type AuthenticatedUser,
  CurrentUser,
} from "../../common/decorators/current-user.decorator.js";
import { ContributionsService } from "./contributions.service.js";

@Controller({ path: "contributions", version: "1" })
export class ContributionsController {
  constructor(private readonly contributionsService: ContributionsService) {}

  @Get("today")
  async getToday(@CurrentUser() user: AuthenticatedUser) {
    return this.contributionsService.getToday(user.id);
  }

  @Get("calendar")
  async getCalendar(
    @CurrentUser() user: AuthenticatedUser,
    @Query("days") days?: string,
  ) {
    const parsedDays = days ? Math.min(365, Math.max(1, Number(days) || 90)) : 90;
    return this.contributionsService.getCalendar(user.id, parsedDays);
  }
}
