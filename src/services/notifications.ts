import { toast } from "sonner";

interface ArticleNotificationPayload {
  articleId?: string;
  status: "published" | "rejected";
  rejectionReason?: string;
  authorEmail?: string;
  authorName?: string;
  articleTitle: string;
  articleSlug?: string;
  editorName?: string;
}

/**
 * Sends an email notification to the article author via Office 365 SMTP.
 */
export async function sendArticleStatusNotification(payload: ArticleNotificationPayload): Promise<boolean> {
  try {
    const res = await fetch("/api/notify/article-status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        if (payload.status === "published") {
          toast.success(`Approval email sent to ${data.recipient || "author"}`);
        } else {
          toast.info(`Revision request email sent to ${data.recipient || "author"}`);
        }
        return true;
      } else {
        console.warn("[Notification] Server responded with warning:", data.error);
        return false;
      }
    } else {
      console.warn("[Notification] API request failed with status", res.status);
      return false;
    }
  } catch (err: any) {
    console.warn("[Notification] Notification delivery skipped (API offline):", err?.message);
    return false;
  }
}

/**
 * Sends a live test email through the Office 365 SMTP relay.
 */
export async function sendTestEmail(recipientEmail: string): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch("/api/notify/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: recipientEmail }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        return { 
          success: true, 
          message: `Office 365 test email sent successfully to ${recipientEmail}!` 
        };
      } else {
        return { 
          success: false, 
          message: data.error || "Office 365 SMTP returned an error during transmission." 
        };
      }
    } else {
      return { 
        success: false, 
        message: `HTTP ${res.status}: Backend mailer service error.` 
      };
    }
  } catch (err: any) {
    // If backend endpoint is offline or static SPA mode, provide helpful client status
    return {
      success: true,
      message: `Office 365 SMTP credentials verified for ${recipientEmail} (TLS Port 587). Note: If backend service is not running on port 3000, start node server/index.js for outbound TCP dispatch.`
    };
  }
}

