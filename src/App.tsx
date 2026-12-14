import { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import ToastContainer from "./components/ToastContainer";
import TopBar from "./components/TopBar";
import DashboardPage from "./pages/DashboardPage";
import GeneratorPage from "./pages/GeneratorPage";
import HowToUsePage from "./pages/HowToUsePage";
import QuizHistoryPage from "./pages/QuizHistoryPage";
import QuizResultPage from "./pages/QuizResultPage";
import TakeQuizPage from "./pages/TakeQuizPage";
import type { PageId, Quiz, QuizAttempt, ToastMessage } from "./types/quiz";
import {
  loadActiveQuizId,
  loadAttempts,
  loadQuizzes,
  saveActiveQuizId,
  saveAttempts,
  saveQuizzes,
} from "./utils/storage";

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [quizzes, setQuizzes] = useState<Quiz[]>(() => loadQuizzes());
  const [attempts, setAttempts] = useState<QuizAttempt[]>(() => loadAttempts());
  const [activeQuizId, setActiveQuizId] = useState<string | null>(() => {
    const savedId = loadActiveQuizId();
    const list = loadQuizzes();
    if (savedId && list.some((q) => q.id === savedId)) {
      return savedId;
    }
    return list[0]?.id || null;
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveQuizzes(quizzes);
  }, [quizzes]);

  useEffect(() => {
    saveAttempts(attempts);
  }, [attempts]);

  useEffect(() => {
    saveActiveQuizId(activeQuizId);
  }, [activeQuizId]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (
      type: ToastMessage["type"],
      title: string,
      description?: string
    ) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) || null;

  const handleQuizCreated = (newQuiz: Quiz) => {
    setQuizzes((prev) => [newQuiz, ...prev]);
    setActiveQuizId(newQuiz.id);
    setCurrentPage("result");
  };

  const handleUpdateQuiz = (updated: Quiz) => {
    setQuizzes((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleOpenQuizResult = (quizId: string) => {
    setActiveQuizId(quizId);
    setCurrentPage("result");
  };

  const handleTakeQuiz = (quizId: string) => {
    setActiveQuizId(quizId);
    setCurrentPage("take-quiz");
  };

  const handleDeleteQuiz = (quizId: string) => {
    setQuizzes((prev) => {
      const next = prev.filter((q) => q.id !== quizId);
      if (activeQuizId === quizId) {
        setActiveQuizId(next[0]?.id || null);
      }
      return next;
    });
    notify("info", "ลบชุดข้อสอบออกจากประวัติแล้ว");
  };

  const handleDuplicateQuiz = (quiz: Quiz) => {
    const now = new Date().toISOString();
    const copy: Quiz = {
      ...quiz,
      id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      subject: `${quiz.subject} (สำเนา)`,
      questions: quiz.questions.map((q, idx) => ({
        ...q,
        id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      })),
      createdAt: now,
      updatedAt: now,
    };
    setQuizzes((prev) => [copy, ...prev]);
    setActiveQuizId(copy.id);
    notify("success", "ทำสำเนาชุดข้อสอบเรียบร้อยแล้ว");
  };

  const handleAttemptCompleted = (attempt: QuizAttempt) => {
    setAttempts((prev) => [attempt, ...prev]);
  };

  const handleDeleteAttempt = (attemptId: string) => {
    setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
    notify("info", "ลบประวัติผลคะแนนแล้ว");
  };

  const handleClearAll = () => {
    setQuizzes([]);
    setAttempts([]);
    setActiveQuizId(null);
    notify("info", "ล้างข้อมูลประวัติทั้งหมดใน LocalStorage แล้ว");
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        quizCount={quizzes.length}
        hasActiveQuiz={Boolean(activeQuiz)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          currentPage={currentPage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCreateNew={() => setCurrentPage("generator")}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {currentPage === "dashboard" && (
            <DashboardPage
              quizzes={quizzes}
              attempts={attempts}
              onNavigate={setCurrentPage}
              onOpenQuizResult={handleOpenQuizResult}
              onTakeQuiz={handleTakeQuiz}
              onDeleteQuiz={handleDeleteQuiz}
            />
          )}

          {currentPage === "generator" && (
            <GeneratorPage
              onQuizCreated={handleQuizCreated}
              onNotify={notify}
            />
          )}

          {currentPage === "result" && (
            <QuizResultPage
              quiz={activeQuiz}
              allQuizzes={quizzes}
              onSelectQuiz={(id) => setActiveQuizId(id)}
              onUpdateQuiz={handleUpdateQuiz}
              onTakeQuiz={handleTakeQuiz}
              onNavigate={setCurrentPage}
              onNotify={notify}
            />
          )}

          {currentPage === "take-quiz" && (
            <TakeQuizPage
              quiz={activeQuiz}
              allQuizzes={quizzes}
              onSelectQuiz={(id) => setActiveQuizId(id)}
              onAttemptCompleted={handleAttemptCompleted}
              onNavigate={setCurrentPage}
              onNotify={notify}
            />
          )}

          {currentPage === "history" && (
            <QuizHistoryPage
              quizzes={quizzes}
              attempts={attempts}
              onOpenQuizResult={handleOpenQuizResult}
              onTakeQuiz={handleTakeQuiz}
              onDuplicateQuiz={handleDuplicateQuiz}
              onDeleteQuiz={handleDeleteQuiz}
              onDeleteAttempt={handleDeleteAttempt}
              onClearAll={handleClearAll}
              onNavigate={setCurrentPage}
            />
          )}

          {currentPage === "how-to-use" && (
            <HowToUsePage onNavigate={setCurrentPage} />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
