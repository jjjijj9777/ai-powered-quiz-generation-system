import { Menu, Plus } from "lucide-react";
import type { PageId } from "../types/quiz";

interface TopBarProps {
  currentPage: PageId;
  onOpenMobileMenu: () => void;
  onCreateNew: () => void;
}

const PAGE_TITLES: Record<PageId, { title: string; breadcrumb: string }> = {
  dashboard: {
    title: "ภาพรวมระบบ",
    breadcrumb: "หน้าหลัก / แดชบอร์ด",
  },
  generator: {
    title: "สร้างข้อสอบอัตโนมัติด้วย Gemini AI",
    breadcrumb: "หน้าหลัก / สร้างข้อสอบ AI",
  },
  result: {
    title: "จัดการและแก้ไขชุดข้อสอบ",
    breadcrumb: "หน้าหลัก / ผลลัพธ์ข้อสอบ",
  },
  "take-quiz": {
    title: "ทดลองทำข้อสอบและตรวจคะแนนอัตโนมัติ",
    breadcrumb: "หน้าหลัก / ทดลองทำข้อสอบ",
  },
  history: {
    title: "คลังและประวัติข้อสอบ",
    breadcrumb: "หน้าหลัก / ประวัติข้อสอบ",
  },
  "how-to-use": {
    title: "คู่มือการใช้งานระบบ",
    breadcrumb: "หน้าหลัก / คู่มือการใช้งาน",
  },
};

export default function TopBar({
  currentPage,
  onOpenMobileMenu,
  onCreateNew,
}: TopBarProps) {
  const info = PAGE_TITLES[currentPage];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
          aria-label="เปิดเมนูนำทาง"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="truncate text-xs text-slate-500">
            {info.breadcrumb}
          </div>
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {info.title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {currentPage !== "generator" && (
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>สร้างข้อสอบใหม่</span>
          </button>
        )}
      </div>
    </header>
  );
}
