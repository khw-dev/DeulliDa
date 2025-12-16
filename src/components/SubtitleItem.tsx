import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { SubtitleItem as SubtitleItemType } from "../types";
import { HighlightedText } from "./HighlightedText";
import { EmotionIndicator } from "./EmotionIndicator";
import { format } from "date-fns";

interface Props {
  item: SubtitleItemType;
  showEmotion?: boolean;
  fontSize?: number;
  onPress?: () => void;
}

export const SubtitleItem: React.FC<Props> = ({
  item,
  showEmotion = true,
  fontSize = 16,
  onPress,
}) => {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        item.isImportant && styles.important,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.time}>{format(item.timestamp, "HH:mm:ss")}</Text>
        {showEmotion && item.emotion && (
          <EmotionIndicator
            emotion={item.emotion.emotion}
            confidence={item.emotion.confidence}
            size="small"
          />
        )}
      </View>
      <View style={styles.content}>
        <HighlightedText
          segments={item.highlightedSegments}
          fontSize={fontSize}
        />
      </View>
      {item.isImportant && (
        <View style={styles.importantBadge}>
          <Text style={styles.importantText}>중요</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginVertical: 6,
    marginHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pressed: {
    backgroundColor: "#F8F9FA",
  },
  important: {
    borderLeftWidth: 3,
    borderLeftColor: "#3182F6",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  time: {
    fontSize: 12,
    color: "#8B95A1",
    fontWeight: "500",
  },
  content: {
    flex: 1,
  },
  importantBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "#3182F6",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  importantText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});
