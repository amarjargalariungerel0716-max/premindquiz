export type RoleMode = 'student' | 'teacher';

export type GradeNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type GradeLevel =
  | 'Дурын сэдэв'
  | '1-р анги'
  | '2-р анги'
  | '3-р анги'
  | '4-р анги'
  | '5-р анги'
  | '6-р анги'
  | '7-р анги'
  | '8-р анги'
  | '9-р анги'
  | '10-р анги'
  | '11-р анги'
  | '12-р анги'
  | 'ЭЕШ ба Олимпиад';

export type AccentColor = 'teal' | 'indigo' | 'coral' | 'amber';

export type GenerationFocus = 'full' | 'presentation';

export interface PresentationSlide {
  slideNumber: number;
  title: string;
  keyTakeaway: string;
  bullets: string[];
  memoryTip: string;
  teacherNote: string;
  formulaOrTag?: string;
}

export interface FlashcardItem {
  id: string;
  term: string;
  hint: string;
  definition: string;
  example: string;
}

export type QuizQuestion =
  | {
      id: string;
      type: 'mc';
      prompt: string;
      answer: string;
      distractors: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'tf';
      prompt: string;
      answerBoolean: boolean;
      explanation: string;
    }
  | {
      id: string;
      type: 'num';
      prompt: string;
      answerNumber: number;
      unit?: string;
      tolerance?: number;
      explanation: string;
    }
  | {
      id: string;
      type: 'ord';
      prompt: string;
      orderedItems: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'mt';
      prompt: string;
      pairs: Array<{ left: string; right: string }>;
      explanation: string;
    };

export interface NoteSection {
  title: string;
  summary: string;
  keyPoints: string[];
}

export interface StudyPack {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  symbol: string;
  codeNumber: string;
  accent: AccentColor;
  description: string;
  slides: PresentationSlide[];
  flashcards: FlashcardItem[];
  questions: QuizQuestion[];
  notes: NoteSection[];
  hasChemistryLab?: boolean;
  isBuiltIn?: boolean;
  showcaseLabel?: string;
  sourceBookTitle?: string;
  requiresPayment?: boolean;
  orderPriceMnt?: 5500 | 9500 | 15000;
  orderPlanId?: 'order_5500' | 'order_9500' | 'order_15000';
  orderSizeLabel?: string;
  createdAt: string;
}

export interface EbookChapter {
  title: string;
  summary: string;
  pageRange?: string;
}

export interface MinistryTextbook {
  id: string;
  econtentId: string;
  grade: GradeNumber;
  subject: string;
  title: string;
  publisher: string;
  coverUrl: string;
  symbol: string;
  accent: AccentColor;
  totalPages: number;
  defaultChapters: EbookChapter[];
}

export interface SavedEbook {
  id: string;
  catalogId?: string;
  econtentId?: string;
  coverUrl?: string;
  title: string;
  grade: GradeNumber;
  subject: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  totalPages: number;
  pages: string[];
  econtentPageUrls?: string[];
  textContent?: string;
  chapters: EbookChapter[];
  addedAt: string;
}

export interface UserProgress {
  xp: number;
  streak: number;
  lastActiveDate: string;
  masteredCards: Record<string, boolean>;
  packStars: Record<string, number>;
}
