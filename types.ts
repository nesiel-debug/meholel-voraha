export interface DictionaryItem {
  term: string;
  definition: string;
}

export interface MCQ {
  question: string;
  options: string[];
  correctAnswerIndex: number;
}

export interface ComparisonTable {
  headers: string[];
  rows: Array<string[]>;
}

export interface IndependentWorkData {
  openQuestions: Array<string | { question: string; answer: string }>;
  clozeTask: {
    text: string;
    wordBank: string[];
  };
  matchingTask: {
    sideA: string[];
    sideB: string[];
  };
  tableTask: {
    headers: string[];
    rows: string[][]; // Cells to be filled might contain "________"
  };
}

export interface StudySheetData {
  title: string;
  masechet: string;
  perek: string;
  daf?: string;
  originalDafLink?: string;
  sourceText: string;
  freeExplanation?: string;
  dictionary?: DictionaryItem[];
  vocabulary?: DictionaryItem[];
  concepts?: DictionaryItem[];
  imagePrompt?: string;
  imageUrl?: string;
  visualElement?: {
    type: "image" | "timeline" | "slogan" | "none";
    content: string;
  };
  mermaidCode: string;
  questions: {
    comparison: {
      table: ComparisonTable;
      question: MCQ;
    };
    review: MCQ[];
  };
  independentWork?: IndependentWorkData; // New section
}

export interface SavedSheet {
  id: string;
  date: string;
  sheets: StudySheetData[];
  mainTitle: string;
}

export interface StudentResult {
  studentName: string;
  score: number;
  answers: {
    review: number[];
    table: number | null;
  };
  timestamp: string;
}

export interface ClassroomSession {
  id: string;
  sheet: StudySheetData;
  roster: string[];
  results: Record<string, StudentResult>;
  isActive: boolean;
}

export enum AppStatus {
  IDLE = "IDLE",
  LOADING = "LOADING",
  GENERATED = "GENERATED",
  ERROR = "ERROR",
}
