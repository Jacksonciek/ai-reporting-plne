// Demo admin service: transactions and OCR history live in localStorage,
// seeded from data/transactions.json. PDF "extraction" replays the prepared
// results in data/ocr-samples.json instead of calling the backend + OpenAI.
// Original endpoints: /api/admin/login, /api/admin/transactions[/<id>],
// /api/admin/transactions/upload[/confirm], /api/admin/ocr-history.
import { AdminLoginResponse, OcrHistoryEntry, Transaction } from '@/types';
import { rawStorage, readJson, resetDemoData, wait, writeJson } from '@/lib/demoStore';
import { demoUserId } from './auth';
import seed from '../../data/transactions.json';
import ocrSamples from '../../data/ocr-samples.json';

const ADMIN_TOKEN_KEY = 'ai-reporting-admin-token';
const ADMIN_USER_KEY = 'ai-reporting-admin-user';
const USER_TOKEN_KEY = 'ai-reporting-token';
const USER_KEY = 'ai-reporting-user';

const TRANSACTIONS_KEY = 'transactions';
const OCR_HISTORY_KEY = 'ocr-history';

export const DEMO_ADMIN_USERNAME = 'Jacksonciek-admin';

export interface OcrSample {
  id: string;
  title: string;
  filename: string;
  file: string;
  filesize_bytes: number;
  page_count: number;
  records: Partial<Transaction>[];
}

export const sampleDocuments = ocrSamples.samples as OcrSample[];

const syncChatSession = (token: string, user: { id?: number; username?: string; chat_user_id?: number }) => {
  const chatUserId = user.chat_user_id || user.id;
  if (!chatUserId) return;
  rawStorage.set(USER_TOKEN_KEY, token);
  rawStorage.set(
    USER_KEY,
    JSON.stringify({
      id: chatUserId,
      username: user.username || 'admin',
    })
  );
};

