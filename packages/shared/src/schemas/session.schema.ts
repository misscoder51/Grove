import { z } from "zod";
import { SESSION_EVENT_TYPES, TIMER_MODES } from "../constants/grove.js";

export const startSessionSchema = z.object({
  id: z.string().uuid(),
  activityTypeId: z.string().uuid(),
  timerMode: z.enum(TIMER_MODES),
  targetDurationSeconds: z.number().int().positive().max(86_400).nullable().optional(),
  clientTimezone: z.string().trim().min(1).max(100),
  device: z.object({
    id: z.string().uuid(),
    platform: z.enum(["IOS", "ANDROID", "WEB"]).default("WEB"),
    deviceName: z.string().trim().max(120).optional(),
  }),
  initialEvent: z.object({
    id: z.string().uuid(),
    sequenceNumber: z.literal(1),
    clientTimestamp: z.string().datetime({ offset: true }),
  }),
});

export const appendSessionEventSchema = z.object({
  id: z.string().uuid(),
  eventType: z.enum(SESSION_EVENT_TYPES),
  sequenceNumber: z.number().int().min(2),
  clientTimestamp: z.string().datetime({ offset: true }),
});

export const listSessionsQuerySchema = z.object({
  activityTypeId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export type StartSessionInput = z.infer<typeof startSessionSchema>;
export type AppendSessionEventInput = z.infer<typeof appendSessionEventSchema>;
export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;
