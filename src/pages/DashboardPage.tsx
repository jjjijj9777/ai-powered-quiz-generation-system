import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileEdit,
  HelpCircle,
  Play,
  Trash2,
  Trophy,
  Wand2,
} from "lucide-react";
import {
  QUESTION_TYPE_LABELS,
  type PageId,
  type Quiz,
  type QuizAttempt,
} from "../types/quiz";
import { formatDuration, formatThaiDateTime } from "../utils/storage";

interface DashboardPageProps {
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  onNavigate: (page: PageId) => void;
  onOpenQuizResult: (quizId: string) => void;
  onTakeQuiz: (quizId: string) => void;
  onDeleteQuiz: (quizId: string) => void;
}

export default function DashboardPage({
  quizzes,
  attempts,
  onNavigate,
  onOpenQuizResult,
  onTakeQuiz,
  onDeleteQuiz,
}: DashboardPageProps) {
  const totalQuizzes = quizzes.length;
  const totalQuestions = quizzes.reduce(
    (sum, q) => sum + q.questions.length,
    0
  );
  const totalAttempts = attempts.length;
  const averageScore =
    totalAttempts > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts
        )
      : 0;

  // Question type distribution across all created quizzes
  const typeCounts = {
    multiple_choice: 0,
    true_false: 0,
    essay: 0,
  };
  for (const quiz of quizzes) {
    for (const q of quiz.questions) {
      typeCounts[q.type] = (typeCounts[q.type] || 0) + 1;
    }
  }

  const maxTypeCount = Math.max(
    1,
    typeCounts.multiple_choice,
    typeCounts.true_false,
    typeCounts.essay
  );

  const recentQuizzes = quizzes.slice(0, 5);
  const recentAttempts = attempts.slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0B1120] via-[#1E1B4B] to-[#0C4A6E] p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-medium tracking-wide text-sky-300">
              AI Powered Quiz Generation System
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              ระบบสร้างข้อสอบอัตโนมัติด้วย Gemini AI
            </h2>
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              วิเคราะห์เนื้อหารายวิชาและสร้างข้อสอบภาษาไทยพร้อมเฉลยและคำอธิบายอย่างละเอียด
              รองรับข้อสอบปรนัย 4 ตัวเลือก ถูก/ผิด และอัตนัย
              สามารถแก้ไข ปรับแต่ง ทดลองทำ และตรวจคะแนนอัตโนมัติได้ทันที
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("generator")}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-sky-50 whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-4 w-4 text-indigo-600" />
              <span>เริ่มสร้างข้อสอบด้วย AI</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("how-to-use")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" />
              <span>คู่มือการใช้งาน</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              ชุดข้อสอบที่สร้าง
            </span>
            <ClipboardList className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-3 font-mono-num text-3xl font-bold text-slate-900">
            {totalQuizzes}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            จัดเก็บในระบบ LocalStorage
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              จำนวนข้อสอบทั้งหมด
            </span>
            <HelpCircle className="h-5 w-5 text-violet-600" />
          </div>
          <div className="mt-3 font-mono-num text-3xl font-bold text-slate-900">
            {totalQuestions}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            ครอบคลุมปรนัย ถูก/ผิด และอัตนัย
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              จำนวนครั้งที่ทดลองทำ
            </span>
            <CheckCircle2 className="h-5 w-5 text-sky-600" />
          </div>
          <div className="mt-3 font-mono-num text-3xl font-bold text-slate-900">
            {totalAttempts}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            ตรวจคะแนนและเฉลยอัตโนมัติ
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              คะแนนเฉลี่ยการทดสอบ
            </span>
            <Trophy className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-3 font-mono-num text-3xl font-bold text-slate-900">
            {totalAttempts > 0 ? `${averageScore}%` : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {totalAttempts > 0
              ? `จากทั้งหมด ${totalAttempts} ครั้ง`
              : "ยังไม่มีประวัติการทำข้อสอบ"}
          </div>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Recent Quizzes */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                ชุดข้อสอบล่าสุด
              </h3>
              <p className="text-xs text-slate-500">
                เลือกดู แก้ไขคำถาม หรือเข้าสู่หน้าทดลองทำข้อสอบ
              </p>
            </div>
            {quizzes.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate("history")}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0"
              >
                <span>ดูทั้งหมด</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Wand2 className="h-6 w-6" />
              </div>
              <h4 className="mt-4 text-sm font-semibold text-slate-900">
                ยังไม่มีชุดข้อสอบในระบบ
              </h4>
              <p className="mt-1 max-w-md text-xs text-slate-500 leading-relaxed">
                เริ่มต้นใช้งานโดยกรอกชื่อวิชา หัวข้อ และระดับชั้น เพื่อให้ Gemini AI
                วิเคราะห์และสร้างข้อสอบชุดแรกของคุณ
              </p>
              <button
                type="button"
                onClick={() => onNavigate("generator")}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap"
              >
                <Wand2 className="h-4 w-4" />
                <span>สร้างข้อสอบชุดแรก</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {quiz.subject} — {quiz.topic}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{quiz.gradeLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {quiz.questions.length} ข้อ
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>ระดับ{quiz.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{QUESTION_TYPE_LABELS[quiz.questionType]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatThaiDateTime(quiz.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenQuizResult(quiz.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <FileEdit className="h-3.5 w-3.5 text-indigo-600" />
                      <span>แก้ไข</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTakeQuiz(quiz.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>ทำข้อสอบ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuiz(quiz.id)}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`ลบชุดข้อสอบ ${quiz.subject}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right col: Breakdown & Recent Attempts */}
        <div className="space-y-6">
          {/* Distribution by Type */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-base font-semibold text-slate-900">
              สัดส่วนประเภทคำถาม
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              คำนวณจากคลังข้อสอบทั้งหมดในเครื่อง
            </p>

            <div className="mt-5 space-y-4">
              {[
                {
                  label: "ปรนัย 4 ตัวเลือก",
                  count: typeCounts.multiple_choice,
                  barColor: "bg-indigo-600",
                },
                {
                  label: "ถูก / ผิด",
                  count: typeCounts.true_false,
                  barColor: "bg-violet-600",
                },
                {
                  label: "อัตนัย (เขียนตอบ)",
                  count: typeCounts.essay,
                  barColor: "bg-sky-500",
                },
              ].map((item) => {
                const widthPct =
                  totalQuestions > 0
                    ? Math.round((item.count / maxTypeCount) * 100)
                    : 0;
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {item.label}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900">
                        {item.count} ข้อ
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Score Attempts */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                ผลคะแนนล่าสุด
              </h3>
              {attempts.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("history")}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  ประวัติทั้งหมด
                </button>
              )}
            </div>

            {recentAttempts.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center">
                <p className="text-xs text-slate-500">
                  ยังไม่มีประวัติการทำข้อสอบ เมื่อทำข้อสอบเสร็จคะแนนจะแสดงที่นี่
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {recentAttempts.map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900">
                        {attempt.quizSubject}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500">
                        {attempt.quizTopic} ·{" "}
                        {formatDuration(attempt.durationSeconds)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono-num text-sm font-bold text-indigo-600">
                        {attempt.score}/{attempt.totalQuestions}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-500">
                        {attempt.percentage}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
