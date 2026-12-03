import { z } from "zod";

export const notificationChannelTypeSchema = z.enum(["email", "webhook"]);

export const createNotificationChannelSchema = z.discriminatedUnion("channelType", [
  z.object({
    channelType: z.literal("email"),
    name: z.string().trim().min(2).max(100),
    emails: z.array(z.string().trim().email()).min(1).max(10),
    isActive: z.boolean().default(true),
  }),
  z.object({
    channelType: z.literal("webhook"),
    name: z.string().trim().min(2).max(100),
    url: z.string().trim().url(),
    secret: z.string().max(512).optional(),
    isActive: z.boolean().default(true),
  }),
]);

export type NotificationChannelType = z.infer<typeof notificationChannelTypeSchema>;
export type CreateNotificationChannelInput = z.infer<
  typeof createNotificationChannelSchema
>;
