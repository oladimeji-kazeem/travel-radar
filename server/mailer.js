import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const cleanPass = (process.env.SMTP_PASS || 'L#109420826126uh').replace(/^["']|["']$/g, '');

const LOGO_CID = 'radardesk-logo@travelradar.aero';

/**
 * Resolve local logo.png for inline CID embedding (renders reliably in Outlook/O365 without image blocking)
 */
function getLogoAttachments() {
  const candidates = [
    path.resolve(__dirname, '../dist/logo.png'),
    path.resolve(__dirname, '../public/logo.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return [{
        filename: 'travel-radar-logo.png',
        path: p,
        cid: LOGO_CID,
      }];
    }
  }
  return [];
}

/**
 * Outlook/Office 365–safe email header with embedded logo and solid bgcolor fallback
 */
function buildEmailHeader({ title, subtitle, bgColor = '#0284c7', gradient = 'linear-gradient(135deg, #0284c7, #20a6eb)', hasLocalLogo = true }) {
  const logoSrc = hasLocalLogo ? `cid:${LOGO_CID}` : 'https://radardesk.travelradar.aero/logo.png';
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${bgColor}" style="background-color: ${bgColor}; background: ${gradient}; width: 100%;">
      <tr>
        <td align="center" style="padding: 28px 24px; text-align: center; color: #ffffff;">
          <div style="display: inline-block; background-color: #ffffff; padding: 8px 16px; border-radius: 10px; margin-bottom: 14px;">
            <img src="${logoSrc}" alt="Travel Radar — RadarDesk" height="36" style="display: block; height: 36px; width: auto; max-width: 220px; border: 0; outline: none; text-decoration: none;" />
          </div>
          <h1 style="margin: 0; font-size: 21px; font-weight: 800; letter-spacing: -0.4px; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">${title}</h1>
          <p style="margin: 6px 0 0 0; font-size: 13px; color: #e0f2fe; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">${subtitle}</p>
        </td>
      </tr>
    </table>
  `;
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.office365.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // port 587 uses STARTTLS
  requireTLS: true,
  auth: {
    user: process.env.SMTP_USER || 'hello@travelradar.aero',
    pass: cleanPass,
  },
  tls: {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: false,
  },
});

export const verifySmtp = async () => {
  try {
    await transporter.verify();
    console.log('[SMTP] Office 365 connected and ready.');
    return true;
  } catch (err) {
    console.error('[SMTP] Connection failed:', err);
    return false;
  }
};

/**
 * Send an email notification when an article is approved & published live.
 */
export const sendApprovalEmail = async ({
  to,
  authorName = 'Writer',
  articleTitle = 'Your Story',
  articleSlug = '',
  editorName = 'RadarDesk Editorial Desk',
  publishedAt = new Date().toISOString(),
}) => {
  if (!to) {
    console.warn('[SMTP] No recipient email provided for approval notification');
    return { success: false, error: 'Recipient email missing' };
  }

  const liveUrl = articleSlug 
    ? `https://travelradar.aero/${articleSlug}` 
    : `https://travelradar.aero`;

  const attachments = getLogoAttachments();
  const headerHtml = buildEmailHeader({
    title: 'RadarDesk Editorial',
    subtitle: 'Article Publication Notification',
    bgColor: '#0284c7',
    gradient: 'linear-gradient(135deg, #0284c7, #20a6eb)',
    hasLocalLogo: attachments.length > 0,
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .content { padding: 32px 28px; line-height: 1.6; }
        .article-box { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 20px; margin: 24px 0; }
        .article-title { font-size: 18px; font-weight: 700; color: #0369a1; margin-bottom: 8px; }
        .meta-row { font-size: 13px; color: #64748b; margin-top: 4px; }
        .btn { display: inline-block; background-color: #20a6eb; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 14px; margin-top: 16px; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        ${headerHtml}
        <div class="content">
          <p>Hello <strong>${authorName}</strong>,</p>
          <p>Great news! Your article has been reviewed, approved, and officially <strong>published live</strong> on Travel Radar.</p>
          
          <div class="article-box">
            <div class="article-title">${articleTitle}</div>
            <div class="meta-row"><strong>Reviewed by:</strong> ${editorName}</div>
            <div class="meta-row"><strong>Published on:</strong> ${new Date(publishedAt).toLocaleString('en-GB', { timeZone: 'UTC' })} UTC</div>
            <div style="margin-top: 16px;">
              <a href="${liveUrl}" class="btn" target="_blank">View Live Article</a>
            </div>
          </div>

          <p style="font-size: 14px; color: #475569;">
            Your story meets all RadarDesk AP Style and journalism standards. Thank you for your contribution to Travel Radar's global aviation coverage.
          </p>

          <p style="margin-top: 28px; font-size: 13px; color: #64748b;">
            Best regards,<br/>
            <strong>The Travel Radar Editorial Team</strong><br/>
            <span style="color: #94a3b8;">RadarDesk • travelradar.aero</span>
          </p>
        </div>
        <div class="footer">
          This is an automated notification from RadarDesk CMS. Please do not reply directly to this email.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Travel Radar" <hello@travelradar.aero>',
      to,
      subject: `Approved & Published: "${articleTitle}" - RadarDesk Editorial`,
      html,
      attachments,
    });
    console.log(`[SMTP] Approval email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[SMTP] Failed to send approval email to ${to}:`, error);
    return { success: false, error: error.message };
  }
};

/**
 * Send an email notification when an article is returned to author with revisions requested.
 */
export const sendRejectionEmail = async ({
  to,
  authorName = 'Writer',
  articleTitle = 'Your Story',
  editorName = 'RadarDesk Editorial Desk',
  reason = 'Revisions requested by the editorial desk before publication.',
}) => {
  if (!to) {
    console.warn('[SMTP] No recipient email provided for rejection notification');
    return { success: false, error: 'Recipient email missing' };
  }

  const cmsUrl = 'https://radardesk.travelradar.aero/cms';

  const attachments = getLogoAttachments();
  const headerHtml = buildEmailHeader({
    title: 'RadarDesk Editorial',
    subtitle: 'Editorial Revision Requested',
    bgColor: '#dc2626',
    gradient: 'linear-gradient(135deg, #dc2626, #f97316)',
    hasLocalLogo: attachments.length > 0,
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .content { padding: 32px 28px; line-height: 1.6; }
        .feedback-box { background: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 20px; margin: 24px 0; }
        .article-title { font-size: 17px; font-weight: 700; color: #9f1239; margin-bottom: 8px; }
        .feedback-title { font-size: 13px; font-weight: 700; color: #be123c; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 12px; margin-bottom: 4px; }
        .feedback-text { background: #ffffff; border: 1px solid #fda4af; border-radius: 8px; padding: 14px; font-size: 14px; color: #334155; line-height: 1.5; font-style: italic; }
        .btn { display: inline-block; background-color: #dc2626; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 14px; margin-top: 16px; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        ${headerHtml}
        <div class="content">
          <p>Hello <strong>${authorName}</strong>,</p>
          <p>Your draft has been reviewed by the editorial desk and returned for revisions before it can be published.</p>
          
          <div class="feedback-box">
            <div class="article-title">${articleTitle}</div>
            <div style="font-size: 13px; color: #64748b;"><strong>Reviewed by:</strong> ${editorName}</div>
            
            <div class="feedback-title">Editor Notes & Required Changes:</div>
            <div class="feedback-text">
              "${reason}"
            </div>

            <div style="margin-top: 18px;">
              <a href="${cmsUrl}" class="btn" target="_blank">Open Story in Writer's Portal</a>
            </div>
          </div>

          <p style="font-size: 14px; color: #475569;">
            Please log in to your RadarDesk Writer's Portal, apply the requested changes or photo attribution, and resubmit for review once ready.
          </p>

          <p style="margin-top: 28px; font-size: 13px; color: #64748b;">
            Best regards,<br/>
            <strong>The Travel Radar Editorial Team</strong><br/>
            <span style="color: #94a3b8;">RadarDesk • travelradar.aero</span>
          </p>
        </div>
        <div class="footer">
          This is an automated notification from RadarDesk CMS. Please do not reply directly to this email.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Travel Radar" <hello@travelradar.aero>',
      to,
      subject: `Revision Requested: "${articleTitle}" - RadarDesk Editorial`,
      html,
      attachments,
    });
    console.log(`[SMTP] Rejection email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[SMTP] Failed to send rejection email to ${to}:`, error);
    return { success: false, error: error.message };
  }
};

/**
 * Send a secure One-Time Passcode (OTP) for Microsoft 365 / Corporate SSO verification.
 */
export const sendSsoVerificationEmail = async ({
  to,
  code,
  expiryMinutes = 10,
}) => {
  if (!to || !code) {
    return { success: false, error: 'Recipient email and verification code are required' };
  }

  const attachments = getLogoAttachments();
  const headerHtml = buildEmailHeader({
    title: 'Microsoft 365 Verification Code',
    subtitle: 'RadarDesk Security & Identity Verification',
    bgColor: '#0078d4',
    gradient: 'linear-gradient(135deg, #0078d4, #20a6eb)',
    hasLocalLogo: attachments.length > 0,
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
        .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .content { padding: 32px 28px; line-height: 1.6; text-align: center; }
        .code-box { background: #f0f9ff; border: 2px dashed #0078d4; border-radius: 12px; padding: 18px 24px; margin: 24px auto; max-width: 240px; letter-spacing: 6px; font-size: 32px; font-weight: 800; color: #0078d4; font-family: ui-monospace, Menlo, Consolas, monospace; }
        .notice { font-size: 12px; color: #64748b; margin-top: 18px; line-height: 1.5; }
        .footer { padding: 16px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        ${headerHtml}
        <div class="content">
          <p style="font-size: 14px; color: #334155; margin-bottom: 8px;">
            A corporate sign-in request was received for <strong>${to}</strong>.
          </p>
          <p style="font-size: 13px; color: #64748b;">
            Enter the 6-digit verification code below to verify your corporate identity:
          </p>
          
          <div class="code-box">${code}</div>

          <p class="notice">
            This verification code expires in <strong>${expiryMinutes} minutes</strong>.<br/>
            Never share this code with anyone. Travel Radar administrators will never ask for your code.
          </p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Travel Radar Media Group &bull; Corporate Entra ID SSO
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Travel Radar Security" <${process.env.SMTP_USER || 'hello@travelradar.aero'}>`,
      to,
      subject: `[${code}] Your Travel Radar Microsoft 365 Verification Code`,
      html,
      attachments,
    });
    console.log(`[SMTP] SSO Verification email dispatched to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[SMTP] Failed to send verification code to ${to}:`, error);
    return { success: false, error: error.message };
  }
};

export default {
  verifySmtp,
  sendApprovalEmail,
  sendRejectionEmail,
  sendSsoVerificationEmail,
};

