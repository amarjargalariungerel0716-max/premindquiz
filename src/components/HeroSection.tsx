import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, RotateCw, Wand2, XCircle } from 'lucide-react';
import { ALL_GRADES } from '../data/curriculum6to12';
import type { GradeNumber } from '../types/premind';
import { PreMindBuddy } from './CuteMascots';

interface HeroSectionProps {
  totalBooksCount: number;
  onStartCreator: () => void;
  onQuickCreateTopic: (topic: string) => void;
  onJumpToEbooks: () => void;
  onJumpToPlayer: () => void;
  onPickGrade: (grade: GradeNumber) => void;
}

const HERO_QUICK_TOPICS = [
  { label: 'Нарны аймаг', topic: 'Нарны аймгийн 8 гариг, Ангараг ба Санчир гаригийн гайхамшиг — хөгжилтэй үзүүлэн ба сорил' },
  { label: 'Динозаврууд', topic: 'Юрийн ба Цэрдийн галавын динозаврууд, Монголын Говийн олдворууд — сонирхолтой үзүүлэн' },
  { label: 'Хөгжилтэй Физик', topic: '7-р анги Физик: Хүч, даралт ба сансарт жингүйдэх нууц — зугаатай хичээл ба сорил' },
];

export function HeroSection({
  totalBooksCount,
  onStartCreator,
  onQuickCreateTopic,
  onJumpToEbooks,
  onJumpToPlayer,
  onPickGrade,
}: HeroSectionProps) {
  const [quickTopic, setQuickTopic] = useState('');
  const [previewTab, setPreviewTab] = useState<'card' | 'quiz'>('card');
  const [flipped, setFlipped] = useState(false);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  const sampleOptions = [
    'Протоны тоо ижил, нейтроны тоо ялгаатай атомууд',
    'Электроны тоо ижил, протоны тоо өөр атомууд',
    'Зөвхөн цацраг идэвхгүй хүнд элементүүд',
  ];

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickTopic.trim().length >= 2) {
      onQuickCreateTopic(quickTopic.trim());
    } else {
      onStartCreator();
    }
  };

  return (
    <section className="pt-8 pb-6 lg:pt-10 lg:pb-8">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
          {/* Left Hero Narrative Banner */}
          <div className="lg:col-span-7 relative overflow-hidden bg-[#0B8F7F] text-white rounded-3xl p-7 lg:p-10 flex flex-col justify-between gap-6 border-2 border-[#075E54]/20 shadow-[0_8px_0_#075E54]">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-3 max-w-xl">
                <p className="text-xs font-extrabold tracking-wider uppercase text-[#FFD166] tabular-nums">
                  БШУЯ {totalBooksCount} ном · Эхний 1 бүтээл үнэгүй
                </p>
                <h1 className="text-[clamp(2.05rem,3.5vw,3.15rem)] font-extrabold tracking-tight leading-[1.08] text-white">
                  Сурах бичиг ба дурын сэдвээ хөгжилтэй үзүүлэн, тоглоом болго!
                </h1>
                <p className="text-sm lg:text-base leading-relaxed text-[#E3ECE9] max-w-[54ch]">
                  Нэвтрэх шаардлагагүй — эхний <strong>1 бүтээлээ үнэгүй</strong> үүсгээрэй.
                  Бүтээлийн хэмжээ, агуулгаас хамааран 5,500₮, 9,500₮ эсвэл 15,000₮-өөр нээнэ.
                  Шилжүүлгийн мэдээллийг илгээсний дараа төлбөрийг гараар шалгаж баталгаажуулна.
                </p>
              </div>

              <PreMindBuddy mood="happy" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 self-end sm:self-start" />
            </div>

            {/* Instant 1-line Quick Create Bar for Kids & Teachers */}
            <div className="relative z-10 bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-3.5 space-y-2.5">
              <form onSubmit={handleQuickSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={quickTopic}
                  onChange={(e) => setQuickTopic(e.target.value)}
                  placeholder="Ямар сэдвээр үзүүлэн, сорил хийх вэ? Жишээ нь: Нарны аймаг..."
                  className="flex-1 px-4 py-3 text-sm font-semibold text-[#10202A] bg-white rounded-xl placeholder:text-[#4A5F6B] focus:outline-none focus:ring-2 focus:ring-[#FFD166]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-[#10202A] bg-[#FFD166] hover:bg-[#FFC43D] rounded-xl shadow-[0_4px_0_#C98A00] active:translate-y-[2px] active:shadow-[0_2px_0_#C98A00] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wand2 className="w-4 h-4" />
                  <span>{quickTopic.trim().length >= 2 ? 'Шууд бүтээх!' : 'Хичээл бүтээх'}</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#D5F0EB]">Хурдан сонголт:</span>
                {HERO_QUICK_TOPICS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onQuickCreateTopic(item.topic)}
                    className="px-2.5 py-1 text-[11px] font-extrabold text-[#10202A] bg-white/90 hover:bg-[#FFD166] rounded-lg transition-colors cursor-pointer"
                  >
                    {item.label} →
                  </button>
                ))}
              </div>
            </div>

            <div className="relative z-10 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onJumpToEbooks}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Бүх {totalBooksCount} ном нээх</span>
                </button>

                <button
                  type="button"
                  onClick={onJumpToPlayer}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white/95 hover:text-[#FFD166] hover:underline underline-offset-4 px-2 py-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Атомын аялал (жишээ тоглох)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Grade 1-12 Jump Bar */}
              <div className="pt-3 border-t border-white/20 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#D5F0EB] mr-1">Ангийн ном:</span>
                {ALL_GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onPickGrade(g)}
                    className="px-2.5 py-1 text-xs font-extrabold text-[#10202A] bg-white/90 hover:bg-[#FFD166] rounded-lg shadow-[0_2px_0_rgba(0,0,0,0.22)] active:translate-y-[1px] transition-all tabular-nums cursor-pointer"
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Interactive Demo Card */}
          <div className="lg:col-span-5 bg-white border-2 border-[#D2DEDA] shadow-[0_6px_0_#D2DEDA] rounded-3xl p-6 lg:p-7 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between gap-3 border-b border-[#E3ECE9] pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-12 rounded-xl bg-[#6B4EE6] text-white font-mono flex flex-col items-center justify-center shrink-0 shadow-[0_3px_0_#462FA8]">
                  <span className="text-[10px] leading-none opacity-85">92</span>
                  <span className="text-lg font-bold leading-tight">U</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#E8562A]">
                    Туршиж үзэх · 9-р анги Хими
                  </p>
                  <p className="text-sm font-extrabold text-[#10202A] truncate">
                    Атомын аялал (Интерактив)
                  </p>
                </div>
              </div>

              <div className="flex items-center p-1 bg-[#E3ECE9] rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewTab('card')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewTab === 'card'
                      ? 'bg-white text-[#10202A] shadow-sm'
                      : 'text-[#4A5F6B] hover:text-[#10202A]'
                  }`}
                >
                  Карт
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('quiz')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewTab === 'quiz'
                      ? 'bg-white text-[#10202A] shadow-sm'
                      : 'text-[#4A5F6B] hover:text-[#10202A]'
                  }`}
                >
                  Сорил
                </button>
              </div>
            </div>

            {previewTab === 'card' ? (
              <button
                type="button"
                onClick={() => setFlipped((prev) => !prev)}
                className={`w-full flex-1 min-h-[240px] text-left p-6 rounded-2xl border-2 transition-colors cursor-pointer flex flex-col justify-between ${
                  flipped
                    ? 'bg-[#D5F0EB]/55 border-[#0B8F7F]'
                    : 'bg-[#FFF8E7]/75 border-[#F2CE74] hover:border-[#6B4EE6]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#4A5F6B]">
                  <span>{flipped ? 'ХАРИУ БА ЖИШЭЭ' : 'ТҮЛХҮҮР ОЙЛГОЛТ'}</span>
                  <span className="inline-flex items-center gap-1 text-[#6B4EE6]">
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Эргүүлэх</span>
                  </span>
                </div>

                {!flipped ? (
                  <div className="mt-3 py-3">
                    <h2 className="text-2xl font-extrabold text-[#10202A]">Изотоп гэж юу вэ?</h2>
                    <p className="mt-2 text-sm text-[#4A5F6B]">
                      Сануулга: Грекээр “ижил байрт” буюу үелэх хүснэгтийн нэг нүдэнд оршино.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 py-2 space-y-2">
                    <p className="text-base font-bold text-[#10202A]">
                      Протоны тоогоор ижил боловч нейтроны тоогоороо ялгаатай нэг элементийн
                      атомууд.
                    </p>
                    <p className="text-xs font-semibold text-[#0B8F7F]">
                      Жишээ: ¹²C (6 нейтрон), ¹³C (7 нейтрон), ¹⁴C (8 нейтрон).
                    </p>
                  </div>
                )}

                <p className="text-[11px] font-semibold text-[#344B55]">
                  Дарж хариултаа шалгаарай
                </p>
              </button>
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <p className="text-base font-bold text-[#10202A]">
                  Изотопууд хоорондоо ямар эгэл хэсгийн тоогоороо ялгаатай байдаг вэ?
                </p>
                <div className="space-y-2">
                  {sampleOptions.map((opt, idx) => {
                    const isCorrect = idx === 0;
                    const isPicked = pickedOption === idx;
                    let styleClass =
                      'border-[#D2DEDA] bg-white hover:border-[#6B4EE6] text-[#10202A] shadow-[0_2px_0_#D2DEDA]';
                    if (pickedOption !== null) {
                      if (isCorrect) {
                        styleClass = 'border-[#168A4F] bg-[#D6F2E2] text-[#10202A]';
                      } else if (isPicked) {
                        styleClass = 'border-[#D03A45] bg-[#F9DADD] text-[#10202A]';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPickedOption(idx)}
                        className={`w-full text-left px-4 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-2 cursor-pointer ${styleClass}`}
                      >
                        <span>{opt}</span>
                        {pickedOption !== null && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-[#168A4F] shrink-0" />
                        )}
                        {pickedOption !== null && isPicked && !isCorrect && (
                          <XCircle className="w-4 h-4 text-[#D03A45] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {pickedOption !== null && (
                  <div className="flex items-center justify-between text-xs font-semibold pt-1">
                    <span className={pickedOption === 0 ? 'text-[#168A4F]' : 'text-[#D03A45]'}>
                      {pickedOption === 0
                        ? 'Яг зөв! Протон адил тул ижил элемент хэвээр байна.'
                        : 'Буруу. Изотопууд зөвхөн нейтроны тоогоороо ялгаана.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickedOption(null)}
                      className="text-[#6B4EE6] underline cursor-pointer shrink-0 ml-2"
                    >
                      Дахин
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
