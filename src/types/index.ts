export type HighlightType =
  | "date"
  | "money"
  | "number"
  | "name"
  | "place"
  | "medicine"
  | "important"
  | "task";

export interface HighlightedSegment {
  text: string;
  type: HighlightType | null;
  startIndex: number;
  endIndex: number;
}

export type EmotionType =
  | "happy"
  | "sad"
  | "angry"
  | "surprised"
  | "fearful"
  | "neutral"
  | "confused"
  | "excited";

export interface EmotionAnalysis {
  emotion: EmotionType;
  confidence: number;
  emoji: string;
}

export interface SubtitleItem {
  id: string;
  text: string;
  timestamp: Date;
  highlightedSegments: HighlightedSegment[];
  isImportant: boolean;
  emotion?: EmotionAnalysis;
}

export interface ConversationSession {
  id: string;
  title: string;
  startTime: Date;
  endTime?: Date;
  location?: string;
  category: ConversationCategory;
  subtitles: SubtitleItem[];
  audioPath?: string;
  summary?: ConversationSummary;
  isRecording: boolean;
}

export type ConversationCategory =
  | "medical"
  | "work"
  | "shopping"
  | "education"
  | "daily"
  | "official"
  | "other";

export interface ConversationSummary {
  dates: ExtractedInfo[];
  amounts: ExtractedInfo[];
  warnings: ExtractedInfo[];
  tasks: ExtractedInfo[];
  names: ExtractedInfo[];
  places: ExtractedInfo[];
  medicines: ExtractedInfo[];
  overview: string;
}

export interface ExtractedInfo {
  text: string;
  context: string;
  timestamp: Date;
}

export interface SearchResult {
  conversationId: string;
  conversationTitle: string;
  subtitleId: string;
  matchedText: string;
  context: string;
  timestamp: Date;
  category: ConversationCategory;
}

export interface UserSettings {
  autoSave: boolean;
  saveAudio: boolean;
  saveLocation: boolean;
  highlightDates: boolean;
  highlightMoney: boolean;
  highlightNames: boolean;
  highlightImportant: boolean;
  showEmotions: boolean;
  fontSize: "small" | "medium" | "large";
  theme: "light" | "dark";
  privacyConsent: boolean;
  medicalRecordEnabled: boolean;
  openaiApiKey?: string;
  serverUrl?: string;
}

export interface NLPAnalysisResult {
  highlightedSegments: HighlightedSegment[];
  isImportant: boolean;
  extractedEntities: {
    dates: string[];
    amounts: string[];
    names: string[];
    places: string[];
    medicines: string[];
    tasks: string[];
  };
}

export interface SpeechRecognitionResult {
  text: string;
  confidence: number;
  isFinal: boolean;
  timestamp: Date;
  emotion?: EmotionType;
  emotionConfidence?: number;
}
