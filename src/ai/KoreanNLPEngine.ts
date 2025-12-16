import { NLPAnalysisResult, HighlightedSegment, HighlightType } from "../types";

const DATE_PATTERNS = [
  /\d{4}년\s*\d{1,2}월\s*\d{1,2}일/g,
  /\d{1,2}월\s*\d{1,2}일/g,
  /내일|모레|오늘|어제|그제|다음\s*주|이번\s*주|다음\s*달|이번\s*달/g,
  /(월|화|수|목|금|토|일)요일/g,
  /\d{1,2}시\s*(\d{1,2}분)?/g,
  /오전\s*\d{1,2}시|오후\s*\d{1,2}시/g,
];

const MONEY_PATTERNS = [
  /\d{1,3}(,\d{3})*\s*원/g,
  /\d+만\s*원/g,
  /\d+천\s*원/g,
  /\d+억/g,
  /총\s*\d{1,3}(,\d{3})*\s*원/g,
  /[일이삼사오육칠팔구십백천만억조]+\s*원/g,
  /[일이삼사오육칠팔구십백천만억]+\s*(만\s*)?원/g,
  /[0-9일이삼사오육칠팔구십백천만억\s]+원/g,
];

const NAME_PATTERNS = [
  /[가-힣]{2,4}\s*(님|씨|선생님|교수님|의사|약사|간호사)/g,
  /[가-힣]{2,4}\s*환자/g,
];

const PLACE_PATTERNS = [
  /[가-힣]+\s*(병원|의원|클리닉|약국|센터)/g,
  /[가-힣]+\s*(역|정류장|터미널)/g,
  /[가-힣]+\s*(구|동|시|군|읍|면)/g,
  /\d+층|\d+호/g,
];

const MEDICINE_PATTERNS = [
  /[가-힣a-zA-Z]+\s*(정|캡슐|시럽|주사|연고|크림)/g,
  /하루\s*\d+번|아침|점심|저녁\s*(식후|식전)/g,
  /\d+알|\d+정|\d+mg|\d+ml/g,
];

const IMPORTANT_KEYWORDS = [
  "중요",
  "꼭",
  "반드시",
  "주의",
  "경고",
  "긴급",
  "응급",
  "필수",
  "절대",
  "위험",
  "금지",
  "확인",
  "기억",
  "잊지",
];

const TASK_KEYWORDS = [
  "해주세요",
  "하세요",
  "해야",
  "필요합니다",
  "가져오세요",
  "드리세요",
  "제출",
  "신청",
  "예약",
  "전화",
  "연락",
  "방문",
];

class KoreanNLPEngine {
  analyze(text: string): NLPAnalysisResult {
    const segments: HighlightedSegment[] = [];
    const entities = {
      dates: [] as string[],
      amounts: [] as string[],
      names: [] as string[],
      places: [] as string[],
      medicines: [] as string[],
      tasks: [] as string[],
    };

    this.extractPatterns(text, DATE_PATTERNS, "date", segments, entities.dates);
    this.extractPatterns(
      text,
      MONEY_PATTERNS,
      "money",
      segments,
      entities.amounts
    );
    this.extractPatterns(text, NAME_PATTERNS, "name", segments, entities.names);
    this.extractPatterns(
      text,
      PLACE_PATTERNS,
      "place",
      segments,
      entities.places
    );
    this.extractPatterns(
      text,
      MEDICINE_PATTERNS,
      "medicine",
      segments,
      entities.medicines
    );

    TASK_KEYWORDS.forEach((keyword) => {
      const regex = new RegExp(`[^.]*${keyword}[^.]*`, "g");
      const matches = text.match(regex);
      if (matches) {
        entities.tasks.push(...matches.map((m) => m.trim()));
      }
    });

    const mergedSegments = this.mergeOverlappingSegments(segments);
    const finalSegments = this.fillGaps(text, mergedSegments);
    const isImportant = this.checkImportance(text);

    return {
      highlightedSegments: finalSegments,
      isImportant,
      extractedEntities: entities,
    };
  }

  private extractPatterns(
    text: string,
    patterns: RegExp[],
    type: HighlightType,
    segments: HighlightedSegment[],
    entityList: string[]
  ): void {
    patterns.forEach((pattern) => {
      const regex = new RegExp(pattern.source, pattern.flags);
      let match;
      while ((match = regex.exec(text)) !== null) {
        const matchText = match[0];
        if (!entityList.includes(matchText)) {
          entityList.push(matchText);
        }
        segments.push({
          text: matchText,
          type,
          startIndex: match.index,
          endIndex: match.index + matchText.length,
        });
      }
    });
  }

  private mergeOverlappingSegments(
    segments: HighlightedSegment[]
  ): HighlightedSegment[] {
    if (segments.length === 0) return [];

    const sorted = [...segments].sort((a, b) => a.startIndex - b.startIndex);
    const merged: HighlightedSegment[] = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i];
      const last = merged[merged.length - 1];

      if (current.startIndex <= last.endIndex) {
        if (current.endIndex > last.endIndex) {
          last.endIndex = current.endIndex;
          last.text =
            last.text + current.text.slice(last.endIndex - current.startIndex);
        }
      } else {
        merged.push(current);
      }
    }

    return merged;
  }

  private fillGaps(
    text: string,
    segments: HighlightedSegment[]
  ): HighlightedSegment[] {
    if (segments.length === 0) {
      return [
        {
          text,
          type: null,
          startIndex: 0,
          endIndex: text.length,
        },
      ];
    }

    const result: HighlightedSegment[] = [];
    let lastEnd = 0;

    segments.forEach((segment) => {
      if (segment.startIndex > lastEnd) {
        result.push({
          text: text.slice(lastEnd, segment.startIndex),
          type: null,
          startIndex: lastEnd,
          endIndex: segment.startIndex,
        });
      }
      result.push({
        ...segment,
        text: text.slice(segment.startIndex, segment.endIndex),
      });
      lastEnd = segment.endIndex;
    });

    if (lastEnd < text.length) {
      result.push({
        text: text.slice(lastEnd),
        type: null,
        startIndex: lastEnd,
        endIndex: text.length,
      });
    }

    return result;
  }

  private checkImportance(text: string): boolean {
    const lowerText = text.toLowerCase();
    return IMPORTANT_KEYWORDS.some((keyword) => lowerText.includes(keyword));
  }
}

export const koreanNLPEngine = new KoreanNLPEngine();
