import express from 'express';
import { router } from './routes';
import { requestIdMiddleware } from '@/middlewares/requestId.middleware';
import { loggingMiddleware } from '@/middlewares/logging.middleware';
import { errorMiddleware } from '@/middlewares/error.middleware';
import { appCheckMiddleware } from '@/middlewares/appCheck.middleware';
import { authMiddleware } from '@/middlewares/auth.middleware';
import { featureFlagSnapshotMiddleware } from '@/middlewares/featureFlagSnapshot.middleware';
import { clientTypeMiddleware } from '@/middlewares/clientType.middleware';
import { createChatRoutes } from '@/modules/chat/chat.routes';
import { createInternalRoutes } from '@/modules/internal/internal.routes';
import { container } from './container';

const app = express();

// 1. Global middleware (applied to ALL routes including /health)
app.use(requestIdMiddleware);
app.use(loggingMiddleware);
app.use(express.json({ limit: '1mb' }));

// 2. Health check — before auth chain
app.use(router);

// 3. Protected API routes — apply auth chain
const apiRouter = express.Router();
apiRouter.use(appCheckMiddleware);
apiRouter.use(authMiddleware);
apiRouter.use(featureFlagSnapshotMiddleware);
apiRouter.use(clientTypeMiddleware);

// 4. Mount module routes
apiRouter.use('/chats', createChatRoutes(container.chatController));
apiRouter.use(
  '/internal/feature-flags',
  createInternalRoutes(container.internalController),
);

app.use('/api', apiRouter);

// 5. Error middleware — must be last
app.use(errorMiddleware);

export { app };