export const adminAuth = {
  // Password is ignored: the demo admin is a local account.
  async login(username: string, _password?: string): Promise<AdminLoginResponse> {
    const name = username.trim() || DEMO_ADMIN_USERNAME;
    const id = demoUserId(name);
    const data: AdminLoginResponse = {
      token: `demo-admin-session-${id}`,
      user: { id, username: name, role: 'admin', chat_user_id: id },
      message: 'Signed in to the demo admin console.',
    };
    rawStorage.set(ADMIN_TOKEN_KEY, data.token);
    rawStorage.set(ADMIN_USER_KEY, JSON.stringify(data.user));
    syncChatSession(data.token, data.user);
    return data;
  },
  logout() {
    rawStorage.remove(ADMIN_TOKEN_KEY);
    rawStorage.remove(ADMIN_USER_KEY);
    rawStorage.remove(USER_TOKEN_KEY);
    rawStorage.remove(USER_KEY);
  },
  getToken(): string | null {
    return rawStorage.get(ADMIN_TOKEN_KEY);
  },
  getUser() {
    const raw = rawStorage.get(ADMIN_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  ensureChatSession() {
    const adminToken = rawStorage.get(ADMIN_TOKEN_KEY);
    const adminUserRaw = rawStorage.get(ADMIN_USER_KEY);
    if (!adminToken || !adminUserRaw) return;
    if (rawStorage.get(USER_TOKEN_KEY) && rawStorage.get(USER_KEY)) return;
    try {
      syncChatSession(adminToken, JSON.parse(adminUserRaw));
    } catch {
      return;
    }
  },
  isAuthenticated(): boolean {
    return Boolean(rawStorage.get(ADMIN_TOKEN_KEY));
  },
};

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', mei: '05', jun: '06',
  jul: '07', aug: '08', agu: '08', sep: '09', oct: '10', okt: '10', nov: '11', dec: '12', des: '12',
};

/** "03 Jan 2025" -> "2025-01-03" (OCR output uses the PDF's date format). */
const toIsoDate = (value?: string | number) => {
  if (value === undefined || value === null) return value;
  const text = String(value).trim();
  const match = text.match(/^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/);
  if (!match) return text;
  const month = MONTHS[match[2].toLowerCase()];
  return month ? `${match[3]}-${month}-${match[1].padStart(2, '0')}` : text;
};

const readTransactions = (): Transaction[] =>
  readJson<Transaction[]>(TRANSACTIONS_KEY, seed.transactions as Transaction[]);
const writeTransactions = (rows: Transaction[]) => writeJson(TRANSACTIONS_KEY, rows);
const readHistory = (): OcrHistoryEntry[] => readJson<OcrHistoryEntry[]>(OCR_HISTORY_KEY, []);
const writeHistory = (rows: OcrHistoryEntry[]) => writeJson(OCR_HISTORY_KEY, rows);

const nextId = (rows: Transaction[]) =>
  rows.reduce((max, row) => Math.max(max, Number(row.id_transaksi) || 0), 0) + 1;

export const adminService = {
  async listTransactions(): Promise<Transaction[]> {
    return [...readTransactions()].sort((a, b) => Number(b.id_transaksi) - Number(a.id_transaksi));
  },

  async createTransaction(payload: Partial<Transaction>): Promise<Transaction> {
    const rows = readTransactions();
    const now = new Date().toISOString();
    const saved: Transaction = { ...payload, id_transaksi: nextId(rows), created_at: now, updated_at: now };
    writeTransactions([...rows, saved]);
    return saved;
  },

  async updateTransaction(id: string, payload: Partial<Transaction>): Promise<Transaction> {
    const rows = readTransactions();
    const existing = rows.find((row) => String(row.id_transaksi) === id);
    if (!existing) throw new Error('Transaction not found');
    const saved: Transaction = { ...existing, ...payload, id_transaksi: existing.id_transaksi, updated_at: new Date().toISOString() };
    writeTransactions(rows.map((row) => (String(row.id_transaksi) === id ? saved : row)));
    return saved;
  },

  async deleteTransaction(id: string): Promise<void> {
    writeTransactions(readTransactions().filter((row) => String(row.id_transaksi) !== id));
  },

  /**
   * Replays the prepared OCR + LLM extraction for one of the bundled PDFs,
   * with progress steps that mirror the original upload flow.
   */
  async extractSampleDocument(
    sampleId: string,
    onProgress?: (payload: { percent: number; stage: 'uploading' | 'processing' | 'success' | 'failed' }) => void
  ): Promise<{ records: Partial<Transaction>[]; history?: OcrHistoryEntry | null }> {
    const sample = sampleDocuments.find((item) => item.id === sampleId);
    if (!sample) throw new Error('Sample document not found');

    for (const percent of [10, 25, 45, 65]) {
      onProgress?.({ percent, stage: 'uploading' });
      await wait(220);
    }
    onProgress?.({ percent: 75, stage: 'processing' });
    await wait(900);
    onProgress?.({ percent: 90, stage: 'processing' });
    await wait(700);

    const now = new Date().toISOString();
    const history: OcrHistoryEntry = {
      id: Date.now(),
      transaksi_id: null,
      filename: sample.filename,
      filesize_bytes: sample.filesize_bytes,
      page_count: sample.page_count,
      status: 'processing',
      message: `Extracted ${sample.records.length} row(s). Waiting for confirmation.`,
      fields_json: sample.records[0] as Record<string, unknown>,
      created_at: now,
      updated_at: now,
      completed_at: null,
    };
    writeHistory([history, ...readHistory()].slice(0, 40));

    onProgress?.({ percent: 100, stage: 'success' });
    return { records: sample.records.map((record) => ({ ...record })), history };
  },

  async confirmOcrUpload(
    historyId: number | undefined,
    records: Partial<Transaction>[],
    _targetId?: string
  ): Promise<{ transactions: Transaction[]; history?: OcrHistoryEntry | null }> {
    await wait(500);
    const rows = readTransactions();
    const history = readHistory();
    const entry = history.find((item) => item.id === historyId);
    const now = new Date().toISOString();

    let id = nextId(rows);
    const created: Transaction[] = records.map((record) => ({
      ...record,
      tanggal: toIsoDate(record.tanggal) as string | undefined,
      id_transaksi: id++,
      source_filename: entry?.filename,
      created_at: now,
      updated_at: now,
    }));
    writeTransactions([...rows, ...created]);

    let updatedEntry: OcrHistoryEntry | null = null;
    if (entry) {
      updatedEntry = {
        ...entry,
        status: 'success',
        transaksi_id: Number(created[0]?.id_transaksi) || null,
        message: `Saved ${created.length} transaction(s).`,
        updated_at: now,
        completed_at: now,
      };
      writeHistory(history.map((item) => (item.id === entry.id ? updatedEntry! : item)));
    }

    return { transactions: created.reverse(), history: updatedEntry };
  },

  async listOcrHistory(limit = 30): Promise<OcrHistoryEntry[]> {
    return readHistory().slice(0, limit);
  },

  /** Restores the seed transactions and clears OCR history and chat rooms. */
  resetDemo() {
    resetDemoData();
  },
};
