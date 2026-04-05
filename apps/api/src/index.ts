import express, { Request, Response } from 'express';
import cors from 'cors';
import { authRouter } from './features/auth/auth.routes';
import { tasksRouter } from './features/tasks/tasks.routes';
import { errorHandler } from './middleware/error';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ ok: true });
});

// Routes
app.use('/api', authRouter);
app.use('/api/tasks', tasksRouter);

// Error handler
app.use(errorHandler);

const PORT = process.env.API_PORT || 3000;

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
