import { EmotionType, EmotionAnalysis } from "../types";

const EMOTION_KEYWORDS: Record<EmotionType, string[]> = {
  happy: [
    "좋아",
    "좋네",
    "좋습니다",
    "감사",
    "고마워",
    "행복",
    "기뻐",
    "다행",
    "잘됐",
    "훌륭",
    "최고",
    "완벽",
    "사랑",
    "축하",
  ],
  sad: [
    "슬퍼",
    "아쉽",
    "안타깝",
    "죄송",
    "미안",
    "힘들",
    "우울",
    "속상",
    "눈물",
    "실망",
    "안됐",
    "불쌍",
  ],
  angry: [
    "화나",
    "짜증",
    "싫어",
    "미워",
    "열받",
    "분노",
    "빡치",
    "어이없",
    "황당",
    "답답",
    "짜증나",
  ],
  surprised: [
    "놀랐",
    "깜짝",
    "대박",
    "헐",
    "어머",
    "세상에",
    "믿기지",
    "충격",
    "놀라운",
    "갑자기",
  ],
  fearful: [
    "무서워",
    "두려워",
    "걱정",
    "불안",
    "겁나",
    "조심",
    "위험",
    "무섭",
    "긴장",
    "떨려",
  ],
  confused: [
    "모르겠",
    "이해가",
    "헷갈",
    "뭐지",
    "왜지",
    "어떻게",
    "복잡",
    "혼란",
    "당황",
  ],
  excited: [
    "신나",
    "기대",
    "설레",
    "흥분",
    "재밌",
    "즐거",
    "와우",
    "멋져",
    "굉장",
    "짱",
  ],
  neutral: [],
};

class EmotionAnalyzer {
  analyze(text: string): EmotionAnalysis {
    const scores: Record<EmotionType, number> = {
      happy: 0,
      sad: 0,
      angry: 0,
      surprised: 0,
      fearful: 0,
      confused: 0,
      excited: 0,
      neutral: 0,
    };

    const lowerText = text.toLowerCase();

    (Object.keys(EMOTION_KEYWORDS) as EmotionType[]).forEach((emotion) => {
      EMOTION_KEYWORDS[emotion].forEach((keyword) => {
        if (lowerText.includes(keyword)) {
          scores[emotion] += 1;
        }
      });
    });

    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);

    if (totalScore === 0) {
      return {
        emotion: "neutral",
        confidence: 1.0,
        emoji: "",
      };
    }

    let maxEmotion: EmotionType = "neutral";
    let maxScore = 0;

    (Object.entries(scores) as [EmotionType, number][]).forEach(
      ([emotion, score]) => {
        if (score > maxScore) {
          maxScore = score;
          maxEmotion = emotion;
        }
      }
    );

    const confidence = Math.min(maxScore / totalScore + 0.3, 1.0);

    return {
      emotion: maxEmotion,
      confidence,
      emoji: "",
    };
  }

  getEmotionLabel(emotion: EmotionType): string {
    const labels: Record<EmotionType, string> = {
      happy: "긍정",
      sad: "슬픔",
      angry: "불만",
      surprised: "놀람",
      fearful: "걱정",
      confused: "혼란",
      excited: "기대",
      neutral: "평온",
    };
    return labels[emotion];
  }
}

export const emotionAnalyzer = new EmotionAnalyzer();
