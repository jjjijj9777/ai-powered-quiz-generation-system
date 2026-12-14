import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  QUESTION_TYPE_LABELS,
  type DifficultyLevel,
  type GenerateQuizPayload,
  type QuestionCount,
  type QuestionType,
  type Quiz,
  type RequestedQuestionType,
} from "../types/quiz";
import { generateQuizViaApi } from "../utils/api";

interface GeneratorPageProps {
  onQuizCreated: (quiz: Quiz) => void;
  onNotify: (
    type: "success" | "error" | "warning" | "info",
    title: string,
    description?: string
  ) => void;
}

const GRADE_LEVEL_OPTIONS = [
  "ประถมศึกษาตอนปลาย (ป.4-ป.6)",
  "มัธยมศึกษาตอนต้น (ม.1-ม.3)",
  "มัธยมศึกษาตอนปลาย (ม.4-ม.6)",
  "ปวช.1",
  "ปวช.2",
  "ปวช.3 (ประกาศนียบัตรวิชาชีพ)",
  "ปวส. (ประกาศนียบัตรวิชาชีพชั้นสูง)",
  "อุดมศึกษา / ปริญญาตรี",
];

const QUESTION_COUNTS: QuestionCount[] = [5, 10, 15, 20];
const DIFFICULTIES: DifficultyLevel[] = ["ง่าย", "ปานกลาง", "ยาก"];
const QUESTION_TYPES: {
  id: RequestedQuestionType;
  label: string;
  desc: string;
}[] = [
  {
    id: "multiple_choice",
    label: "ปรนัย 4 ตัวเลือก",
    desc: "ตัวเลือก ก-ง พร้อมเฉลยและคำอธิบาย",
  },
  {
    id: "true_false",
    label: "ถูก / ผิด",
    desc: "วิเคราะห์ข้อความว่าถูกหรือผิด",
  },
  {
    id: "essay",
    label: "อัตนัย (เขียนตอบ)",
    desc: "คำถามวิเคราะห์พร้อมแนวคำตอบ",
  },
  {
    id: "mixed",
    label: "ผสมหลายประเภท",
    desc: "รวมปรนัย ถูก/ผิด และอัตนัยในชุดเดียว",
  },
];

const QUICK_PRESETS: {
  label: string;
  subject: string;
  topic: string;
  gradeLevel: string;
}[] = [
  {
    label: "ธุรกิจดิจิทัล (ปวช.3)",
    subject: "เทคโนโลยีธุรกิจดิจิทัล",
    topic: "พาณิชย์อิเล็กทรอนิกส์ (E-Commerce) การตลาดดิจิทัล และความปลอดภัยไซเบอร์เบื้องต้น",
    gradeLevel: "ปวช.3 (ประกาศนียบัตรวิชาชีพ)",
  },
  {
    label: "วิทยาการคำนวณ (ม.ปลาย)",
    subject: "วิทยาการคำนวณ",
    topic: "แนวคิดเชิงคำนวณ (Computational Thinking) และขั้นตอนวิธีแก้ปัญหา",
    gradeLevel: "มัธยมศึกษาตอนปลาย (ม.4-ม.6)",
  },
  {
    label: "ฐานข้อมูล (ปวช.3)",
    subject: "ระบบฐานข้อมูล",
    topic: "การออกแบบ ER-Diagram, Normalization และคำสั่ง SQL พื้นฐาน (SELECT, INSERT, UPDATE)",
    gradeLevel: "ปวช.3 (ประกาศนียบัตรวิชาชีพ)",
  },
  {
    label: "ภาษาอังกฤษธุรกิจ",
    subject: "ภาษาอังกฤษเพื่อการสื่อสารทางธุรกิจ",
    topic: "การเขียนอีเมลทางธุรกิจ (Business Email) และคำศัพท์สำนักงานสมัยใหม่",
    gradeLevel: "ปวช.3 (ประกาศนียบัตรวิชาชีพ)",
  },
];

const LOADING_STEPS = [
  "กำลังวิเคราะห์หัวข้อ ระดับชั้น และขอบเขตเนื้อหา...",
  "Gemini AI กำลังออกแบบคำถาม ตัวเลือก และแนวคำตอบ...",
  "กำลังตรวจสอบความถูกต้องของเฉลยและเรียบเรียงคำอธิบาย...",
];

