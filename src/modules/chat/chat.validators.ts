import { z } from 'zod';
import { APP_CONSTANTS } from '@/config/config';

export const getChatListSchema = {
  query: z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};

export const getChatHistorySchema = {
  params: z.object({
    chatId: z.string().uuid('Invalid chat ID format'),
  }),
  query: z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};

export const completionSchema = {
  params: z.object({
    chatId: z.string().uuid('Invalid chat ID format'),
  }),
  body: z.object({
    message: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(APP_CONSTANTS.MAX_MESSAGE_LENGTH, `Message cannot exceed ${APP_CONSTANTS.MAX_MESSAGE_LENGTH} characters`),
  }),
};
