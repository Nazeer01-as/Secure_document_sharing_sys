import request from 'supertest';
import { Express } from 'express';

/**
 * Helper that maintains cookies and fetches a valid CSRF token before mutating requests.
 */
export async function createAuthedAgent(app: Express) {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf-token');
  let csrfToken: string = csrfRes.body.csrfToken;

  return {
    agent,
    getCsrfToken: () => csrfToken,
    refreshCsrf: async () => {
      const res = await agent.get('/api/auth/csrf-token');
      csrfToken = res.body.csrfToken;
      return csrfToken;
    },
    setCsrfToken: (token?: string) => {
      if (token) csrfToken = token;
    },
    post: (url: string) => agent.post(url).set('X-CSRF-Token', csrfToken),
    delete: (url: string) => agent.delete(url).set('X-CSRF-Token', csrfToken),
    get: (url: string) => agent.get(url),
  };
}
