import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  RotateCcw,
  Send,
  Wand2,
  XCircle,
} from "lucide-react";
import {
  SINGLE_QUESTION_TYPE_LABELS,
  type PageId,
  type Quiz,
  type QuizAnswerRecord,
  type QuizAttempt,
} from "../types/quiz";
import { gradeEssayViaApi } from "../utils/api";
import { formatDuration } from "../utils/storage";

interface TakeQuizPageProps {
  quiz: Quiz | null;
  allQuizzes: Quiz[];
  onSelectQuiz: (quizId: string) => void;
  onAttemptCompleted: (attempt: QuizAttempt) => void;
  onNavigate: (page: PageId) => void;
  onNotify: (
    type: "success" | "error" | "warning" | "info",
    title: string,
    description?: string
  ) => void;
}

const THAI_CHOICE_LABELS = ["ก", "ข", "ค", "ง"];

export default function TakeQuizPage({
  quiz,
  allQuizzes,
  onSelectQuiz,
  onAttemptCompleted,
  onNavigate,
  onNotify,
}: TakeQuizPageProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmIncomplete, setConfirmIncomplete] = useState(false);
  const [completedAttempt, setCompletedAttempt] = useState<QuizAttempt | null>(
    null
  );

  // Reset runner when quiz changes
  useEffect(() => {
    setAnswers({});
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setConfirmIncomplete(false);
    setCompletedAttempt(null);
  }, [quiz?.id]);

  // Timer tick while actively taking quiz
  useEffect(() => {
    if (!quiz || completedAttempt || isSubmitting) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quiz, completedAttempt, isSubmitting]);

  if (!quiz) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">
          ยังไม่มีชุดข้อสอบสำหรับทดลองทำ
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          เลือกชุดข้อสอบที่มีอยู่ด้านล่าง หรือสร้างข้อสอบใหม่ด้วย Gemini AI
        </p>

        {allQuizzes.length > 0 && (
          <div className="mt-6 space-y-2 text-left">
            {allQuizzes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectQuiz(item.id)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left hover:border-sky-300 hover:bg-sky-50/40"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {item.subject} — {item.topic}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.gradeLevel} · {item.questions.length} ข้อ · ระดับ
                    {item.difficulty}
                  </div>
                </div>
                <span className="ml-3 shrink-0 text-xs font-semibold text-sky-600">
                  เริ่มทำข้อสอบ
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate("generator")}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Wand2 className="h-4 w-4" />
          <span>สร้างข้อสอบใหม่</span>
        </button>
      </div>
    );
  }

  const questions = quiz.questions;
  const activeQuestion = questions[currentIndex] || questions[0];
  const answeredCount = questions.filter(
    (q) => (answers[q.id] || "").trim().length > 0
  ).length;
  const unansweredCount = questions.length - answeredCount;

  const handleSelectAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (confirmIncomplete) setConfirmIncomplete(false);
  };

  const handleSubmitQuiz = async (bypassIncompleteWarning = false) => {
    if (unansweredCount > 0 && !bypassIncompleteWarning) {
      setConfirmIncomplete(true);
      onNotify(
        "warning",
        `ยังทำข้อสอบไม่ครบ ${unansweredCount} ข้อ`,
        "สามารถกดยืนยันส่งคำตอบได้เลย หรือกลับไปตอบข้อที่เหลือ"
      );
      return;
    }

    setConfirmIncomplete(false);
    setIsSubmitting(true);

    try {
      const records: QuizAnswerRecord[] = await Promise.all(
        questions.map(async (q) => {
          const userAns = (answers[q.id] || "").trim();

          if (q.type === "essay") {
            if (!userAns) {
              return {
                questionId: q.id,
                questionText: q.question,
                type: q.type,
                userAnswer: "",
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
                score: 0,
                isCorrect: false,
                aiFeedback: "ไม่ได้ระบุคำตอบสำหรับข้อนี้",
              };
            }

            try {
              const graded = await gradeEssayViaApi({
                subject: quiz.subject,
                question: q.question,
                modelAnswer: q.correctAnswer,
                userAnswer: userAns,
              });
              return {
                questionId: q.id,
                questionText: q.question,
                type: q.type,
                userAnswer: userAns,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
                score: graded.score,
                isCorrect: graded.isCorrect,
                aiFeedback: graded.feedback,
              };
            } catch {
              return {
                questionId: q.id,
                questionText: q.question,
                type: q.type,
                userAnswer: userAns,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
                score: 0.5,
                isCorrect: true,
                aiFeedback:
                  "บันทึกคำตอบอัตนัยเรียบร้อย กรุณาเปรียบเทียบกับแนวคำตอบมาตรฐานด้านล่าง",
              };
            }
          }

          const isCorrect = userAns === q.correctAnswer;
          return {
            questionId: q.id,
            questionText: q.question,
            type: q.type,
            userAnswer: userAns,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            score: isCorrect ? 1 : 0,
            isCorrect,
          };
        })
      );

      const totalScore = Number(
        records.reduce((sum, r) => sum + r.score, 0).toFixed(1)
      );
      const percentage = Math.round((totalScore / questions.length) * 100);

      const attempt: QuizAttempt = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        quizId: quiz.id,
        quizSubject: quiz.subject,
        quizTopic: quiz.topic,
        gradeLevel: quiz.gradeLevel,
        totalQuestions: questions.length,
        score: totalScore,
        percentage,
        durationSeconds: elapsedSeconds,
        completedAt: new Date().toISOString(),
        records,
      };

      setCompletedAttempt(attempt);
      onAttemptCompleted(attempt);
      onNotify(
        "success",
        "ตรวจคะแนนเสร็จสิ้น",
        `คุณได้คะแนน ${totalScore} / ${questions.length} (${percentage}%)`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setConfirmIncomplete(false);
    setCompletedAttempt(null);
  };

  // Result Review Mode
  if (completedAttempt) {
    const passed = completedAttempt.percentage >= 50;
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-2xl bg-gradient-to-br from-[#0B1120] via-[#1E1B4B] to-[#0C4A6E] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-sky-300">
                <Award className="h-4 w-4" />
                <span>ผลการตรวจคะแนนอัตโนมัติ</span>
              </div>
              <h2 className="text-2xl font-bold text-white">
                วิชา {completedAttempt.quizSubject}
              </h2>
              <p className="text-sm text-slate-300">
                {completedAttempt.quizTopic} · ใช้เวลา{" "}
                {formatDuration(completedAttempt.durationSeconds)}
              </p>
            </div>

            <div className="flex items-center gap-5 rounded-xl border border-white/15 bg-white/10 px-6 py-4 backdrop-blur-xs">
              <div className="text-center">
                <div className="text-xs text-slate-300">คะแนนที่ได้</div>
                <div className="mt-1 font-mono-num text-3xl font-bold text-white">
                  {completedAttempt.score}/{completedAttempt.totalQuestions}
                </div>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <div className="text-center">
                <div className="text-xs text-slate-300">ร้อยละ</div>
                <div
                  className={`mt-1 font-mono-num text-3xl font-bold ${
                    passed ? "text-emerald-300" : "text-amber-300"
                  }`}
                >
                  {completedAttempt.percentage}%
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-sky-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ทำข้อสอบอีกครั้ง</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("result")}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15"
            >
              <span>กลับไปหน้าจัดการข้อสอบ</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("history")}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15"
            >
              <span>ดูประวัติคะแนนทั้งหมด</span>
            </button>
          </div>
        </section>

        {/* Detailed Answer Review */}
        <section className="space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            เฉลยและคำอธิบายรายข้อ
          </h3>

          {completedAttempt.records.map((rec, idx) => (
            <article
              key={rec.questionId}
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-num font-semibold text-indigo-600">
                      ข้อที่ {idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{SINGLE_QUESTION_TYPE_LABELS[rec.type]}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 sm:text-base">
                    {rec.questionText}
                  </h4>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${
                    rec.isCorrect ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {rec.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600" />
                  )}
                  <span className="font-mono-num">
                    {rec.score === 1
                      ? "ถูกต้อง (+1)"
                      : rec.score === 0.5
                      ? "ถูกบางส่วน (+0.5)"
                      : "ไม่ถูกต้อง (0)"}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                  className={`rounded-lg border p-3 text-xs sm:text-sm ${
                    rec.isCorrect
                      ? "border-emerald-200 bg-emerald-50/60 text-emerald-950"
                      : "border-rose-200 bg-rose-50/60 text-rose-950"
                  }`}
                >
                  <div className="font-semibold opacity-80">คำตอบของคุณ:</div>
                  <div className="mt-1">
                    {rec.userAnswer || "ไม่ได้เลือก/ตอบคำถาม"}
                  </div>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-950 sm:text-sm">
                  <div className="font-semibold text-emerald-800">
                    {rec.type === "essay"
                      ? "แนวคำตอบมาตรฐาน:"
                      : "คำตอบที่ถูกต้อง:"}
                  </div>
                  <div className="mt-1">{rec.correctAnswer}</div>
                </div>
              </div>

              {rec.aiFeedback && (
                <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50/60 p-3 text-xs text-sky-950 sm:text-sm">
                  <span className="font-semibold text-sky-800">
                    ข้อเสนอแนะจาก AI:{" "}
                  </span>
                  {rec.aiFeedback}
                </div>
              )}

              <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 text-xs text-slate-700 sm:text-sm">
                <span className="font-semibold text-indigo-800">
                  คำอธิบายเฉลย:{" "}
                </span>
                {rec.explanation}
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Exam Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            {allQuizzes.length > 1 && (
              <div className="mb-2">
                <label
                  htmlFor="take-quiz-select"
                  className="mr-2 text-xs font-medium text-slate-500"
                >
                  ชุดข้อสอบ:
                </label>
                <select
                  id="take-quiz-select"
                  value={quiz.id}
                  onChange={(e) => onSelectQuiz(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {allQuizzes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.subject} — {item.topic} ({item.questions.length} ข้อ)
                    </option>
                  ))}
                </select>
              </div>
            )}
            <h2 className="truncate text-lg font-bold text-slate-900">
              {quiz.subject} — {quiz.topic}
            </h2>
            <div className="mt-0.5 text-xs text-slate-500">
              {quiz.gradeLevel} · ระดับ{quiz.difficulty} · ตอบแล้ว{" "}
              <span className="font-mono-num font-semibold text-indigo-600">
                {answeredCount}/{questions.length}
              </span>{" "}
              ข้อ
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 shrink-0">
            <Clock className="h-4 w-4 text-sky-600" />
            <span className="font-mono-num">
              {formatDuration(elapsedSeconds)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-all duration-200"
            style={{
              width: `${Math.round((answeredCount / questions.length) * 100)}%`,
            }}
          />
        </div>

        {/* Question Jump Navigator */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const isAnswered = (answers[q.id] || "").trim().length > 0;
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-8 w-8 rounded-lg font-mono-num text-xs font-semibold transition-colors ${
                  isCurrent
                    ? "bg-indigo-600 text-white ring-2 ring-indigo-200"
                    : isAnswered
                    ? "bg-sky-100 text-sky-900 border border-sky-300"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Question Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono-num font-semibold text-indigo-600">
            ข้อที่ {currentIndex + 1} จาก {questions.length}
          </span>
          <span>{SINGLE_QUESTION_TYPE_LABELS[activeQuestion.type]}</span>
        </div>

        <h3 className="mt-3 text-lg font-semibold text-slate-900 leading-relaxed">
          {activeQuestion.question}
        </h3>

        {/* Options for Multiple Choice */}
        {activeQuestion.type === "multiple_choice" && (
          <div className="mt-6 space-y-3">
            {activeQuestion.options.map((opt, idx) => {
              const selected = answers[activeQuestion.id] === opt;
              return (
                <button
                  key={`${activeQuestion.id}_${idx}`}
                  type="button"
                  onClick={() => handleSelectAnswer(activeQuestion.id, opt)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors ${
                    selected
                      ? "border-indigo-600 bg-indigo-50/70 text-indigo-950 font-medium ring-1 ring-indigo-600"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                      selected
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {THAI_CHOICE_LABELS[idx] || idx + 1}
                  </span>
                  <span className="pt-0.5 leading-relaxed">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Options for True/False */}
        {activeQuestion.type === "true_false" && (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {["ถูก", "ผิด"].map((opt) => {
              const selected = answers[activeQuestion.id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectAnswer(activeQuestion.id, opt)}
                  className={`rounded-xl border p-5 text-center text-base font-semibold transition-colors ${
                    selected
                      ? "border-indigo-600 bg-indigo-50/70 text-indigo-900 ring-1 ring-indigo-600"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {/* Textarea for Essay */}
        {activeQuestion.type === "essay" && (
          <div className="mt-6">
            <label
              htmlFor="essay-answer-box"
              className="block text-xs font-medium text-slate-600 mb-2"
            >
              พิมพ์คำตอบอัตนัยของคุณ (AI จะช่วยตรวจให้คะแนนเทียบกับแนวคำตอบ):
            </label>
            <textarea
              id="essay-answer-box"
              rows={5}
              value={answers[activeQuestion.id] || ""}
              onChange={(e) =>
                handleSelectAnswer(activeQuestion.id, e.target.value)
              }
              placeholder="พิมพ์คำอธิบายหรือคำตอบอย่างละเอียด..."
              className="w-full rounded-xl border border-slate-300 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        )}

        {/* Incomplete warning */}
        {confirmIncomplete && (
          <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-amber-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="text-xs leading-relaxed">
                <span className="font-semibold">
                  คุณยังไม่ได้ตอบอีก {unansweredCount} ข้อ
                </span>{" "}
                ต้องการส่งคำตอบเพื่อตรวจคะแนนเลยหรือไม่?
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmIncomplete(false)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                กลับไปทำต่อ
              </button>
              <button
                type="button"
                onClick={() => handleSubmitQuiz(true)}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                ยืนยันส่งคำตอบ
              </button>
            </div>
          </div>
        )}

        {/* Prev / Next / Submit */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={currentIndex === 0 || isSubmitting}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>ข้อก่อนหน้า</span>
          </button>

          <div className="flex items-center gap-2">
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <span>ข้อถัดไป</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : null}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmitQuiz(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 whitespace-nowrap"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>กำลังตรวจคะแนน...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>ส่งคำตอบและตรวจคะแนน</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
