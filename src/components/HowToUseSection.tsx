import {
  ArrowRight,
  BookOpen,
  Download,
  Layers,
  Presentation,
  Rocket,
  Trophy,
} from 'lucide-react';
import type { WorkspaceView } from './TopBar';
import { PreMindBuddy } from './CuteMascots';

interface HowToUseSectionProps {
  totalBooksCount: number;
  onNavigate: (view: WorkspaceView) => void;
  onStartCreator: () => void;
}

export function HowToUseSection({
  totalBooksCount,
  onNavigate,
  onStartCreator,
}: HowToUseSectionProps) {
  const steps = [
    {
      num: '01',
      title: 'Сэдэв эсвэл номоо сонго',
      desc: `Хүссэн сэдвээ бичээрэй эсвэл 1–12-р ангийн ${totalBooksCount} бэлэн сурах бичиг, өөрийн PDF номоос сонгоорой.`,
      actionLabel: 'Номын сан үзэх',
      onClick: () => onNavigate('books'),
      bg: 'bg-[#FFF8E7]',
      border: 'border-[#F2CE74]',
      shadow: 'shadow-[0_5px_0_#E6B94C]',
      badgeBg: 'bg-[#FFD166] text-[#10202A]',
      btnBg: 'bg-[#10202A] text-white hover:bg-[#1E3340]',
      icon: BookOpen,
    },
    {
      num: '02',
      title: 'Нэг товшилтоор бүтээ',
      desc: 'AI Бүтээгч маань хэдхэн секундэд гоё үзүүлэн слайд, флэшкарт, сорилын иж бүрэн багцыг бэлдэж өгнө.',
      actionLabel: 'Шууд бүтээх',
      onClick: onStartCreator,
      bg: 'bg-[#F0ECFE]',
      border: 'border-[#C9BAFA]',
      shadow: 'shadow-[0_5px_0_#A690F4]',
      badgeBg: 'bg-[#6B4EE6] text-white',
      btnBg: 'bg-[#6B4EE6] text-white hover:bg-[#5B3ED6]',
      icon: Rocket,
    },
    {
      num: '03',
      title: 'Тоглож давтаад од цуглуул',
      desc: 'Том дэлгэцээр үзүүлэн тавьж, карт эргүүлэн 3 зүрхтэй тоглоомын сорилоор XP болон од аваарай.',
      actionLabel: 'Жишээ тоглох',
      onClick: () => onNavigate('player'),
      bg: 'bg-[#E5F7F3]',
      border: 'border-[#9ADCCF]',
      shadow: 'shadow-[0_5px_0_#65C2AF]',
      badgeBg: 'bg-[#0B8F7F] text-white',
      btnBg: 'bg-[#0B8F7F] text-white hover:bg-[#09786A]',
      icon: Trophy,
    },
  ];

  const insideItems = [
    {
      title: 'Хөөрхөн Үзүүлэн Слайд',
      desc: 'Том дэлгэцийн горим, гол санаа ба хөгжилтэй санамжтай.',
      icon: Presentation,
      color: 'text-[#6B4EE6] bg-[#E6E0FB]',
    },
    {
      title: 'Эргэдэг Флэшкарт',
      desc: 'Товшиж эргүүлээд түлхүүр ойлголтоо +3 XP аван цээжилнэ.',
      icon: Layers,
      color: 'text-[#0B8F7F] bg-[#D5F0EB]',
    },
    {
      title: '5 Төрлийн Сорил Тоглоом',
      desc: '3 зүрх, дарааллын урамшуулал ба баярын од цуглуулна.',
      icon: Trophy,
      color: 'text-[#E8562A] bg-[#FBDDD2]',
    },
    {
      title: 'Татаж авах HTML файл',
      desc: 'Ангидаа эсвэл интернетгүй үед ч хуваалцаж нээнэ.',
      icon: Download,
      color: 'text-[#C98A00] bg-[#F8E8BE]',
    },
  ];

  return (
    <section className="py-10 lg:py-14">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 space-y-10">
        {/* Intro + Mascot Greeting Banner */}
        <div className="bg-white border-2 border-[#D2DEDA] rounded-3xl p-6 lg:p-9 shadow-[0_6px_0_#D2DEDA]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-6 border-b border-[#E3ECE9]">
            <div className="flex items-center gap-4">
              <PreMindBuddy mood="teach" className="w-20 h-20 shrink-0" />
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F]">
                  Танилцуулга ба Хэрэглэх Заавар
                </p>
                <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#10202A]">
                  Ердөө 3 алхмаар хичээл ба үзүүлэн бүтээгээрэй!
                </h2>
                <p className="mt-1 text-sm text-[#4A5F6B] max-w-2xl">
                  Хүүхэд, сурагчид ганцаараа бие дааж тоглоод давтах эсвэл багш нар ангидаа шууд
                  заахад зориулж хамгийн хялбар болгож бүтээлээ.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartCreator}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-[#10202A] bg-[#FFD166] hover:bg-[#FFC43D] rounded-2xl shadow-[0_4px_0_#C98A00] active:translate-y-[2px] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Одоо туршиж үзэх</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Tactile Playful Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`rounded-2xl border-2 ${step.border} ${step.bg} ${step.shadow} p-6 flex flex-col justify-between gap-5`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`font-mono text-xs font-extrabold px-3 py-1 rounded-xl tabular-nums ${step.badgeBg}`}
                      >
                        АЛХАМ {step.num}
                      </span>
                      <Icon className="w-6 h-6 text-[#10202A]" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#10202A]">{step.title}</h3>
                    <p className="text-sm text-[#4A5F6B] leading-relaxed">{step.desc}</p>
                  </div>

                  <button
                    type="button"
                    onClick={step.onClick}
                    className={`self-start inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold rounded-xl transition-colors cursor-pointer ${step.btnBg}`}
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* What gets created inside each pack */}
          <div className="mt-8 pt-7 border-t border-[#E3ECE9]">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#4A5F6B] mb-4">
              Бүтээл болгон дотор юу юу байх вэ?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {insideItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#D2DEDA] bg-[#EDF3F1]/45 p-4 flex items-start gap-3"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-[#10202A]">{item.title}</h4>
                      <p className="text-xs text-[#4A5F6B] mt-0.5 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
