import {
  BookOpen,
  FileCheck2,
  GraduationCap,
  History,
  LayoutDashboard,
  PlayCircle,
  Wand2,
  X,
} from "lucide-react";
import type { PageId } from "../types/quiz";

interface SidebarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  quizCount: number;
  hasActiveQuiz: boolean;
}

const NAV_ITEMS: {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", label: "Dashboard ภาพรวม", icon: LayoutDashboard },
  { id: "generator", label: "สร้างข้อสอบ AI", icon: Wand2 },
  { id: "result", label: "จัดการข้อสอบ", icon: FileCheck2 },
  { id: "take-quiz", label: "ทดลองทำข้อสอบ", icon: PlayCircle },
  { id: "history", label: "ประวัติข้อสอบ", icon: History },
  { id: "how-to-use", label: "คู่มือการใช้งาน", icon: BookOpen },
];

export default function Sidebar({
  currentPage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  quizCount,
  hasActiveQuiz,
}: SidebarProps) {
  const handleSelect = (page: PageId) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0B1120] text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="เมนูหลัก"
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <button
            type="button"
            onClick={() => handleSelect("dashboard")}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-500 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-white">
                AI Quiz System
              </div>
              <div className="truncate text-xs text-slate-400">
                Gemini AI Generator
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="ปิดเมนู"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isActive
                    ? "bg-indigo-600/25 text-sky-300 border border-indigo-400/30"
                    : "text-slate-300 border border-transparent hover:bg-slate-800/75 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-sky-400" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === "history" && quizCount > 0 && (
                  <span className="font-mono-num text-xs text-slate-400">
                    {quizCount}
                  </span>
                )}
                {item.id === "result" && hasActiveQuiz && (
                  <span className="text-[11px] font-medium text-sky-400">
                    พร้อมดู
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Project Footer Info */}
        <div className="border-t border-slate-800/80 px-5 py-4">
          <div className="text-xs font-medium text-slate-300">
            AI Powered Quiz Generation System
          </div>
          <div className="mt-1 text-xs text-slate-400 leading-relaxed">
            โครงงาน ปวช.3 สาขาเทคโนโลยีธุรกิจดิจิทัล
          </div>
        </div>
      </aside>
    </>
  );
}
