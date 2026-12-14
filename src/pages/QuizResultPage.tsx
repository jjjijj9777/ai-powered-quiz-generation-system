import { useState } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  Pencil,
  Play,
  Printer,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  QUESTION_TYPE_LABELS,
  SINGLE_QUESTION_TYPE_LABELS,
  type PageId,
  type QuestionType,
  type Quiz,
  type QuizQuestion,
} from "../types/quiz";
import { formatThaiDateTime } from "../utils/storage";

interface QuizResultPageProps {
  quiz: Quiz | null;
  allQuizzes: Quiz[];
  onSelectQuiz: (quizId: string) => void;
  onUpdateQuiz: (updated: Quiz) => void;
  onTakeQuiz: (quizId: string) => void;
  onNavigate: (page: PageId) => void;
  onNotify: (
    type: "success" | "error" | "warning" | "info",
    title: string,
    description?: string
  ) => void;
}

const THAI_CHOICE_LABELS = ["ก", "ข", "ค", "ง"];

interface QuestionFormState {
  type: QuestionType;
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
}

function emptyQuestionForm(type: QuestionType = "multiple_choice"): QuestionFormState {
  return {
    type,
    question: "",
    options: ["", "", "", ""],
    correctAnswer: type === "true_false" ? "ถูก" : "",
    explanation: "",
  };
}

