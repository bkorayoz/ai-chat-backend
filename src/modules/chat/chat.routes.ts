import { Router } from 'express';
import { validate } from '@/middlewares/validation.middleware';
import { createRateLimiter } from '@/middlewares/rateLimit.middleware';
import { ChatController } from './chat.controller';
import { getChatListSchema, getChatHistorySchema, completionSchema } from './chat.validators';

export function createChatRoutes(controller: ChatController): Router {
  const router = Router();
  const rateLimiter = createRateLimiter();

  router.get(
    '/',
    validate(getChatListSchema),
    rateLimiter,
    controller.getChats,
  );

  router.get(
    '/:chatId/history',
    validate(getChatHistorySchema),
    rateLimiter,
    controller.getChatHistory,
  );

  router.post(
    '/:chatId/completion',
    validate(completionSchema),
    rateLimiter,
    controller.completeChat,
  );

  return router;
}