export default function GeneratorPage({
  onQuizCreated,
  onNotify,
}: GeneratorPageProps) {
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [gradeLevel, setGradeLevel] = useState("ปวช.3 (ประกาศนียบัตรวิชาชีพ)");
  const [questionCount, setQuestionCount] = useState<QuestionCount>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("ปานกลาง");
  const [questionType, setQuestionType] =
    useState<RequestedQuestionType>("multiple_choice");

  const [errors, setErrors] = useState<{
    subject?: string;
    topic?: string;
    gradeLevel?: string;
  }>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);

  const applyPreset = (preset: (typeof QUICK_PRESETS)[number]) => {
    setSubject(preset.subject);
    setTopic(preset.topic);
    setGradeLevel(preset.gradeLevel);
    setErrors({});
    setApiError(null);
  };

  const validate = (): boolean => {
    const nextErrors: {
      subject?: string;
      topic?: string;
      gradeLevel?: string;
    } = {};

    if (!subject.trim()) {
      nextErrors.subject = "กรุณากรอกชื่อวิชา";
    }
    if (!topic.trim()) {
      nextErrors.topic = "กรุณากรอกหัวข้อหรือรายละเอียดเนื้อหาที่ต้องการออกข้อสอบ";
    } else if (topic.trim().length < 4) {
      nextErrors.topic = "กรุณาระบุหัวข้อให้ละเอียดอย่างน้อย 4 ตัวอักษร";
    }
    if (!gradeLevel.trim()) {
      nextErrors.gradeLevel = "กรุณาเลือกระดับชั้น";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      onNotify(
        "warning",
        "กรอกข้อมูลไม่ครบถ้วน",
        "กรุณาตรวจสอบและกรอกข้อมูลในช่องที่จำเป็นให้ครบก่อนสร้างข้อสอบ"
      );
      return false;
    }

    return true;
  };

  const handleGenerate = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setApiError(null);

    if (!validate()) return;

    const payload: GenerateQuizPayload = {
      subject: subject.trim(),
      topic: topic.trim(),
      gradeLevel: gradeLevel.trim(),
      questionCount,
      difficulty,
      questionType,
    };

    setIsGenerating(true);
    setLoadingStepIdx(0);

    const interval = window.setInterval(() => {
      setLoadingStepIdx((prev) =>
        prev < LOADING_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 1800);

    try {
      const questions = await generateQuizViaApi(payload);
      const now = new Date().toISOString();
      const newQuiz: Quiz = {
        id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        subject: payload.subject,
        topic: payload.topic,
        gradeLevel: payload.gradeLevel,
        difficulty: payload.difficulty,
        questionType: payload.questionType,
        questions,
        createdAt: now,
        updatedAt: now,
      };

      onNotify(
        "success",
        "สร้างข้อสอบด้วย AI สำเร็จ",
        `สร้างข้อสอบวิชา ${newQuiz.subject} จำนวน ${newQuiz.questions.length} ข้อเรียบร้อยแล้ว`
      );
      onQuizCreated(newQuiz);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดระหว่างการสร้างข้อสอบด้วย Gemini AI";
      setApiError(message);
      onNotify("error", "ไม่สามารถสร้างข้อสอบได้", message);
    } finally {
      window.clearInterval(interval);
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header & Quick Presets */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              กำหนดโครงสร้างข้อสอบที่ต้องการ
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              กรอกข้อมูลรายวิชาและหัวข้อ ระบบจะส่งคำสั่งไปยัง Gemini AI เพื่อสร้างข้อสอบจริงพร้อมเฉลย
            </p>
          </div>
          <div className="text-xs font-medium text-indigo-600 shrink-0">
            ขับเคลื่อนโดย Gemini AI
          </div>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="text-xs font-medium text-slate-500 mb-2.5">
            ตัวอย่างหัวข้อยอดนิยม (คลิกเพื่อกรอกอัตโนมัติ):
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={isGenerating}
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Form or Loading State */}
      {isGenerating ? (
        <section
          className="rounded-2xl border border-indigo-200 bg-white p-8 text-center shadow-sm sm:p-12"
          aria-live="polite"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-md">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>

          <h3 className="mt-6 text-xl font-bold text-slate-900">
            Gemini AI กำลังสร้างข้อสอบให้คุณ...
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            วิชา {subject} · จำนวน {questionCount} ข้อ · ระดับ{difficulty} (
            {QUESTION_TYPE_LABELS[questionType]})
          </p>

          <div className="mx-auto mt-8 max-w-md space-y-3 text-left">
            {LOADING_STEPS.map((step, idx) => {
              const done = idx < loadingStepIdx;
              const active = idx === loadingStepIdx;
              return (
                <div
                  key={step}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs transition-colors ${
                    active
                      ? "border-indigo-300 bg-indigo-50/70 text-indigo-900 font-medium"
                      : done
                      ? "border-emerald-200 bg-emerald-50/50 text-emerald-800"
                      : "border-slate-100 bg-slate-50 text-slate-400"
                  }`}
                >
                  <div className="shrink-0">
                    {done ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-slate-300" />
                    )}
                  </div>
                  <span>{step}</span>
                </div>
              );
            })}
          </div>

          {/* Skeleton preview */}
          <div className="mx-auto mt-8 max-w-lg space-y-2.5">
            <div className="h-3 w-full rounded-full ai-shimmer" />
            <div className="h-3 w-5/6 rounded-full ai-shimmer" />
            <div className="h-3 w-4/6 rounded-full ai-shimmer" />
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleGenerate}
          noValidate
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
        >
          {apiError && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <div className="text-sm font-semibold">
                    เกิดข้อผิดพลาดจากระบบ Gemini AI
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-rose-700">
                    {apiError}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleGenerate()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>ลองใหม่อีกครั้ง</span>
              </button>
            </div>
          )}

          {/* Subject & Grade */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="quiz-subject"
                className="block text-sm font-medium text-slate-800"
              >
                ชื่อวิชา <span className="text-rose-600">*</span>
              </label>
              <input
                id="quiz-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
                }}
                placeholder="เช่น เทคโนโลยีธุรกิจดิจิทัล, วิทยาการคำนวณ, ภาษาไทย"
                className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.subject
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                }`}
              />
              {errors.subject && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.subject}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="quiz-grade"
                className="block text-sm font-medium text-slate-800"
              >
                ระดับชั้น <span className="text-rose-600">*</span>
              </label>
              <select
                id="quiz-grade"
                value={gradeLevel}
                onChange={(e) => {
                  setGradeLevel(e.target.value);
                  if (errors.gradeLevel)
                    setErrors((p) => ({ ...p, gradeLevel: undefined }));
                }}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.gradeLevel
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                }`}
              >
                {GRADE_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.gradeLevel && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.gradeLevel}
                </p>
              )}
            </div>
          </div>

          {/* Topic */}
          <div>
            <label
              htmlFor="quiz-topic"
              className="block text-sm font-medium text-slate-800"
            >
              หัวข้อ / เนื้อหาที่ต้องการออกข้อสอบ{" "}
              <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="quiz-topic"
              rows={3}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (errors.topic) setErrors((p) => ({ ...p, topic: undefined }));
              }}
              placeholder="ระบุหัวข้อย่อย คำสำคัญ หรือบทเรียน เช่น องค์ประกอบของระบบคอมพิวเตอร์, กฎหมาย PDPA ในธุรกิจดิจิทัล, การคำนวณร้อยละและดอกเบี้ย"
              className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.topic
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
              }`}
            />
            {errors.topic ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.topic}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                ยิ่งระบุรายละเอียดและขอบเขตเนื้อหาชัดเจน AI จะออกข้อสอบได้ตรงจุดมากขึ้น
              </p>
            )}
          </div>

          {/* Question Count & Difficulty */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-slate-800">
                จำนวนข้อสอบ
              </span>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {QUESTION_COUNTS.map((count) => {
                  const active = questionCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setQuestionCount(count)}
                      className={`rounded-lg border py-2.5 text-sm font-semibold tabular-nums transition-colors whitespace-nowrap ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {count} ข้อ
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800">
                ระดับความยาก
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((level) => {
                  const active = difficulty === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`rounded-lg border py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Question Type */}
          <div>
            <span className="block text-sm font-medium text-slate-800">
              ประเภทข้อสอบ
            </span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {QUESTION_TYPES.map((qt) => {
                const active = questionType === qt.id;
                return (
                  <button
                    key={qt.id}
                    type="button"
                    onClick={() => setQuestionType(qt.id)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? "border-sky-600 bg-sky-50/70 ring-1 ring-sky-600"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`text-sm font-semibold ${
                        active ? "text-sky-900" : "text-slate-900"
                      }`}
                    >
                      {qt.label}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {qt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                setSubject("");
                setTopic("");
                setErrors({});
                setApiError(null);
              }}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
            >
              ล้างข้อมูลฟอร์ม
            </button>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              <Wand2 className="h-4 w-4" />
              <span>สร้างข้อสอบด้วย Gemini AI</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
