declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        role: 'USER' | 'ADMIN';
        createdAt: Date;
      };
      sessionId?: string;
    }
  }
}

export {};
