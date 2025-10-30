// backend/src/server.ts
import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import routes (if available)
import aiRoutes from './routes/aiRoutes';
import emailRoutes from './routes/emailRoutes';

// Optional: Import IMAP start function (if you want auto start)
import { startImapForAccounts } from './imap/imapSync';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Health & Root Routes ---
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    message: 'Server is healthy',
    time: new Date().toISOString(),
  });
});

app.get('/', (_req: Request, res: Response) => {
  res.redirect('/health');
});

// --- API Routes (if exist) ---
if (aiRoutes) app.use('/api/ai', aiRoutes);
if (emailRoutes) app.use('/api/email', emailRoutes);

// --- Example: Start IMAP for accounts (optional) ---
(async () => {
  try {
    // Replace with real credentials if needed
    const testAccounts = [
      {
        email: process.env.IMAP_EMAIL || 'test@example.com',
        password: process.env.IMAP_PASS || 'password',
        slackChannel: 'general',
      },
    ];
    // Comment out below line if not testing IMAP
    // await startImapForAccounts(testAccounts);
  } catch (err) {
    console.error('Error starting IMAP sync:', err);
  }
})();

// --- Start Server ---
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
