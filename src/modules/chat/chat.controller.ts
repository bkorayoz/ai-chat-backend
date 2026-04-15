import { Request, Response, NextFunction } from 'express';
import { APP_CONSTANTS } from '@/config/config';
import { ChatService } from './chat.service';

export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  getChats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.chatService.listChats({
        userId: req.user.id,
        cursor: req.query.cursor as string | undefined,
        limit: Number(req.query.limit) || APP_CONSTANTS.DEFAULT_PAGE_LIMIT,
        featureFlags: req.featureFlags,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  getChatHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.chatService.getChatHistory({
        chatId: req.params.chatId as string,
        userId: req.user.id,
        cursor: req.query.cursor as string | undefined,
        limit: Number(req.query.limit) || APP_CONSTANTS.DEFAULT_PAGE_LIMIT,
        featureFlags: req.featureFlags,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  completeChat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.chatService.completeChat({
        chatId: req.params.chatId as string,
        userId: req.user.id,
        message: req.body.message,
        featureFlags: req.featureFlags,
        clientType: req.clientType,
        req,
        res,
      });

      // If streaming, response was already sent by the strategy
      if (req.featureFlags.STREAMING_ENABLED) {
        return;
      }

      // JSON mode — send structured response
      res.json({
        data: {
          message: {
            role: 'assistant' as const,
            content: result.assistantMessage,
          },
          toolsUsed: result.toolExecutions || [],
        },
        meta: {
          responseMode: 'json',
        },
      });
    } catch (err) {
      // Only pass to error handler if response hasn't been sent (SSE)
      if (!res.headersSent) {
        next(err);
      } else {
        req.logger.error({ err }, 'Error after SSE headers sent');
      }
    }
  };
}
