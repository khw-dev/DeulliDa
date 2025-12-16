import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  SafeAreaView,
  StatusBar,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { storageService } from "../services/StorageService";
import { summaryService } from "../services/SummaryService";
import { ConversationSession, ConversationSummary } from "../types";
import { SubtitleItem } from "../components/SubtitleItem";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface Props {
  route: { params: { conversationId: string } };
  navigation: any;
}

const CATEGORY_LABELS: Record<string, string> = {
  medical: "병원",
  work: "업무",
  shopping: "쇼핑",
  education: "교육",
  daily: "일상",
  official: "관공서",
  other: "기타",
};

export const ConversationDetailScreen: React.FC<Props> = ({
  route,
  navigation,
}) => {
  const { conversationId } = route.params;
  const [conversation, setConversation] = useState<ConversationSession | null>(
    null
  );
  const [summary, setSummary] = useState<ConversationSummary | null>(null);
  const [activeTab, setActiveTab] = useState<"transcript" | "summary">(
    "transcript"
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadConversation();
  }, [conversationId]);

  const loadConversation = async () => {
    const data = await storageService.getConversation(conversationId);
    if (data) {
      setConversation(data);
      if (data.summary) {
        setSummary(data.summary);
      }
    }
  };

  const generateSummary = async () => {
    if (!conversation) return;
    setIsLoading(true);
    try {
      const newSummary = await summaryService.generateSummary(conversation);
      setSummary(newSummary);
      const updated = { ...conversation, summary: newSummary };
      await storageService.saveConversation(updated);
    } catch (error) {
      console.error("Summary generation failed:", error);
    }
    setIsLoading(false);
  };

  if (!conversation) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3182F6" />
        </View>
      </SafeAreaView>
    );
  }

  const renderSummarySection = (
    title: string,
    items: { text: string; context: string }[]
  ) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.summarySection}>
        <Text style={styles.summarySectionTitle}>{title}</Text>
        {items.map((item, index) => (
          <View key={index} style={styles.summaryItem}>
            <Text style={styles.summaryItemText}>{item.text}</Text>
            {item.context && (
              <Text style={styles.summaryItemContext} numberOfLines={1}>
                {item.context}
              </Text>
            )}
          </View>
        ))}
      </View>
    );
  };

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
        <View style={styles.headerInfo}>
          <Text style={styles.categoryLabel}>
            {CATEGORY_LABELS[conversation.category]}
          </Text>
          <Text style={styles.dateLabel}>
            {format(conversation.startTime, "M월 d일 EEEE HH:mm", {
              locale: ko,
            })}
          </Text>
        </View>
      </View>

      <View style={styles.tabContainer}>
        <Pressable
          style={[styles.tab, activeTab === "transcript" && styles.tabActive]}
          onPress={() => setActiveTab("transcript")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "transcript" && styles.tabTextActive,
            ]}
          >
            전체 내용
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === "summary" && styles.tabActive]}
          onPress={() => setActiveTab("summary")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "summary" && styles.tabTextActive,
            ]}
          >
            요약
          </Text>
        </Pressable>
      </View>

      {activeTab === "transcript" ? (
        <FlatList
          data={conversation.subtitles}
          renderItem={({ item }) => <SubtitleItem item={item} />}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <ScrollView
          style={styles.summaryContainer}
          contentContainerStyle={styles.summaryContent}
        >
          {!summary ? (
            <View style={styles.noSummary}>
              <Text style={styles.noSummaryText}>아직 요약이 없습니다</Text>
              <Pressable
                style={styles.generateButton}
                onPress={generateSummary}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.generateButtonText}>요약 생성</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <>
              {summary.overview && (
                <View style={styles.overviewSection}>
                  <Text style={styles.overviewTitle}>전체 요약</Text>
                  <Text style={styles.overviewText}>{summary.overview}</Text>
                </View>
              )}
              {renderSummarySection("날짜/시간", summary.dates)}
              {renderSummarySection("금액", summary.amounts)}
              {renderSummarySection("이름", summary.names)}
              {renderSummarySection("장소", summary.places)}
              {renderSummarySection("약/복용", summary.medicines)}
              {renderSummarySection("중요 사항", summary.warnings)}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  backButton: {
    marginRight: 16,
  },
  backText: {
    fontSize: 16,
    color: "#3182F6",
    fontWeight: "500",
  },
  headerInfo: {
    flex: 1,
  },
  categoryLabel: {
    fontSize: 12,
    color: "#8B95A1",
    marginBottom: 2,
  },
  dateLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#191F28",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  tab: {
    paddingVertical: 14,
    marginRight: 24,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: "#3182F6",
  },
  tabText: {
    fontSize: 15,
    color: "#8B95A1",
    fontWeight: "500",
  },
  tabTextActive: {
    color: "#3182F6",
    fontWeight: "600",
  },
  listContent: {
    paddingVertical: 8,
  },
  summaryContainer: {
    flex: 1,
  },
  summaryContent: {
    padding: 20,
  },
  noSummary: {
    alignItems: "center",
    paddingTop: 60,
  },
  noSummaryText: {
    fontSize: 16,
    color: "#8B95A1",
    marginBottom: 20,
  },
  generateButton: {
    backgroundColor: "#3182F6",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 120,
    alignItems: "center",
  },
  generateButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  overviewSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  overviewTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8B95A1",
    marginBottom: 12,
  },
  overviewText: {
    fontSize: 15,
    color: "#191F28",
    lineHeight: 24,
  },
  summarySection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  summarySectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3182F6",
    marginBottom: 12,
  },
  summaryItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  summaryItemText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#191F28",
    marginBottom: 2,
  },
  summaryItemContext: {
    fontSize: 13,
    color: "#8B95A1",
  },
});