export default function QuizResultPage({
  quiz,
  allQuizzes,
  onSelectQuiz,
  onUpdateQuiz,
  onTakeQuiz,
  onNavigate,
  onNotify,
}: QuizResultPageProps) {
  const [showAnswers, setShowAnswers] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modal state for Add / Edit Question
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [formState, setFormState] = useState<QuestionFormState>(
    emptyQuestionForm()
  );
  const [formError, setFormError] = useState<string | null>(null);

  if (!quiz) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">
          ยังไม่ได้เลือกชุดข้อสอบ
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          กรุณาสร้างข้อสอบใหม่ด้วย AI หรือเลือกชุดข้อสอบจากรายการด้านล่างเพื่อดูและแก้ไข
        </p>

        {allQuizzes.length > 0 && (
          <div className="mt-6 space-y-2 text-left">
            <div className="text-xs font-semibold text-slate-600">
              เลือกจากชุดข้อสอบที่มีอยู่:
            </div>
            {allQuizzes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectQuiz(item.id)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {item.subject} — {item.topic}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.gradeLevel} · {item.questions.length} ข้อ
                  </div>
                </div>
                <span className="text-xs font-medium text-indigo-600 shrink-0 ml-3">
                  เปิดดู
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
          <span>ไปหน้าสร้างข้อสอบ AI</span>
        </button>
      </div>
    );
  }

  const openAddModal = () => {
    setEditingQuestionId(null);
    setFormState(emptyQuestionForm("multiple_choice"));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (q: QuizQuestion) => {
    setEditingQuestionId(q.id);
    setFormState({
      type: q.type,
      question: q.question,
      options: [
        q.options[0] || "",
        q.options[1] || "",
        q.options[2] || "",
        q.options[3] || "",
      ],
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleTypeSwitchInModal = (nextType: QuestionType) => {
    setFormState((prev) => ({
      ...prev,
      type: nextType,
      correctAnswer:
        nextType === "true_false"
          ? "ถูก"
          : nextType === "multiple_choice"
          ? prev.options[0] || ""
          : prev.correctAnswer,
    }));
  };

  const handleSaveQuestion = () => {
    const trimmedQ = formState.question.trim();
    const trimmedExp = formState.explanation.trim();

    if (!trimmedQ) {
      setFormError("กรุณากรอกข้อความคำถาม");
      return;
    }

    let finalOptions: string[] = [];
    let finalCorrect = formState.correctAnswer.trim();

    if (formState.type === "multiple_choice") {
      finalOptions = formState.options.map((o) => o.trim());
      if (finalOptions.some((o) => !o)) {
        setFormError("ข้อสอบปรนัยต้องกรอกตัวเลือกให้ครบทั้ง 4 ข้อ");
        return;
      }
      if (!finalCorrect || !finalOptions.includes(finalCorrect)) {
        setFormError("กรุณาเลือกคำตอบที่ถูกต้องจากตัวเลือกทั้ง 4 ข้อ");
        return;
      }
    } else if (formState.type === "true_false") {
      finalOptions = ["ถูก", "ผิด"];
      finalCorrect = finalCorrect === "ผิด" ? "ผิด" : "ถูก";
    } else {
      finalOptions = [];
      if (!finalCorrect) {
        setFormError("กรุณากรอกแนวคำตอบมาตรฐานสำหรับข้อสอบอัตนัย");
        return;
      }
    }

    const questionObj: QuizQuestion = {
      id:
        editingQuestionId ||
        `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: formState.type,
      question: trimmedQ,
      options: finalOptions,
      correctAnswer: finalCorrect,
      explanation:
        trimmedExp || "พิจารณาจากหลักการและเนื้อหาสำคัญของบทเรียน",
    };

    const nextQuestions = editingQuestionId
      ? quiz.questions.map((item) =>
          item.id === editingQuestionId ? questionObj : item
        )
      : [...quiz.questions, questionObj];

    const updatedQuiz: Quiz = {
      ...quiz,
      questions: nextQuestions,
      updatedAt: new Date().toISOString(),
    };

    onUpdateQuiz(updatedQuiz);
    setModalOpen(false);
    onNotify(
      "success",
      editingQuestionId ? "แก้ไขคำถามเรียบร้อยแล้ว" : "เพิ่มคำถามใหม่เรียบร้อยแล้ว"
    );
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (quiz.questions.length <= 1) {
      onNotify(
        "warning",
        "ไม่สามารถลบข้อสุดท้ายได้",
        "ชุดข้อสอบต้องมีคำถามอย่างน้อย 1 ข้อ"
      );
      setConfirmDeleteId(null);
      return;
    }

    const updatedQuiz: Quiz = {
      ...quiz,
      questions: quiz.questions.filter((q) => q.id !== questionId),
      updatedAt: new Date().toISOString(),
    };
    onUpdateQuiz(updatedQuiz);
    setConfirmDeleteId(null);
    onNotify("info", "ลบคำถามออกจากชุดข้อสอบแล้ว");
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(quiz, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz-${quiz.subject.replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("success", "ดาวน์โหลดไฟล์ JSON เรียบร้อยแล้ว");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Quiz Selector & Summary Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0 space-y-2">
            {allQuizzes.length > 1 && (
              <div className="no-print mb-2">
                <label
                  htmlFor="switch-quiz-select"
                  className="mr-2 text-xs font-medium text-slate-500"
                >
                  เปลี่ยนชุดข้อสอบ:
                </label>
                <select
                  id="switch-quiz-select"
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

            <h2 className="text-xl font-bold text-slate-900 text-balance">
              วิชา {quiz.subject}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              หัวข้อ: {quiz.topic}
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span>{quiz.gradeLevel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-slate-700">
                จำนวน {quiz.questions.length} ข้อ
              </span>
              <span aria-hidden="true">·</span>
              <span>ระดับ{quiz.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{QUESTION_TYPE_LABELS[quiz.questionType]}</span>
              <span aria-hidden="true">·</span>
              <span>อัปเดตล่าสุด {formatThaiDateTime(quiz.updatedAt)}</span>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAnswers((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {showAnswers ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>{showAnswers ? "ซ่อนเฉลย" : "แสดงเฉลย"}</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>เพิ่มคำถาม</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>พิมพ์</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON</span>
            </button>

            <button
              type="button"
              onClick={() => onTakeQuiz(quiz.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>ทดลองทำข้อสอบ</span>
            </button>
          </div>
        </div>
      </section>

      {/* Questions List */}
      <div className="space-y-4">
        {quiz.questions.map((q, index) => (
          <article
            key={q.id}
            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-num font-semibold text-indigo-600">
                    ข้อที่ {index + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{SINGLE_QUESTION_TYPE_LABELS[q.type]}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-relaxed">
                  {q.question}
                </h3>
              </div>

              <div className="no-print flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(q)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                  <span>แก้ไข</span>
                </button>

                {confirmDeleteId === q.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap"
                    >
                      ยืนยันลบ
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                    >
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(q.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบ</span>
                  </button>
                )}
              </div>
            </div>

            {/* Options / Answer display */}
            {q.type === "multiple_choice" && (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const isCorrect = showAnswers && opt === q.correctAnswer;
                  return (
                    <div
                      key={`${q.id}_opt_${optIdx}`}
                      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
                        isCorrect
                          ? "border-emerald-300 bg-emerald-50/70 text-emerald-950 font-medium"
                          : "border-slate-200 bg-slate-50/60 text-slate-700"
                      }`}
                    >
                      <span className="font-semibold text-slate-500 shrink-0">
                        {THAI_CHOICE_LABELS[optIdx] || optIdx + 1}.
                      </span>
                      <span className="flex-1">{opt}</span>
                      {isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {q.type === "true_false" && (
              <div className="mt-4 flex flex-wrap gap-3">
                {["ถูก", "ผิด"].map((opt) => {
                  const isCorrect = showAnswers && opt === q.correctAnswer;
                  return (
                    <div
                      key={opt}
                      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm ${
                        isCorrect
                          ? "border-emerald-300 bg-emerald-50/70 font-semibold text-emerald-900"
                          : "border-slate-200 bg-slate-50/60 text-slate-700"
                      }`}
                    >
                      <span>{opt}</span>
                      {isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {q.type === "essay" && showAnswers && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5 text-sm text-emerald-950">
                <div className="text-xs font-semibold text-emerald-800">
                  แนวคำตอบมาตรฐาน:
                </div>
                <p className="mt-1 leading-relaxed">{q.correctAnswer}</p>
              </div>
            )}

            {showAnswers && (
              <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3.5">
                <div className="text-xs font-semibold text-indigo-800">
                  คำอธิบายเฉลย
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {q.explanation}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Add / Edit Question Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="question-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3
                id="question-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {editingQuestionId ? "แก้ไขคำถาม" : "เพิ่มคำถามใหม่"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  ประเภทคำถาม
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "multiple_choice", label: "ปรนัย 4 ตัวเลือก" },
                      { id: "true_false", label: "ถูก / ผิด" },
                      { id: "essay", label: "อัตนัย" },
                    ] as { id: QuestionType; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleTypeSwitchInModal(item.id)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        formState.type === item.id
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  โจทย์คำถาม
                </label>
                <textarea
                  rows={3}
                  value={formState.question}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, question: e.target.value }))
                  }
                  placeholder="พิมพ์โจทย์คำถามภาษาไทย..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {formState.type === "multiple_choice" && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700">
                    ตัวเลือกทั้ง 4 ข้อ (คลิกปุ่มวงกลมเพื่อระบุข้อที่ถูกต้อง)
                  </div>
                  {formState.options.map((optVal, idx) => {
                    const isChecked =
                      optVal.trim() !== "" &&
                      formState.correctAnswer === optVal;
                    return (
                      <div key={idx} className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((p) => ({
                              ...p,
                              correctAnswer: p.options[idx],
                            }))
                          }
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                            isChecked
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-300 bg-white text-slate-600 hover:border-indigo-400"
                          }`}
                          title="ตั้งเป็นคำตอบที่ถูกต้อง"
                        >
                          {THAI_CHOICE_LABELS[idx]}
                        </button>
                        <input
                          type="text"
                          value={optVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormState((p) => {
                              const nextOpts: [string, string, string, string] = [
                                ...p.options,
                              ] as [string, string, string, string];
                              const wasCorrect = p.correctAnswer === nextOpts[idx];
                              nextOpts[idx] = val;
                              return {
                                ...p,
                                options: nextOpts,
                                correctAnswer: wasCorrect ? val : p.correctAnswer,
                              };
                            });
                          }}
                          placeholder={`ตัวเลือก ${THAI_CHOICE_LABELS[idx]}`}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {formState.type === "true_false" && (
                <div>
                  <span className="block text-xs font-semibold text-slate-700">
                    คำตอบที่ถูกต้อง
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-3">
                    {["ถูก", "ผิด"].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          setFormState((p) => ({ ...p, correctAnswer: val }))
                        }
                        className={`rounded-lg border py-2 text-sm font-semibold ${
                          formState.correctAnswer === val
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formState.type === "essay" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    แนวคำตอบมาตรฐาน
                  </label>
                  <textarea
                    rows={3}
                    value={formState.correctAnswer}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        correctAnswer: e.target.value,
                      }))
                    }
                    placeholder="ระบุแนวคำตอบหรือประเด็นสำคัญที่ควรตอบ..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  คำอธิบายเฉลย
                </label>
                <textarea
                  rows={2}
                  value={formState.explanation}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, explanation: e.target.value }))
                  }
                  placeholder="อธิบายเหตุผลว่าทำไมคำตอบนี้จึงถูกต้อง..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveQuestion}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {editingQuestionId ? "บันทึกการแก้ไข" : "เพิ่มคำถาม"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
