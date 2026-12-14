import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import {
  type AppendSessionEventInput,
  appendSessionEventSchema,
  type ListSessionsQuery,
  listSessionsQuerySchema,
  type StartSessionInput,
  startSessionSchema,
} from "@grove/shared";
import {
  type AuthenticatedUser,
  CurrentUser,
} from "../../common/decorators/current-user.decorator.js";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe.js";
import { SessionsService } from "./sessions.service.js";

@Controller({ path: "sessions", version: "1" })
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async start(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(startSessionSchema)) body: StartSessionInput,
  ) {
    return this.sessionsService.startSession(user.id, body);
  }

  @Get("active")
  async getActive(@CurrentUser() user: AuthenticatedUser) {
    const session = await this.sessionsService.getActiveSession(user.id);
    return { session };
  }

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listSessionsQuerySchema))
    query: ListSessionsQuery,
  ) {
    return this.sessionsService.listSessions(user.id, query);
  }

  @Get(":id")
  async getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) sessionId: string,
  ) {
    return this.sessionsService.getSessionById(user.id, sessionId);
  }

  @Post(":id/events")
  @HttpCode(HttpStatus.OK)
  async appendEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) sessionId: string,
    @Body(new ZodValidationPipe(appendSessionEventSchema))
    body: AppendSessionEventInput,
  ) {
    return this.sessionsService.appendEvent(user.id, sessionId, body);
  }
}
