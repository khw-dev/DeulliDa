import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  SafeAreaView,
  StatusBar,
  TextInput,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { storageService } from "../services/StorageService";
import { ConversationSession, ConversationCategory } from "../types";
import { format, isToday, isYesterday, isThisWeek } from "date-fns";
import { ko } from "date-fns/locale";

interface Props {
  navigation: any;
}

const CATEGORY_LABELS: Record<ConversationCategory, string> = {
  medical: "병원",
  work: "업무",
  shopping: "쇼핑",
  education: "교육",
  daily: "일상",
  official: "관공서",
  other: "기타",
};

const CATEGORY_COLORS: Record<ConversationCategory, string> = {
  medical: "#EF5350",
  work: "#5C6BC0",
  shopping: "#66BB6A",
  education: "#FFA726",
  daily: "#42A5F5",
  official: "#AB47BC",
  other: "#78909C",
};

export const ConversationListScreen: React.FC<Props> = ({ navigation }) => {
  const [conversations, setConversations] = useState<ConversationSession[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] =
    useState<ConversationCategory | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [])
  );

  const loadConversations = async () => {
    const data = await storageService.getAllConversations();
    setConversations(data);
  };

  const formatDate = (date: Date): string => {
    if (isToday(date)) return "오늘";
    if (isYesterday(date)) return "어제";
    if (isThisWeek(date)) return format(date, "EEEE", { locale: ko });
    return format(date, "M월 d일", { locale: ko });
  };

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch = conv.subtitles.some((s) =>
      s.text.toLowerCase().includes(searchQuery.toLowerCase())
    );
    const matchesCategory = !filterCategory || conv.category === filterCategory;
    return (searchQuery ? matchesSearch : true) && matchesCategory;
  });

  const groupedConversations = filteredConversations.reduce((groups, conv) => {
    const dateKey = formatDate(conv.startTime);
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(conv);
    return groups;
  }, {} as Record<string, ConversationSession[]>);

  const deleteConversation = (id: string) => {
    Alert.alert("삭제", "이 대화를 삭제하시겠습니까?", [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: async () => {
          await storageService.deleteConversation(id);
          loadConversations();
        },
      },
    ]);
  };

  const renderConversation = ({ item }: { item: ConversationSession }) => {
    const previewText = item.subtitles[0]?.text || "내용 없음";
    const subtitleCount = item.subtitles.length;

    return (
      <Pressable
        style={({ pressed }) => [
          styles.conversationCard,
          pressed && styles.pressed,
        ]}
        onPress={() =>
          navigation.navigate("ConversationDetail", { conversationId: item.id })
        }
        onLongPress={() => deleteConversation(item.id)}
      >
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: CATEGORY_COLORS[item.category] + "20" },
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                { color: CATEGORY_COLORS[item.category] },
              ]}
            >
              {CATEGORY_LABELS[item.category]}
            </Text>
          </View>
          <Text style={styles.time}>{format(item.startTime, "HH:mm")}</Text>
        </View>
        <Text style={styles.preview} numberOfLines={2}>
          {previewText}
        </Text>
        <Text style={styles.meta}>{subtitleCount}개의 자막</Text>
      </Pressable>
    );
  };

  const renderSection = (dateKey: string) => {
    const items = groupedConversations[dateKey];
    return (
      <View key={dateKey} style={styles.section}>
        <Text style={styles.sectionTitle}>{dateKey}</Text>
        {items.map((item) => (
          <View key={item.id}>{renderConversation({ item })}</View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <Text style={styles.title}>대화 기록</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="대화 내용 검색"
          placeholderTextColor="#ADB5BD"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filterContainer}>
        <Pressable
          style={[
            styles.filterChip,
            !filterCategory && styles.filterChipActive,
          ]}
          onPress={() => setFilterCategory(null)}
        >
          <Text
            style={[
              styles.filterText,
              !filterCategory && styles.filterTextActive,
            ]}
          >
            전체
          </Text>
        </Pressable>
        {(Object.keys(CATEGORY_LABELS) as ConversationCategory[]).map((cat) => (
          <Pressable
            key={cat}
            style={[
              styles.filterChip,
              filterCategory === cat && styles.filterChipActive,
            ]}
            onPress={() =>
              setFilterCategory(filterCategory === cat ? null : cat)
            }
          >
            <Text
              style={[
                styles.filterText,
                filterCategory === cat && styles.filterTextActive,
              ]}
            >
              {CATEGORY_LABELS[cat]}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={Object.keys(groupedConversations)}
        renderItem={({ item }) => renderSection(item)}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>대화 기록이 없습니다</Text>
            <Text style={styles.emptyDescription}>
              실시간 자막으로 대화를 녹음해보세요
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#191F28",
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  searchInput: {
    backgroundColor: "#F1F3F5",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#191F28",
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
    gap: 8,
    flexWrap: "wrap",
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#F1F3F5",
  },
  filterChipActive: {
    backgroundColor: "#3182F6",
  },
  filterText: {
    fontSize: 13,
    color: "#4E5968",
    fontWeight: "500",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8B95A1",
    marginBottom: 12,
  },
  conversationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pressed: {
    backgroundColor: "#F8F9FA",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
  },
  time: {
    fontSize: 12,
    color: "#8B95A1",
  },
  preview: {
    fontSize: 15,
    color: "#191F28",
    lineHeight: 22,
    marginBottom: 8,
  },
  meta: {
    fontSize: 12,
    color: "#ADB5BD",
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
});
