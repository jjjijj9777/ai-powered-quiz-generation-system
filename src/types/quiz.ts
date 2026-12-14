export type PageId =
  | "dashboard"
  | "generator"
  | "result"
  | "take-quiz"
  | "history"
  | "how-to-use";

export type QuestionType = "multiple_choice" | "true_false" | "essay";
export type RequestedQuestionType = QuestionType | "mixed";
export type DifficultyLevel = "ง่าย" | "ปานกลาง" | "ยาก";
export type QuestionCount = 5 | 10 | 15 | 20;

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface Quiz {
  id: string;
  subject: string;
  topic: string;
  gradeLevel: string;
  difficulty: DifficultyLevel;
  questionType: RequestedQuestionType;
  questions: QuizQuestion[];
  createdAt: string;
  updatedAt: string;
}

export interface GenerateQuizPayload {
  subject: string;
  topic: string;
  gradeLevel: string;
  questionCount: QuestionCount;
  difficulty: DifficultyLevel;
  questionType: RequestedQuestionType;
}

export interface QuizAnswerRecord {
  questionId: string;
  questionText: string;
  type: QuestionType;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  score: number; // 0, 0.5, or 1
  isCorrect: boolean;
  aiFeedback?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizSubject: string;
  quizTopic: string;
  gradeLevel: string;
  totalQuestions: number;
  score: number;
  percentage: number;
  durationSeconds: number;
  completedAt: string;
  records: QuizAnswerRecord[];
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  description?: string;
}

export const QUESTION_TYPE_LABELS: Record<RequestedQuestionType, string> = {
  multiple_choice: "ปรนัย 4 ตัวเลือก",
  true_false: "ถูก / ผิด",
  essay: "อัตนัย",
  mixed: "ผสมหลายประเภท",
};

export const SINGLE_QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: "ปรนัย 4 ตัวเลือก",
  true_false: "ถูก / ผิด",
  essay: "อัตนัย",
};
