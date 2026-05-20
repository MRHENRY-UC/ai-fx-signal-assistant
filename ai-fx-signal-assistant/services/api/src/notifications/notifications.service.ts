// ============================================================
// Notifications Service — in-app, email, web push
// ============================================================
import { prisma } from '../common/prisma';
import { logger } from '../common/logger';

interface SignalRecord {
  id: string;
  pair: string;
  timeframe: string;
  direction: string;
  confidenceScore: number;
  riskLevel: string;
  strategy: string;
}

// ── Web Push ───────────────────────────────────────────────
async function sendWebPush(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: object,
): Promise<void> {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    logger.debug('[Notifications] VAPID keys not configured, skipping web push');
    return;
  }

  try {
    const webpush = await import('web-push');
    webpush.default.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:admin@fxsignal.app',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY,
    );

    await webpush.default.sendNotification(
      subscription,
      JSON.stringify(payload),
    );
    logger.info('[Notifications] Web push sent');
  } catch (err) {
    logger.warn('[Notifications] Web push failed:', err);
  }
}

// ── Email ──────────────────────────────────────────────────
async function sendEmailNotification(
  email: string,
  signal: SignalRecord,
): Promise<void> {
  if (!process.env.SMTP_HOST) {
    logger.debug('[Notifications] SMTP not configured, skipping email');
    return;
  }

  try {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.default.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const pair = signal.pair.replace('_', '/');
    const dir  = signal.direction === 'BUY' ? '▲ BUY' : '▼ SELL';

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@fxsignal.app',
      to: email,
      
          <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p><strong>Pair:</strong> ${pair}</p>
            <p><strong>Direction:</strong> ${dir}</p>
            <p><strong>Timeframe:</strong> ${signal.timeframe}</p>
            <p><strong>Strategy:</strong> ${signal.strategy}</p>
            <p><strong>Confidence:</strong> ${signal.confidenceScore.toFixed(0)}%</p>
            <p><strong>Risk Level:</strong> ${signal.riskLevel}</p>
          </div>
          <p style="color: #64748b; font-size: 12px;">
            ⚠️ Educational/decision-support only. Not financial advice. 
            Forex trading involves significant risk of loss.
          </p>
          <p style="color: #64748b; font-size: 12px;">
            <a href="${process.env.FRONTEND_URL}/signals/${signal.id}">View Signal Details</a>
          </p>
        </div>
      `,
    });

    logger.info(`[Notifications] Email sent to ${email}`);
  } catch (err) {
    logger.warn('[Notifications] Email failed:', err);
  }
}

// ── Main notification dispatcher ───────────────────────────
export async function sendSignalNotification(
  userId: string,
  signal: SignalRecord,
): Promise<void> {
  const settings = await prisma.userSettings.findUnique({
    where: { userId },
    include: { user: true },
  });

  if (!settings) return;

  const promises: Promise<void>[] = [];

  // Web push
  if (settings.pushNotifications && settings.webPushSubscription) {
    const sub = settings.webPushSubscription as {
      endpoint: string;
      keys: { p256dh: string; auth: string };
    };
    promises.push(
      sendWebPush(sub, {
        title: `AI FX Signal: ${signal.pair.replace('_', '/')} ${signal.direction}`,
        body: `Confidence: ${signal.confidenceScore.toFixed(0)}% | Risk: ${signal.riskLevel}`,
        url: `/signals/${signal.id}`,
      }),
    );
  }

  // Email
  if (settings.emailNotifications && settings.user?.email) {
    promises.push(sendEmailNotification(settings.user.email, signal));
  }

  await Promise.allSettled(promises);
}