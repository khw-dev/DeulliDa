import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { EmotionType } from "../types";

interface Props {
  emotion: EmotionType;
  confidence: number;
  size?: "small" | "medium" | "large";
}

const EMOTION_COLORS: Record<EmotionType, string> = {
  happy: "#4CAF50",
  sad: "#5C6BC0",
  angry: "#EF5350",
  surprised: "#FF9800",
  fearful: "#78909C",
  confused: "#9E9E9E",
  excited: "#E91E63",
  neutral: "#90A4AE",
};

const EMOTION_LABELS: Record<EmotionType, string> = {
  happy: "긍정",
  sad: "슬픔",
  angry: "불만",
  surprised: "놀람",
  fearful: "걱정",
  confused: "혼란",
  excited: "기대",
  neutral: "평온",
};

export const EmotionIndicator: React.FC<Props> = ({
  emotion,
  confidence,
  size = "medium",
}) => {
  const sizeStyles = {
    small: { paddingHorizontal: 6, paddingVertical: 2, fontSize: 10 },
    medium: { paddingHorizontal: 8, paddingVertical: 4, fontSize: 12 },
    large: { paddingHorizontal: 12, paddingVertical: 6, fontSize: 14 },
  };

  if (emotion === "neutral") return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: EMOTION_COLORS[emotion] + "20",
          borderColor: EMOTION_COLORS[emotion],
          paddingHorizontal: sizeStyles[size].paddingHorizontal,
          paddingVertical: sizeStyles[size].paddingVertical,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: EMOTION_COLORS[emotion],
            fontSize: sizeStyles[size].fontSize,
          },
        ]}
      >
        {EMOTION_LABELS[emotion]}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  label: {
    fontWeight: "600",
  },
});
