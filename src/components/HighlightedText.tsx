import React from "react";
import { Text, StyleSheet } from "react-native";
import { HighlightedSegment, HighlightType } from "../types";

interface Props {
  segments: HighlightedSegment[];
  fontSize?: number;
}

const HIGHLIGHT_COLORS: Record<HighlightType, string> = {
  date: "#E8F5E9",
  money: "#FFF3E0",
  number: "#E3F2FD",
  name: "#F3E5F5",
  place: "#E0F7FA",
  medicine: "#FFEBEE",
  important: "#FFF9C4",
  task: "#E8EAF6",
};

const TEXT_COLORS: Record<HighlightType, string> = {
  date: "#2E7D32",
  money: "#E65100",
  number: "#1565C0",
  name: "#7B1FA2",
  place: "#00838F",
  medicine: "#C62828",
  important: "#F57F17",
  task: "#3949AB",
};

export const HighlightedText: React.FC<Props> = ({
  segments,
  fontSize = 16,
}) => {
  return (
    <Text style={[styles.container, { fontSize }]}>
      {segments.map((segment, index) => (
        <Text
          key={index}
          style={[
            styles.text,
            { fontSize },
            segment.type && {
              backgroundColor: HIGHLIGHT_COLORS[segment.type],
              color: TEXT_COLORS[segment.type],
              borderRadius: 4,
              paddingHorizontal: 2,
            },
          ]}
        >
          {segment.text}
        </Text>
      ))}
    </Text>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  text: {
    color: "#191F28",
    lineHeight: 24,
  },
});
