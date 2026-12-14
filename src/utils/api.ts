import type { GenerateQuizPayload, QuizQuestion } from "../types/quiz";

export async function generateQuizViaApi(
  payload: GenerateQuizPayload
): Promise<QuizQuestion[]> {
  const response = await fetch("/api/generate-quiz", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    questions?: QuizQuestion[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || "ไม่สามารถสร้างข้อสอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง"
    );
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error("ไม่ได้รับรายการข้อสอบจากระบบ AI กรุณาลองใหม่อีกครั้ง");
  }

  return data.questions;
}

export async function gradeEssayViaApi(params: {
  subject: string;
  question: string;
  modelAnswer: string;
  userAnswer: string;
}): Promise<{ score: number; isCorrect: boolean; feedback: string }> {
  const response = await fetch("/api/grade-essay", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as {
    score?: number;
    isCorrect?: boolean;
    feedback?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || "ไม่สามารถตรวจคำตอบอัตนัยอัตโนมัติได้");
  }

  return {
    score: typeof data.score === "number" ? data.score : 0,
    isCorrect: Boolean(data.isCorrect),
    feedback:
      data.feedback || "ระบบประเมินคำตอบเทียบกับแนวคำตอบมาตรฐานเรียบร้อยแล้ว",
  };
}
