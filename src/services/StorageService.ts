import AsyncStorage from "@react-native-async-storage/async-storage";
import { ConversationSession, UserSettings, SearchResult } from "../types";

const CONVERSATIONS_KEY = "deullida_conversations";
const SETTINGS_KEY = "deullida_settings";

const DEFAULT_SETTINGS: UserSettings = {
  autoSave: true,
  saveAudio: false,
  saveLocation: false,
  highlightDates: true,
  highlightMoney: true,
  highlightNames: true,
  highlightImportant: true,
  showEmotions: true,
  fontSize: "medium",
  theme: "light",
  privacyConsent: false,
  medicalRecordEnabled: false,
  openaiApiKey: "",
};

class StorageService {
  async saveConversation(conversation: ConversationSession): Promise<void> {
    try {
      const conversations = await this.getAllConversations();
      const index = conversations.findIndex((c) => c.id === conversation.id);

      if (index >= 0) {
        conversations[index] = conversation;
      } else {
        conversations.unshift(conversation);
      }

      await AsyncStorage.setItem(
        CONVERSATIONS_KEY,
        JSON.stringify(conversations)
      );
    } catch (error) {
      console.error("Save conversation failed:", error);
    }
  }

  async getAllConversations(): Promise<ConversationSession[]> {
    try {
      const data = await AsyncStorage.getItem(CONVERSATIONS_KEY);
      if (!data) return [];

      const conversations = JSON.parse(data);
      return conversations.map((c: any) => ({
        ...c,
        startTime: new Date(c.startTime),
        endTime: c.endTime ? new Date(c.endTime) : undefined,
        subtitles: c.subtitles.map((s: any) => ({
          ...s,
          timestamp: new Date(s.timestamp),
        })),
      }));
    } catch (error) {
      console.error("Get conversations failed:", error);
      return [];
    }
  }

  async getConversation(id: string): Promise<ConversationSession | null> {
    const conversations = await this.getAllConversations();
    return conversations.find((c) => c.id === id) || null;
  }

  async deleteConversation(id: string): Promise<void> {
    try {
      const conversations = await this.getAllConversations();
      const filtered = conversations.filter((c) => c.id !== id);
      await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error("Delete conversation failed:", error);
    }
  }

  async searchConversations(query: string): Promise<SearchResult[]> {
    const conversations = await this.getAllConversations();
    const results: SearchResult[] = [];
    const lowerQuery = query.toLowerCase();

    conversations.forEach((conversation) => {
      conversation.subtitles.forEach((subtitle) => {
        if (subtitle.text.toLowerCase().includes(lowerQuery)) {
          results.push({
            conversationId: conversation.id,
            conversationTitle: conversation.title,
            subtitleId: subtitle.id,
            matchedText: subtitle.text,
            context: subtitle.text,
            timestamp: subtitle.timestamp,
            category: conversation.category,
          });
        }
      });
    });

    return results;
  }

  async getSettings(): Promise<UserSettings> {
    try {
      const data = await AsyncStorage.getItem(SETTINGS_KEY);
      if (!data) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch (error) {
      console.error("Get settings failed:", error);
      return DEFAULT_SETTINGS;
    }
  }

  async saveSettings(settings: Partial<UserSettings>): Promise<void> {
    try {
      const current = await this.getSettings();
      const updated = { ...current, ...settings };
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error("Save settings failed:", error);
    }
  }

  async getMedicalConversations(): Promise<ConversationSession[]> {
    const conversations = await this.getAllConversations();
    return conversations.filter((c) => c.category === "medical");
  }

  async getConversationsByCategory(
    category: string
  ): Promise<ConversationSession[]> {
    const conversations = await this.getAllConversations();
    return conversations.filter((c) => c.category === category);
  }

  async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([CONVERSATIONS_KEY, SETTINGS_KEY]);
    } catch (error) {
      console.error("Clear data failed:", error);
    }
  }
}

export const storageService = new StorageService();
