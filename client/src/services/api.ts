// api.ts — demo implementation.
// Same interface as the original ApiService, but every call is served from
// static JSON + localStorage. No requests leave the browser.
// Original endpoints: /api/<user_id>/rooms, /api/new_room,
// /api/rooms/<id>/messages, /api/rooms/<id>/messages/bot,
// /api/analytics/weekly_activity.
import {
  MessagesResponse,
  RoomsResponse,
  CreateRoomResponse,
  MessagePairResponse,
  GetRoomsParams,
  Room,
  Message,
  WeeklyActivity,
} from '@/types';
import { authService } from './auth';
import { readJson, wait, writeJson } from '@/lib/demoStore';
import { DEMO_FALLBACK_ANSWER, findScenarioByQuestion } from '@/lib/scenarios';

const roomsKey = (userId: number) => `rooms:${userId}`;
const messagesKey = (roomId: string) => `messages:${roomId}`;

// Simulated "thinking" time before the typed answer starts.
const BOT_DELAY_MS = { min: 900, max: 1600 };

class ApiService {
  private getUserId(): number {
    const user = authService.getUser();
    if (!user?.id) {
      throw new Error('User is not authenticated.');
    }
    return user.id;
  }

  private readRooms(userId: number): Room[] {
    return readJson<Room[]>(roomsKey(userId), []);
  }

  private writeRooms(userId: number, rooms: Room[]) {
    writeJson(roomsKey(userId), rooms);
  }

  private readMessages(roomId: string): Message[] {
    return readJson<Message[]>(messagesKey(roomId), []);
  }

  private writeMessages(roomId: string, messages: Message[]) {
    writeJson(messagesKey(roomId), messages);
  }

  private touchRoom(roomId: string) {
    const userId = this.getUserId();
    const now = new Date().toISOString();
    this.writeRooms(
      userId,
      this.readRooms(userId).map((room) =>
        String(room.room_id) === roomId ? { ...room, updated_at: now } : room
      )
    );
  }

  async getRooms(params: GetRoomsParams = {}): Promise<RoomsResponse> {
    const userId = this.getUserId();
    const limit = params.limit || 10;
    const page = params.page && params.page > 0 ? params.page : 1;
    const offset = (page - 1) * limit;

    const all = this.readRooms(userId).sort(
      (a, b) =>
        new Date(b.updated_at || b.created_at || 0).getTime() -
        new Date(a.updated_at || a.created_at || 0).getTime()
    );

    return {
      data: all.slice(offset, offset + limit),
      total: all.length,
      hasMore: offset + limit < all.length,
    };
  }

  async createRoom(name?: string): Promise<CreateRoomResponse> {
    const userId = this.getUserId();
    const now = new Date().toISOString();
    const room: Room = {
      room_id: Date.now(),
      room_name: name || 'New chat',
      created_at: now,
      updated_at: now,
      user_id: userId,
    };
    this.writeRooms(userId, [room, ...this.readRooms(userId)]);
    return { room_id: room.room_id, room_name: room.room_name, created_at: now };
  }

  async getMessages(roomId: string): Promise<MessagesResponse> {
    // Stored replies are always shown fully typed when a room is reopened.
    const messages = this.readMessages(roomId).map((msg) => ({ ...msg, animate: false }));
    return { messages };
  }

  async sendMessageToBot(roomId: string, message: string): Promise<MessagePairResponse> {
    const scenario = findScenarioByQuestion(message);
    const now = Date.now();

    await wait(BOT_DELAY_MS.min + Math.random() * (BOT_DELAY_MS.max - BOT_DELAY_MS.min));

    const bot = scenario
      ? {
          text: scenario.answer,
          scenarioId: scenario.id,
          sources: scenario.sources,
          sourceNote: scenario.sourceNote,
          chart: scenario.chart,
          excel: scenario.attachment?.type === 'excel' ? scenario.attachment.href : undefined,
          document: scenario.attachment?.type === 'document' ? scenario.attachment.href : undefined,
          attachmentLabel: scenario.attachment?.label,
        }
      : { text: DEMO_FALLBACK_ANSWER };

    const userMessage: Message = {
      id: `user-${now}`,
      room_id: roomId,
      content: message,
      role: 'user',
      created_at: new Date(now).toISOString(),
      scenarioId: scenario?.id,
    };
    const botMessage: Message = {
      id: `bot-${now}`,
      room_id: roomId,
      content: bot.text,
      role: 'assistant',
      created_at: new Date().toISOString(),
      ...bot,
    };

    this.writeMessages(roomId, [...this.readMessages(roomId), userMessage, botMessage]);
    this.touchRoom(roomId);

    return { user: { text: message }, bot };
  }

  /** Demo-only: empties a conversation so every scenario can be tried again. */
  async clearMessages(roomId: string): Promise<void> {
    this.writeMessages(roomId, []);
    this.touchRoom(roomId);
  }

  async testConnection(): Promise<boolean> {
    return true;
  }

  /** Counts the visitor's own questions per day over the last 7 days. */
  async getWeeklyActivity(): Promise<WeeklyActivity[]> {
    let userId: number;
    try {
      userId = this.getUserId();
    } catch {
      return [];
    }

    const days: WeeklyActivity[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date(today);
      day.setDate(today.getDate() - i);
      days.push({ day: day.toISOString(), total: 0 });
    }

    this.readRooms(userId).forEach((room) => {
      this.readMessages(String(room.room_id))
        .filter((msg) => msg.role === 'user')
        .forEach((msg) => {
          const created = new Date(msg.created_at);
          created.setHours(0, 0, 0, 0);
          const bucket = days.find((d) => new Date(d.day).getTime() === created.getTime());
          if (bucket) bucket.total += 1;
        });
    });

    return days;
  }
}

export const apiService = new ApiService();
