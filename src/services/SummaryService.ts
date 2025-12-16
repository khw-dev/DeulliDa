import {
  ConversationSession,
  ConversationSummary,
  ExtractedInfo,
} from "../types";

const GPT_API_URL = "https://api.openai.com/v1/chat/completions";

class SummaryService {
  private apiKey: string = "";

  setApiKey(key: string): void {
    this.apiKey = key;
  }

  async generateSummary(
    conversation: ConversationSession
  ): Promise<ConversationSummary> {
    const localSummary = this.extractLocalSummary(conversation);

    if (!this.apiKey) {
      return localSummary;
    }

    try {
      const allText = conversation.subtitles.map((s) => s.text).join("\n");

      const response = await fetch(GPT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content:
                "당신은 청각장애인을 위한 대화 요약 어시스턴트이다. 대화 내용에서 중요한 정보를 추출하여 간결하게 요약하라.",
            },
            {
              role: "user",
              content: `다음 대화 내용을 정확히 요약하라. 특히 날짜, 금액, 약속, 할일, 이름, 장소, 약 복용 정보를 강조하라.\n\n${allText}`,
            },
          ],
          max_tokens: 500,
          temperature: 0.3,
        }),
      });

      if (!response.ok) {
        return localSummary;
      }

      const data = await response.json();
      const gptSummary = data.choices?.[0]?.message?.content || "";

      return {
        ...localSummary,
        overview: gptSummary,
      };
    } catch (error) {
      console.error("GPT summary failed:", error);
      return localSummary;
    }
  }

  private extractLocalSummary(
    conversation: ConversationSession
  ): ConversationSummary {
    const summary: ConversationSummary = {
      dates: [],
      amounts: [],
      warnings: [],
      tasks: [],
      names: [],
      places: [],
      medicines: [],
      overview: "",
    };

    conversation.subtitles.forEach((subtitle) => {
      subtitle.highlightedSegments.forEach((segment) => {
        const info: ExtractedInfo = {
          text: segment.text,
          context: subtitle.text,
          timestamp: subtitle.timestamp,
        };

        switch (segment.type) {
          case "date":
            if (!summary.dates.find((d) => d.text === segment.text)) {
              summary.dates.push(info);
            }
            break;
          case "money":
            if (!summary.amounts.find((a) => a.text === segment.text)) {
              summary.amounts.push(info);
            }
            break;
          case "name":
            if (!summary.names.find((n) => n.text === segment.text)) {
              summary.names.push(info);
            }
            break;
          case "place":
            if (!summary.places.find((p) => p.text === segment.text)) {
              summary.places.push(info);
            }
            break;
          case "medicine":
            if (!summary.medicines.find((m) => m.text === segment.text)) {
              summary.medicines.push(info);
            }
            break;
        }
      });

      if (subtitle.isImportant) {
        summary.warnings.push({
          text: subtitle.text,
          context: "",
          timestamp: subtitle.timestamp,
        });
      }
    });

    const textContent = conversation.subtitles.map((s) => s.text).join(" ");
    const sentences = textContent.split(/[.!?]/).filter((s) => s.trim());
    summary.overview =
      sentences.slice(0, 3).join(". ").trim() +
      (sentences.length > 3 ? "..." : "");

    return summary;
  }
}

export const summaryService = new SummaryService();
