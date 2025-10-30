// backend/src/imap/imapSync.ts
import { ImapFlow } from 'imapflow';
import { simpleParser, ParsedMail } from 'mailparser';
import { postToSlack } from '../integrations/slack';
import { sendWebhook } from '../integrations/webhook';
import { classifyEmail } from '../ai/classifier';

export interface ImapAccount {
  email: string;
  password: string;
  host?: string;
  port?: number;
  tls?: boolean;
  slackChannel?: string;
  webhookUrl?: string;
}

/**
 * Start IMAP syncing for multiple accounts.
 */
export async function startImapForAccounts(accounts: ImapAccount[] = []) {
  for (const account of accounts) {
    try {
      // start each account but don't await forever — let them run
      startImapForAccount(account).catch((e) => {
        console.error(`Failed to start IMAP for ${account?.email ?? 'unknown'}:`, e);
      });
    } catch (e) {
      console.error(`Start error for ${account?.email ?? 'unknown'}:`, e);
    }
  }
}

/**
 * Start IMAP for a single account. Uses a polling fallback (search unseen every N seconds)
 */
export async function startImapForAccount(account: ImapAccount) {
  const client = new ImapFlow({
    host: account.host ?? 'imap.gmail.com',
    port: account.port ?? 993,
    secure: account.tls ?? true,
    auth: { user: account.email, pass: account.password },
  });

  client.on('error', (err: unknown) => {
    if (err && typeof err === 'object' && 'message' in err) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      console.error(`IMAP client error for ${account.email}:`, (err as any).message);
    } else {
      console.error(`IMAP client error for ${account.email}:`, err);
    }
  });

  await client.connect();
  console.log(`IMAP connected for ${account.email}`);

  try {
    await client.mailboxOpen('INBOX');

    // initial fetch (process last few unseen)
    await fetchAndProcessUnseen(client, account);

    // Poll every 10 seconds for unseen messages (safe and simple)
    const pollIntervalMs = 10000;
    setInterval(() => {
      fetchAndProcessUnseen(client, account).catch((e) =>
        console.error(`Polling error for ${account.email}:`, e)
      );
    }, pollIntervalMs);
  } catch (err) {
    console.error(`IMAP setup error for ${account.email}:`, err);
  }
}

/** fetch unseen UIDs and process the latest ones */
async function fetchAndProcessUnseen(client: ImapFlow, account: ImapAccount) {
  try {
    const uids = await client.search({ seen: false } as any);
    if (!Array.isArray(uids) || uids.length === 0) return;
    // process up to last 5 unseen
    const toProcess = uids.slice(-5);
    for (const uid of toProcess) {
      await processMessageByUid(client, uid, account);
    }
  } catch (e) {
    console.error(`Error fetching unseen for ${account.email}:`, e);
  }
}

/** Process a single message by UID */
async function processMessageByUid(client: ImapFlow, uid: number, account: ImapAccount) {
  let lock: any;
  try {
    lock = await client.getMailboxLock('INBOX');

    const streamOrBuffer = await client.download(uid, { uid: true } as any);
    const parsed: ParsedMail = await simpleParser(streamOrBuffer as any);

    const subject = parsed.subject ?? '(no subject)';
    const from = parsed.from?.text ?? account.email;

    // ensure text is always a string
    const text = (typeof parsed.text === 'string' && parsed.text.length > 0)
      ? parsed.text
      : (typeof parsed.html === 'string' && parsed.html.length > 0 ? parsed.html : '');

    console.log(`New mail for ${account.email} - subject: ${subject} from: ${from} uid=${uid}`);

    // prepare object for classifier
    const emailForClassifier: { subject?: string; body?: string; text?: string; content?: string; from?: string; date?: Date | undefined } = {
      subject,
      body: text,
      from,
      date: parsed.date ?? undefined,
    };

    // call classifier defensively
    let classificationRaw: unknown;
    try {
      classificationRaw = await classifyEmail(emailForClassifier);
    } catch (clfErr) {
      console.error('Classifier error (continuing):', clfErr);
      classificationRaw = undefined;
    }

    // Normalize classifier result to label string
    let label = '';
    if (classificationRaw && typeof classificationRaw === 'object' && 'label' in (classificationRaw as any)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      label = String((classificationRaw as any).label ?? '').toLowerCase();
    } else if (typeof classificationRaw === 'string') {
      label = classificationRaw.toLowerCase();
    } else {
      label = '';
    }

    // If label indicates spam/promotion, mark seen and skip further processing
    if (label === 'spam' || label === 'promotion') {
      console.log(`Skipping uid=${uid} classified as ${label}`);
      try {
        await client.messageFlagsAdd(uid, ['\\Seen']);
      } catch (flagErr) {
        console.warn(`Could not mark seen for uid=${uid}:`, flagErr);
      }
      return;
    }

    // build snippet
    const snippet = text.slice(0, 500);

    // post to slack if present
    if (account.slackChannel) {
      try {
        await postToSlack(account.slackChannel, `New mail (${account.email})\nSubject: ${subject}\nFrom: ${from}\n\n${snippet}`);
      } catch (slErr) {
        console.error(`Slack post failed for ${account.email}:`, slErr);
      }
    }

    // send webhook if present
    if (account.webhookUrl) {
      try {
        await sendWebhook(account.webhookUrl, { subject, from, snippet, label, email: account.email, uid });
      } catch (whErr) {
        console.error(`Webhook send failed for ${account.email}:`, whErr);
      }
    }

    // finally mark as seen
    try {
      await client.messageFlagsAdd(uid, ['\\Seen']);
    } catch (flagErr) {
      console.warn(`Could not mark seen for ${account.email} uid=${uid}:`, flagErr);
    }
  } catch (err) {
    console.error(`Error processing uid=${uid} for ${account.email}:`, err);
  } finally {
    try {
      if (lock && typeof lock.release === 'function') await lock.release();
    } catch {}
  }
}
