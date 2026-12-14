import { useState } from "react";
import {
  Copy,
  Eye,
  FileEdit,
  History,
  Play,
  Search,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  QUESTION_TYPE_LABELS,
  type DifficultyLevel,
  type PageId,
  type Quiz,
  type QuizAttempt,
} from "../types/quiz";
import { formatDuration, formatThaiDateTime } from "../utils/storage";

interface QuizHistoryPageProps {
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  onOpenQuizResult: (quizId: string) => void;
  onTakeQuiz: (quizId: string) => void;
  onDuplicateQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (quizId: string) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onClearAll: () => void;
  onNavigate: (page: PageId) => void;
}

export default function QuizHistoryPage({
  quizzes,
  attempts,
  onOpenQuizResult,
  onTakeQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onDeleteAttempt,
  onClearAll,
  onNavigate,
}: QuizHistoryPageProps) {
  const [activeTab, setActiveTab] = useState<"quizzes" | "attempts">("quizzes");
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<
    "all" | DifficultyLevel
  >("all");
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteQuizId, setConfirmDeleteQuizId] = useState<string | null>(
    null
  );
  const [reviewAttempt, setReviewAttempt] = useState<QuizAttempt | null>(null);

  const filteredQuizzes = quizzes.filter((q) => {
    const matchesSearch =
      !searchQuery.trim() ||
      q.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.gradeLevel.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDiff =
      difficultyFilter === "all" || q.difficulty === difficultyFilter;
    return matchesSearch && matchesDiff;
  });

  const filteredAttempts = attempts.filter((a) => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    return (
      a.quizSubject.toLowerCase().includes(term) ||
      a.quizTopic.toLowerCase().includes(term)
    );
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Filter & Tab Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          {/* Tabs */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setActiveTab("quizzes")}
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "quizzes"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ชุดข้อสอบที่บันทึกไว้ ({quizzes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("attempts")}
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "attempts"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ประวัติคะแนนการทำข้อสอบ ({attempts.length})
            </button>
          </div>

          {/* Search & Clear */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อวิชาหรือหัวข้อ..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {activeTab === "quizzes" && (
              <select
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(
                    e.target.value as "all" | DifficultyLevel
                  )
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                aria-label="กรองตามระดับความยาก"
              >
                <option value="all">ทุกระดับความยาก</option>
                <option value="ง่าย">ง่าย</option>
                <option value="ปานกลาง">ปานกลาง</option>
                <option value="ยาก">ยาก</option>
              </select>
            )}

            {(quizzes.length > 0 || attempts.length > 0) && (
              <div>
                {confirmClearAll ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClearAll(false);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
                    >
                      ยืนยันล้างทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                    >
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-600 hover:border-rose-200 hover:bg-rose-50 whitespace-nowrap"
                  >
                    ล้างประวัติทั้งหมด
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Saved Quizzes Tab */}
      {activeTab === "quizzes" && (
        <section className="rounded-xl border border-slate-200 bg-white">
          {filteredQuizzes.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <History className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">
                {quizzes.length === 0
                  ? "ยังไม่มีประวัติชุดข้อสอบ"
                  : "ไม่พบชุดข้อสอบที่ตรงกับคำค้นหา"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {quizzes.length === 0
                  ? "ชุดข้อสอบที่สร้างจาก Gemini AI จะถูกบันทึกไว้ใน LocalStorage โดยอัตโนมัติ"
                  : "ลองเปลี่ยนคำค้นหาหรือตัวกรองระดับความยาก"}
              </p>
              {quizzes.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("generator")}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>สร้างข้อสอบใหม่</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50/70 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="text-sm font-bold text-slate-900 sm:text-base">
                      {quiz.subject}
                    </div>
                    <div className="text-xs text-slate-600 line-clamp-2">
                      หัวข้อ: {quiz.topic}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{quiz.gradeLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num font-semibold text-slate-700">
                        {quiz.questions.length} ข้อ
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>ระดับ{quiz.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{QUESTION_TYPE_LABELS[quiz.questionType]}</span>
                      <span aria-hidden="true">·</span>
                      <span>สร้างเมื่อ {formatThaiDateTime(quiz.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenQuizResult(quiz.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <FileEdit className="h-3.5 w-3.5 text-indigo-600" />
                      <span>ดู / แก้ไข</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onTakeQuiz(quiz.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>ทำข้อสอบ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateQuiz(quiz)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5 text-slate-500" />
                      <span>ทำสำเนา</span>
                    </button>

                    {confirmDeleteQuizId === quiz.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteQuiz(quiz.id);
                            setConfirmDeleteQuizId(null);
                          }}
                          className="rounded-lg bg-rose-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          ยืนยันลบ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteQuizId(null)}
                          className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteQuizId(quiz.id)}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`ลบชุดข้อสอบ ${quiz.subject}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Attempt History Tab */}
      {activeTab === "attempts" && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {filteredAttempts.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <h3 className="text-sm font-semibold text-slate-900">
                ยังไม่มีประวัติการทำข้อสอบ
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                เมื่อคุณทดลองทำข้อสอบและส่งคำตอบ คะแนนและรายละเอียดเฉลยจะบันทึกที่นี่
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-5 py-3.5">วิชา / หัวข้อ</th>
                    <th className="px-4 py-3.5">ระดับชั้น</th>
                    <th className="px-4 py-3.5 text-right">คะแนน</th>
                    <th className="px-4 py-3.5 text-right">ร้อยละ</th>
                    <th className="px-4 py-3.5 text-right">เวลาที่ใช้</th>
                    <th className="px-4 py-3.5">วันที่ทำ</th>
                    <th className="px-5 py-3.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAttempts.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {att.quizSubject}
                        </div>
                        <div className="mt-0.5 text-slate-500 line-clamp-1">
                          {att.quizTopic}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {att.gradeLevel}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                        {att.score} / {att.totalQuestions}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono-num font-bold whitespace-nowrap ${
                          att.percentage >= 50
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                      >
                        {att.percentage}%
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num text-slate-600 whitespace-nowrap">
                        {formatDuration(att.durationSeconds)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                        {formatThaiDateTime(att.completedAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReviewAttempt(att)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>ดูเฉลย</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAttempt(att.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="ลบประวัติคะแนน"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Attempt Review Modal */}
      {reviewAttempt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  รายละเอียดผลคะแนน: {reviewAttempt.quizSubject}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  ได้คะแนน {reviewAttempt.score}/{reviewAttempt.totalQuestions}{" "}
                  ({reviewAttempt.percentage}%) ·{" "}
                  {formatThaiDateTime(reviewAttempt.completedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewAttempt(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {reviewAttempt.records.map((rec, i) => (
                <div
                  key={rec.questionId}
                  className="rounded-xl border border-slate-200 p-4 text-xs sm:text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num font-semibold text-indigo-600">
                      ข้อที่ {i + 1}
                    </span>
                    <span
                      className={`font-semibold ${
                        rec.isCorrect ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {rec.isCorrect ? "ถูกต้อง" : "ไม่ถูกต้อง"} (
                      {rec.score} คะแนน)
                    </span>
                  </div>
                  <div className="mt-1 font-medium text-slate-900">
                    {rec.questionText}
                  </div>
                  <div className="mt-2 text-slate-600">
                    <span className="font-semibold">คำตอบที่เลือก: </span>
                    {rec.userAnswer || "ไม่ได้ตอบ"}
                  </div>
                  <div className="mt-1 text-emerald-700">
                    <span className="font-semibold">เฉลย: </span>
                    {rec.correctAnswer}
                  </div>
                  <div className="mt-1 text-slate-500">
                    <span className="font-semibold text-slate-700">
                      คำอธิบาย:{" "}
                    </span>
                    {rec.explanation}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
