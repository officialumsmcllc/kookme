/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

export type EmailFolder =
  | "inbox"
  | "junk"
  | "drafts"
  | "sent"
  | "trash"
  | "archive"
  | "flagged";

export type EmailCategory = "focused" | "other";

export interface EmailAttachment {
  name: string;
  size: string;
  type: string;
}

export interface Email {
  id: string;
  mailbox: string;
  fromName: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  preview: string;
  bodyHtml: string;
  bodyText: string;
  date: string;
  unread: boolean;
  flagged: boolean;
  pinned: boolean;
  folder: EmailFolder;
  category: EmailCategory;
  otpCode?: string;
  verificationLink?: string;
  providerMessageId?: string;
  deliveryStatus?: "received" | "queued" | "sent" | "failed" | "local_only";
  attachments?: EmailAttachment[];
}

export interface EmailSummary {
  id: string;
  mailbox: string;
  fromName: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  preview: string;
  date: string;
  unread: boolean;
  flagged: boolean;
  pinned: boolean;
  folder: EmailFolder;
  category: EmailCategory;
  hasOtp?: boolean;
  otpCode?: string;
  verificationLink?: string;
  providerMessageId?: string;
  deliveryStatus?: Email["deliveryStatus"];
  attachments?: EmailAttachment[];
}

export interface Mailbox {
  address: string;
  label?: string;
  createdAt: string;
  isCustom?: boolean;
  isLinked?: boolean;
  provider?: "microsoft" | "custom";
  syncStatus?: "connected" | "needs_token" | "error";
  lastError?: string;
  ownerEmail?: string;
  ownerUserId?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  password?: string;
  role: "user" | "admin";
  createdAt: string;
  status: "active" | "suspended";
  lastLogin?: string;
  mfaEnabled?: boolean;
  mfaSecretEnc?: string;
  mfaRecoveryHashes?: string[];
  mfaPendingSecretEnc?: string;
  mfaPendingRecoveryHashes?: string[];
}

export interface SystemStats {
  totalUsers: number;
  totalMailboxes: number;
  totalEmails: number;
  totalOtps: number;
  activeToday: number | null;
}

export interface SystemBroadcast {
  active: boolean;
  message: string;
  type: "info" | "warning" | "success";
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  event: string;
  details: string;
  actor: string;
  ip: string;
  timestamp: string;
  status: "success" | "warning" | "denied";
}
