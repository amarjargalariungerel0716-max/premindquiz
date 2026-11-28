import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../server.ts';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    appPromise ??= createApp();
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('PreMindQuiz server initialization failed:', error);
    return res.status(500).json({ error: 'Сервер эхлүүлэхэд алдаа гарлаа.' });
  }
}
