import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

type QuestionType = "multiple_choice" | "true_false" | "essay";
type RequestedQuestionType = QuestionType | "mixed";

interface GenerateQuizBody {
  subject?: unknown;
  topic?: unknown;
  gradeLevel?: unknown;
  questionCount?: unknown;
  difficulty?: unknown;
  questionType?: unknown;
}

interface RawGeneratedQuestion {
  type?: string;
  question?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
}

interface GradeEssayBody {
  question?: unknown;
  modelAnswer?: unknown;
  userAnswer?: unknown;
  subject?: unknown;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "ไม่พบ GEMINI_API_KEY ในระบบ กรุณาตั้งค่า Secrets (GEMINI_API_KEY) ใน AI Studio ก่อนใช้งาน"
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseApiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; code?: number };
  const rawMsg = errObj?.message || "เกิดข้อผิดพลาดในการเชื่อมต่อ Gemini AI";
  const status = typeof errObj?.status === "number" ? errObj.status : typeof errObj?.code === "number" ? errObj.code : 500;

  if (
    status === 403 ||
    rawMsg.includes("PERMISSION_DENIED") ||
    rawMsg.includes("API_KEY_INVALID") ||
    rawMsg.includes("API key not valid")
  ) {
    return {
      status: 403,
      message:
        "คีย์ API ไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึง กรุณาตรวจสอบ GEMINI_API_KEY ในหน้า Settings > Secrets ของ AI Studio",
    };
  }

  if (status === 429 || rawMsg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "ใช้งานเกินโควตาที่กำหนดชั่วคราว (Rate Limit) กรุณารอสักครู่แล้วลองสร้างข้อสอบใหม่อีกครั้ง",
    };
  }

  if (status === 404 || rawMsg.includes("NOT_FOUND")) {
    return {
      status: 502,
      message: "ไม่พบโมเดล AI ที่ร้องขอ กรุณาตรวจสอบการตั้งค่าโมเดลบนเซิร์ฟเวอร์",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMsg,
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const errObj = error as { status?: number; message?: string };
      const status = errObj?.status;
      const isRetryable =
        status === 429 ||
        status === 503 ||
        status === 500 ||
        (errObj?.message &&
          (errObj.message.includes("UNAVAILABLE") ||
            errObj.message.includes("ETIMEDOUT") ||
            errObj.message.includes("fetch failed")));

      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 800 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function normalizeQuestionType(
  rawType: string | undefined,
  requestedType: RequestedQuestionType
): QuestionType {
  if (requestedType !== "mixed") {
    return requestedType;
  }
  if (rawType === "true_false" || rawType === "essay" || rawType === "multiple_choice") {
    return rawType;
  }
  return "multiple_choice";
}

function sanitizeQuestions(
  rawList: RawGeneratedQuestion[],
  requestedType: RequestedQuestionType
) {
  return rawList
    .filter((item) => item && typeof item.question === "string" && item.question.trim().length > 0)
    .map((item, idx) => {
      const qType = normalizeQuestionType(item.type, requestedType);
      const questionText = (item.question || "").trim();
      const explanation =
        (item.explanation || "").trim() ||
        "พิจารณาจากหลักการและเนื้อหาสำคัญของหัวข้อที่ระบุ";

      if (qType === "multiple_choice") {
        let options = Array.isArray(item.options)
          ? item.options.map((opt) => String(opt).trim()).filter(Boolean)
          : [];

        if (options.length > 4) {
          options = options.slice(0, 4);
        }
        while (options.length < 4) {
          options.push(`ตัวเลือกที่ ${options.length + 1}`);
        }

        let correct = (item.correctAnswer || "").trim();
        if (!options.includes(correct)) {
          const matchByPrefix = options.find((opt) =>
            opt.toLowerCase().includes(correct.toLowerCase()) ||
            correct.toLowerCase().includes(opt.toLowerCase())
          );
          correct = matchByPrefix || options[0];
        }

        return {
          id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
          type: "multiple_choice" as const,
          question: questionText,
          options,
          correctAnswer: correct,
          explanation,
        };
      }

      if (qType === "true_false") {
        const rawAns = (item.correctAnswer || "").trim().toLowerCase();
        const isTrue =
          rawAns === "ถูก" ||
          rawAns === "true" ||
          rawAns === "ใช่" ||
          rawAns.includes("ถูก");
        return {
          id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
          type: "true_false" as const,
          question: questionText,
          options: ["ถูก", "ผิด"],
          correctAnswer: isTrue ? "ถูก" : "ผิด",
          explanation,
        };
      }

      return {
        id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
        type: "essay" as const,
        question: questionText,
        options: [],
        correctAnswer:
          (item.correctAnswer || "").trim() ||
          "อธิบายแนวคิดหลัก เหตุผลประกอบ และตัวอย่างที่สอดคล้องกับบทเรียนอย่างครบถ้วน",
        explanation,
      };
    });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post("/api/generate-quiz", async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as GenerateQuizBody;
      const subject = typeof body.subject === "string" ? body.subject.trim() : "";
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      const gradeLevel = typeof body.gradeLevel === "string" ? body.gradeLevel.trim() : "";
      const difficulty = typeof body.difficulty === "string" ? body.difficulty.trim() : "";
      const questionType = (
        typeof body.questionType === "string" ? body.questionType.trim() : ""
      ) as RequestedQuestionType;
      const questionCount = Number(body.questionCount);

      if (!subject || !topic || !gradeLevel || !difficulty) {
        res.status(400).json({
          error: "กรุณากรอกข้อมูลชื่อวิชา หัวข้อ ระดับชั้น และระดับความยากให้ครบถ้วน",
        });
        return;
      }

      if (![5, 10, 15, 20].includes(questionCount)) {
        res.status(400).json({
          error: "จำนวนข้อสอบต้องเป็น 5, 10, 15 หรือ 20 ข้อเท่านั้น",
        });
        return;
      }

      if (!["multiple_choice", "true_false", "essay", "mixed"].includes(questionType)) {
        res.status(400).json({
          error: "ประเภทข้อสอบไม่ถูกต้อง",
        });
        return;
      }

      const ai = getGeminiClient();

      const typeInstructionMap: Record<RequestedQuestionType, string> = {
        multiple_choice:
          "ทุกข้อต้องเป็นข้อสอบปรนัย 4 ตัวเลือก (type: 'multiple_choice') โดย options ต้องมี 4 ข้อความที่ชัดเจน ไม่ซ้ำกัน และไม่ใส่คำว่า ก. ข. ค. ง. นำหน้าตัวเลือก, correctAnswer ต้องตรงกับหนึ่งใน 4 ตัวเลือกนั้นทุกตัวอักษร",
        true_false:
          "ทุกข้อต้องเป็นข้อสอบถูก/ผิด (type: 'true_false') โดย options ต้องเป็น ['ถูก', 'ผิด'] และ correctAnswer ต้องเป็น 'ถูก' หรือ 'ผิด' เท่านั้น",
        essay:
          "ทุกข้อต้องเป็นข้อสอบอัตนัย/เขียนตอบ (type: 'essay') โดย options เป็น [] และ correctAnswer คือแนวคำตอบมาตรฐานที่สมบูรณ์และกระชับ",
        mixed:
          "ผสมผสานข้อสอบทั้ง 3 ประเภทอย่างสมดุล ได้แก่ ปรนัย 4 ตัวเลือก (multiple_choice ประมาณ 60%), ถูก/ผิด (true_false ประมาณ 20%), และอัตนัย (essay ประมาณ 20%) ตามกฎของแต่ละประเภทอย่างเคร่งครัด",
      };

      const systemInstruction = `คุณเป็นผู้เชี่ยวชาญด้านการวัดผลและประเมินผลทางการศึกษา และอาจารย์ผู้เชี่ยวชาญในการออกข้อสอบภาษาไทย
หน้าที่ของคุณคือวิเคราะห์เนื้อหาและสร้างข้อสอบที่มีคุณภาพสูง ถูกต้องตามหลักวิชาการ ภาษาไทยสละสลวย เหมาะสมกับระดับชั้นของผู้เรียน และสอดคล้องกับระดับความยากที่กำหนดอย่างแท้จริง
กฎเหล็กในการส่งคืนข้อมูล:
1. สร้างข้อสอบจำนวนตรงเป๊ะ ${questionCount} ข้อ ห้ามขาดหรือเกิน
2. ${typeInstructionMap[questionType]}
3. ทุกข้อต้องมี explanation อธิบายเหตุผลเฉลยอย่างชัดเจน เข้าใจง่าย เป็นภาษาไทย
4. ห้ามคัดลอกโจทย์ซ้ำกัน ให้ครอบคลุมหลายแง่มุมของหัวข้อ (ความจำ ความเข้าใจ การประยุกต์ใช้ และการวิเคราะห์ตามระดับความยาก)`;

      const prompt = `กรุณาวิเคราะห์เนื้อหาและสร้างข้อสอบภาษาไทยตามรายละเอียดต่อไปนี้:
- ชื่อวิชา: ${subject}
- หัวข้อ / เนื้อหา: ${topic}
- ระดับชั้น: ${gradeLevel}
- ระดับความยาก: ${difficulty}
- จำนวนข้อ: ${questionCount} ข้อ
- ประเภทข้อสอบ: ${questionType}`;

      const response = await withRetry(async () => {
        return await ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  description: `รายการข้อสอบทั้งหมด ${questionCount} ข้อ`,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description: "ประเภทข้อสอบ: multiple_choice, true_false, หรือ essay",
                      },
                      question: {
                        type: Type.STRING,
                        description: "ข้อความคำถามภาษาไทยที่ชัดเจน",
                      },
                      options: {
                        type: Type.ARRAY,
                        description:
                          "ตัวเลือก 4 ข้อสำหรับ multiple_choice, ['ถูก', 'ผิด'] สำหรับ true_false, หรือ [] สำหรับ essay",
                        items: { type: Type.STRING },
                      },
                      correctAnswer: {
                        type: Type.STRING,
                        description:
                          "คำตอบที่ถูกต้อง (ต้องตรงกับหนึ่งใน options สำหรับปรนัย หรือ 'ถูก'/'ผิด' สำหรับถูก/ผิด หรือแนวคำตอบสำหรับอัตนัย)",
                      },
                      explanation: {
                        type: Type.STRING,
                        description: "คำอธิบายเหตุผลเฉลยอย่างละเอียดเป็นภาษาไทย",
                      },
                    },
                    required: ["type", "question", "options", "correctAnswer", "explanation"],
                  },
                },
              },
              required: ["questions"],
            },
          },
        });
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "Gemini AI ไม่ได้ส่งข้อมูลข้อสอบกลับมา กรุณาลองใหม่อีกครั้ง",
        });
        return;
      }

      let parsed: { questions?: RawGeneratedQuestion[] };
      try {
        parsed = JSON.parse(rawText) as { questions?: RawGeneratedQuestion[] };
      } catch {
        res.status(502).json({
          error: "รูปแบบข้อมูลที่ได้รับจาก AI ไม่ถูกต้อง กรุณาลองสร้างข้อสอบใหม่อีกครั้ง",
        });
        return;
      }

      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
      const sanitized = sanitizeQuestions(rawQuestions, questionType);

      if (sanitized.length === 0) {
        res.status(502).json({
          error: "ไม่สามารถสร้างข้อสอบจากหัวข้อนี้ได้ กรุณาระบุหัวข้อให้ชัดเจนขึ้นแล้วลองใหม่",
        });
        return;
      }

      res.json({
        questions: sanitized.slice(0, questionCount),
      });
    } catch (error) {
      const { status, message } = parseApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/grade-essay", async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as GradeEssayBody;
      const question = typeof body.question === "string" ? body.question.trim() : "";
      const modelAnswer = typeof body.modelAnswer === "string" ? body.modelAnswer.trim() : "";
      const userAnswer = typeof body.userAnswer === "string" ? body.userAnswer.trim() : "";
      const subject = typeof body.subject === "string" ? body.subject.trim() : "";

      if (!question || !modelAnswer) {
        res.status(400).json({ error: "ข้อมูลคำถามและแนวคำตอบไม่ครบถ้วน" });
        return;
      }

      if (!userAnswer) {
        res.json({
          score: 0,
          isCorrect: false,
          feedback: "ยังไม่ได้ระบุคำตอบสำหรับข้อนี้",
        });
        return;
      }

      const ai = getGeminiClient();

      const response = await withRetry(async () => {
        return await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `วิชา: ${subject || "ทั่วไป"}
คำถาม: ${question}
แนวคำตอบที่ถูกต้อง: ${modelAnswer}
คำตอบของผู้เรียน: ${userAnswer}

กรุณาตรวจให้คะแนนคำตอบอัตนัยนี้ โดยให้คะแนนเป็น 0 (ไม่ตรงประเด็น/ผิด), 0.5 (ถูกบางส่วน/พอใช้), หรือ 1 (ถูกต้องครบถ้วนตามสาระสำคัญ) พร้อมคำแนะนำสั้นๆ เป็นภาษาไทย`,
          config: {
            systemInstruction:
              "คุณเป็นอาจารย์ผู้ตรวจข้อสอบอัตนัยอย่างยุติธรรม ให้คะแนน 0, 0.5, หรือ 1 และอธิบายจุดเด่นหรือจุดที่ควรเพิ่มเติมอย่างสร้างสรรค์เป็นภาษาไทย",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: {
                  type: Type.NUMBER,
                  description: "คะแนนที่ได้: 0, 0.5, หรือ 1",
                },
                feedback: {
                  type: Type.STRING,
                  description: "ข้อเสนอแนะและเหตุผลการให้คะแนนเป็นภาษาไทย",
                },
              },
              required: ["score", "feedback"],
            },
          },
        });
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText) as { score?: number; feedback?: string };
      const numericScore =
        parsed.score === 1 ? 1 : parsed.score === 0.5 ? 0.5 : 0;

      res.json({
        score: numericScore,
        isCorrect: numericScore >= 0.5,
        feedback:
          (parsed.feedback || "").trim() ||
          "ระบบได้ประเมินคำตอบเทียบกับแนวคำตอบมาตรฐานเรียบร้อยแล้ว",
      });
    } catch (error) {
      const { status, message } = parseApiError(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
