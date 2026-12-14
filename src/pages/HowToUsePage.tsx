import {
  CheckCircle2,
  Cpu,
  Database,
  FileEdit,
  History,
  Layers,
  PlayCircle,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import type { PageId } from "../types/quiz";

interface HowToUsePageProps {
  onNavigate: (page: PageId) => void;
}

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "กรอกข้อมูลรายวิชาในหน้าสร้างข้อสอบ AI",
    desc: "ระบุชื่อวิชา หัวข้อหรือเนื้อหาที่ต้องการออกข้อสอบ เลือกระดับชั้น จำนวนข้อ (5, 10, 15 หรือ 20 ข้อ) ระดับความยาก และประเภทข้อสอบที่ต้องการ",
    icon: Wand2,
  },
  {
    step: "02",
    title: "Gemini AI วิเคราะห์เนื้อหาและสร้างข้อสอบ",
    desc: "Backend Server (Node.js) จะส่งคำสั่งไปยัง Gemini AI อย่างปลอดภัย เพื่อวิเคราะห์เนื้อหาและสร้างคำถามภาษาไทยพร้อมตัวเลือก เฉลย และคำอธิบายอย่างละเอียด",
    icon: Cpu,
  },
  {
    step: "03",
    title: "ตรวจสอบ แก้ไข เพิ่ม และลบคำถาม",
    desc: "ในหน้า Quiz Result สามารถปรับแก้โจทย์ ตัวเลือก เฉลย เพิ่มคำถามเอง ลบข้อที่ไม่ต้องการ สั่งพิมพ์เป็นเอกสาร หรือส่งออกเป็นไฟล์ JSON ได้ทันที",
    icon: FileEdit,
  },
  {
    step: "04",
    title: "ทดลองทำข้อสอบและตรวจคะแนนอัตโนมัติ",
    desc: "เข้าสู่หน้า Take Quiz เพื่อทดสอบทำข้อสอบจริง ระบบจะจับเวลา ตรวจคะแนนอัตโนมัติ (รวมถึงตรวจอัตนัยด้วย AI) และแสดงเฉลยพร้อมคำอธิบายรายข้อ",
    icon: PlayCircle,
  },
  {
    step: "05",
    title: "จัดเก็บและเรียกดูประวัติย้อนหลัง",
    desc: "ชุดข้อสอบและผลคะแนนทั้งหมดจะถูกบันทึกไว้ใน LocalStorage ของเบราว์เซอร์ สามารถค้นหา ทำสำเนา หรือย้อนดูเฉลยเดิมได้จากหน้า Quiz History",
    icon: History,
  },
];

export default function HowToUsePage({ onNavigate }: HowToUsePageProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Intro Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0B1120] via-[#1E1B4B] to-[#0C4A6E] p-6 text-white sm:p-8">
        <h2 className="text-2xl font-bold text-white">
          คู่มือการใช้งาน AI Powered Quiz Generation System
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200">
          เอกสารแนะนำขั้นตอนการใช้งานระบบสร้างข้อสอบอัตโนมัติด้วย Gemini AI
          ตั้งแต่การกำหนดพารามิเตอร์ การปรับแต่งข้อสอบ การทดลองทำและตรวจคะแนนอัตโนมัติ
          ตลอดจนโครงสร้างสถาปัตยกรรมระบบสำหรับนำเสนอโครงงาน ปวช.3 สาขาเทคโนโลยีธุรกิจดิจิทัล
        </p>
        <div className="mt-5">
          <button
            type="button"
            onClick={() => onNavigate("generator")}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-sky-50"
          >
            <Wand2 className="h-4 w-4 text-indigo-600" />
            <span>ทดลองสร้างข้อสอบเลย</span>
          </button>
        </div>
      </section>

      {/* 5 Workflow Steps */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-lg font-bold text-slate-900">
          ขั้นตอนการใช้งาน 5 ขั้นตอน
        </h3>
        <div className="mt-5 space-y-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:gap-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900">
                    {item.step}. {item.title}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Types & Prompt Tips */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">
            ประเภทข้อสอบที่รองรับ
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <span className="font-semibold text-slate-900">
                  ปรนัย 4 ตัวเลือก:
                </span>{" "}
                มีตัวเลือก ก–ง ครบถ้วน พร้อมระบุคำตอบที่ถูกต้องและคำอธิบายเหตุผล
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
              <div>
                <span className="font-semibold text-slate-900">ถูก / ผิด:</span>{" "}
                สร้างข้อความวิเคราะห์ความถูกต้อง เหมาะสำหรับทบทวนความเข้าใจหลักการ
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <div>
                <span className="font-semibold text-slate-900">อัตนัย:</span>{" "}
                คำถามปลายเปิดสำหรับฝึกคิดวิเคราะห์ พร้อมแนวคำตอบมาตรฐานและ AI ช่วยตรวจ
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <span className="font-semibold text-slate-900">
                  ผสมหลายประเภท:
                </span>{" "}
                รวมปรนัย ถูก/ผิด และอัตนัยไว้ในข้อสอบชุดเดียวกันอย่างสมดุล
              </div>
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">
            เทคนิคการระบุหัวข้อให้ AI ออกข้อสอบแม่นยำ
          </h3>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
            <li>
              <span className="font-semibold text-slate-900">
                1. ระบุชื่อบทเรียนและประเด็นย่อย:
              </span>{" "}
              เช่น แทนที่จะพิมพ์แค่ &ldquo;การตลาด&rdquo; ให้ระบุว่า
              &ldquo;ส่วนประสมทางการตลาด 4Ps และการทำโฆษณาออนไลน์ผ่าน Social Media&rdquo;
            </li>
            <li>
              <span className="font-semibold text-slate-900">
                2. เลือกระดับชั้นให้ตรงกลุ่มเป้าหมาย:
              </span>{" "}
              AI จะปรับระดับภาษาและความซับซ้อนของโจทย์ให้เหมาะกับ ปวช.3 หรือระดับชั้นที่เลือก
            </li>
            <li>
              <span className="font-semibold text-slate-900">
                3. ปรับแต่งเพิ่มเติมในหน้า Quiz Result:
              </span>{" "}
              หลัง AI สร้างเสร็จสามารถแก้ไขตัวเลือกหรือเพิ่มโจทย์เฉพาะทางของอาจารย์ได้ทันที
            </li>
          </ul>
        </section>
      </div>

      {/* Technical Architecture Overview */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">
          สถาปัตยกรรมและเทคโนโลยีที่ใช้พัฒนา (Full-Stack Architecture)
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Layers className="h-4 w-4 text-indigo-600" />
              <span>Frontend (React + TypeScript)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              พัฒนาด้วย React, TypeScript และ Tailwind CSS ออกแบบแบบ Responsive
              Dashboard รองรับการใช้งานทั้งคอมพิวเตอร์ แท็บเล็ต และมือถือ
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-sky-600" />
              <span>Backend (Node.js + Express)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              เชื่อมต่อ Gemini API ผ่าน Server-side ด้วย @google/genai SDK
              โดยเก็บ GEMINI_API_KEY ไว้ใน Secrets ของเซิร์ฟเวอร์อย่างปลอดภัย
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Database className="h-4 w-4 text-violet-600" />
              <span>Storage (LocalStorage)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              บันทึกคลังข้อสอบที่สร้าง การแก้ไขคำถาม และประวัติคะแนนการทำข้อสอบลงใน
              LocalStorage เพื่อให้เรียกดูซ้ำได้ทันที
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
