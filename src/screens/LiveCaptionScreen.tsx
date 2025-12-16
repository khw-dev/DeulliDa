import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { speechRecognitionService } from "../services/SpeechRecognitionService";
import { storageService } from "../services/StorageService";
import { koreanNLPEngine } from "../ai/KoreanNLPEngine";
import { emotionAnalyzer } from "../ai/EmotionAnalyzer";
import {
  ConversationSession,
  SubtitleItem as SubtitleItemType,
  ConversationCategory,
  SpeechRecognitionResult,
} from "../types";
import { SubtitleItem } from "../components/SubtitleItem";
import { generateUUID } from "../utils/uuid";

interface Props {
  navigation: any;
}

const CATEGORY_OPTIONS: { value: ConversationCategory; label: string }[] = [
  { value: "medical", label: "병원" },
  { value: "work", label: "업무" },
  { value: "shopping", label: "쇼핑" },
  { value: "education", label: "교육" },
  { value: "official", label: "관공서" },
  { value: "daily", label: "일상" },
  { value: "other", label: "기타" },
];

export const LiveCaptionScreen: React.FC<Props> = ({ navigation }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [subtitles, setSubtitles] = useState<SubtitleItemType[]>([]);
  const [currentSession, setCurrentSession] =
    useState<ConversationSession | null>(null);
  const [selectedCategory, setSelectedCategory] =
    useState<ConversationCategory>("daily");
  const [fontSize, setFontSize] = useState(16);
  const [showEmotion, setShowEmotion] = useState(true);
  const [inputText, setInputText] = useState("");
  const [showManualInput, setShowManualInput] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const settings = await storageService.getSettings();
    const fontSizes = { small: 14, medium: 16, large: 20 };
    setFontSize(fontSizes[settings.fontSize]);
    setShowEmotion(settings.showEmotions);
  };

  const processText = useCallback((result: SpeechRecognitionResult) => {
    if (!result.text.trim()) return;

    const nlpResult = koreanNLPEngine.analyze(result.text);

    let emotionResult;
    if (result.emotion && result.emotionConfidence) {
      emotionResult = {
        emotion: result.emotion,
        confidence: result.emotionConfidence,
        emoji: "",
      };
    } else {
      emotionResult = emotionAnalyzer.analyze(result.text);
    }

    const newSubtitle: SubtitleItemType = {
      id: generateUUID(),
      text: result.text,
      timestamp: result.timestamp,
      highlightedSegments: nlpResult.highlightedSegments,
      isImportant: nlpResult.isImportant,
      emotion: emotionResult,
    };

    setSubtitles((prev) => [...prev, newSubtitle]);
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  const startSession = async () => {
    const session: ConversationSession = {
      id: generateUUID(),
      title: `대화 ${new Date().toLocaleDateString("ko-KR")}`,
      startTime: new Date(),
      category: selectedCategory,
      subtitles: [],
      isRecording: true,
    };
    setCurrentSession(session);
    setSubtitles([]);

    const started = await speechRecognitionService.startListening(processText);
    if (started) {
      setIsRecording(true);
    } else {
      Alert.alert(
        "권한 필요",
        "마이크 권한이 필요합니다. 텍스트 입력 모드를 사용하시겠습니까?",
        [
          { text: "취소", style: "cancel" },
          { text: "텍스트 입력", onPress: () => setShowManualInput(true) },
        ]
      );
    }
  };

  const stopSession = async () => {
    await speechRecognitionService.stopListening();
    setIsRecording(false);

    if (currentSession && subtitles.length > 0) {
      const updatedSession: ConversationSession = {
        ...currentSession,
        endTime: new Date(),
        subtitles,
        isRecording: false,
      };
      await storageService.saveConversation(updatedSession);
      Alert.alert("저장 완료", "대화가 저장되었습니다.");
    }

    setCurrentSession(null);
  };

  const handleManualSubmit = () => {
    if (!inputText.trim()) return;

    processText({
      text: inputText.trim(),
      confidence: 1.0,
      isFinal: true,
      timestamp: new Date(),
    });

    setInputText("");
  };

  const renderSubtitle = useCallback(
    ({ item }: { item: SubtitleItemType }) => (
      <SubtitleItem item={item} fontSize={fontSize} showEmotion={showEmotion} />
    ),
    [fontSize, showEmotion]
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>이전</Text>
        </Pressable>
        <Text style={styles.title}>실시간 자막</Text>
        <Pressable
          style={styles.modeButton}
          onPress={() => setShowManualInput(!showManualInput)}
        >
          <Text style={styles.modeText}>
            {showManualInput ? "마이크" : "키보드"}
          </Text>
        </Pressable>
      </View>

      {!isRecording && !showManualInput && (
        <View style={styles.categoryContainer}>
          <Text style={styles.categoryLabel}>대화 유형</Text>
          <View style={styles.categoryList}>
            {CATEGORY_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={[
                  styles.categoryChip,
                  selectedCategory === option.value &&
                    styles.categoryChipActive,
                ]}
                onPress={() => setSelectedCategory(option.value)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    selectedCategory === option.value &&
                      styles.categoryChipTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={subtitles}
        renderItem={renderSubtitle}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {isRecording ? "듣고 있어요" : "대화를 시작해보세요"}
            </Text>
            <Text style={styles.emptyDescription}>
              {showManualInput
                ? "아래에 텍스트를 입력하세요"
                : isRecording
                ? "말씀하시면 텍스트로 변환됩니다"
                : "아래 버튼을 눌러 녹음을 시작하세요"}
            </Text>
          </View>
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.bottomContainer}
      >
        {showManualInput ? (
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="대화 내용을 입력하세요"
              placeholderTextColor="#ADB5BD"
              multiline
              onSubmitEditing={handleManualSubmit}
              returnKeyType="send"
            />
            <Pressable style={styles.sendButton} onPress={handleManualSubmit}>
              <Text style={styles.sendButtonText}>추가</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.controlContainer}>
            <Pressable
              style={[
                styles.recordButton,
                isRecording && styles.recordButtonActive,
              ]}
              onPress={isRecording ? stopSession : startSession}
            >
              <View
                style={[
                  styles.recordIcon,
                  isRecording && styles.recordIconActive,
                ]}
              />
            </Pressable>
            <Text style={styles.recordLabel}>
              {isRecording ? "탭하여 종료" : "탭하여 시작"}
            </Text>
          </View>
        )}

        {showManualInput && subtitles.length > 0 && (
          <Pressable style={styles.saveButton} onPress={stopSession}>
            <Text style={styles.saveButtonText}>대화 저장</Text>
          </Pressable>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  backButton: {
    paddingVertical: 4,
  },
  backText: {
    fontSize: 16,
    color: "#3182F6",
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#191F28",
  },
  modeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#F1F3F5",
    borderRadius: 14,
  },
  modeText: {
    fontSize: 13,
    color: "#4E5968",
    fontWeight: "500",
  },
  categoryContainer: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4E5968",
    marginBottom: 12,
  },
  categoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F1F3F5",
  },
  categoryChipActive: {
    backgroundColor: "#3182F6",
  },
  categoryChipText: {
    fontSize: 14,
    color: "#4E5968",
    fontWeight: "500",
  },
  categoryChipTextActive: {
    color: "#FFFFFF",
  },
  listContent: {
    flexGrow: 1,
    paddingVertical: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 120,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#191F28",
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#8B95A1",
  },
  bottomContainer: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F1F3F5",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 16,
    gap: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: "#F1F3F5",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: "#191F28",
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: "#3182F6",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  sendButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  saveButton: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#191F28",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  controlContainer: {
    alignItems: "center",
    paddingVertical: 24,
  },
  recordButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#F1F3F5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  recordButtonActive: {
    backgroundColor: "#FFEBEE",
  },
  recordIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#3182F6",
  },
  recordIconActive: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: "#EF5350",
  },
  recordLabel: {
    fontSize: 14,
    color: "#8B95A1",
    fontWeight: "500",
  },
});
