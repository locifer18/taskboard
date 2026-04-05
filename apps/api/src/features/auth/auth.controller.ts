import { Request, Response } from 'express';
import { registerSchema, loginSchema } from '@taskboard/core';
import { registerUser, loginUser } from './auth.service';
import { ApiErrorClass } from '@taskboard/core';

export async function register(req: Request, res: Response) {
  try {
    const payload = registerSchema.parse(req.body);
    const result = await registerUser(payload);
    res.status(201).json(result);
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('Zod')) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: err.message,
        },
      });
    }
    if (err instanceof ApiErrorClass) {
      return res.status(400).json({ error: err.toJSON() });
    }
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Registration failed',
      },
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const payload = loginSchema.parse(req.body);
    const result = await loginUser(payload);
    res.status(200).json(result);
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('Zod')) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: err.message,
        },
      });
    }
    if (err instanceof ApiErrorClass) {
      return res.status(401).json({ error: err.toJSON() });
    }
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Login failed',
      },
    });
  }
}
