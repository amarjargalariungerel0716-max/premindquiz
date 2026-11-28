import { Lock, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ACCENT_STYLES } from '../data/premindPacks';
import type { StudyPack, UserProgress } from '../types/premind';

interface PackLibraryProps {
  packs: StudyPack[];
  activePackId: string;
  progress: UserProgress;
  onSelectPack: (pack: StudyPack) => void;
  onDeletePack: (packId: string) => void;
}

export function PackLibrary({
  packs,
  activePackId,
  progress,
  onSelectPack,
  onDeletePack,
}: PackLibraryProps) {
  const { approvedPackIds } = useAuth();

  return (
    <section id="library" className="py-14 lg:py-18">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#10202A]">
              Захиалгат жишээ ба хадгалсан бүтээлийн сан
            </h2>
            <p className="mt-2 text-sm lg:text-base text-[#4A5F6B] max-w-2xl">
              Сурагчийн захиалгаар бүтээсэн “Атомын аялал” тэргүүтэй жишээ багцууд болон таны
              1–12-р ангийн сурах бичиг, сэдвээр үүсгэсэн бүх бүтээл энд хадгалагдана.
            </p>
          </div>
          <p className="font-mono text-xs font-bold text-[#4A5F6B] tabular-nums">
            Нийт {packs.length} багц
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packs.map((pack) => {
            const style = ACCENT_STYLES[pack.accent];
            const masteredCount = pack.flashcards.filter(
              (fc) => progress.masteredCards[`${pack.id}:${fc.id}`]
            ).length;
            const masteryPct = pack.flashcards.length
              ? Math.round((masteredCount / pack.flashcards.length) * 100)
              : 0;
            const stars = progress.packStars[pack.id] || 0;
            const isActive = pack.id === activePackId;
            const isLocked = !!pack.requiresPayment && !approvedPackIds.has(pack.id);

            return (
              <article
                key={pack.id}
                className={`bg-white rounded-3xl p-6 flex flex-col justify-between gap-5 border-2 transition-all hover:-translate-y-0.5 ${
                  isActive
                    ? `${style.border} shadow-[0_6px_0_#075E54]`
                    : 'border-[#D2DEDA] shadow-[0_6px_0_#D2DEDA]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-16 h-[72px] rounded-2xl ${style.bg} text-white font-mono p-2 flex flex-col justify-between shrink-0 shadow-[0_3px_0_rgba(0,0,0,0.2)]`}
                    >
                      <span className="text-[11px] font-bold leading-none tabular-nums">
                        {pack.codeNumber}
                      </span>
                      <span className="text-2xl font-bold text-center leading-none">
                        {pack.symbol}
                      </span>
                      <span className="text-[9px] text-center truncate opacity-90">
                        {pack.subject}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[#4A5F6B]">
                        {pack.showcaseLabel ? `${pack.showcaseLabel} · ` : ''}
                        {pack.subject} · {pack.gradeLevel}
                      </p>
                      <h3 className="mt-1 text-base font-extrabold text-[#10202A] leading-snug">
                        {pack.title}
                      </h3>
                    </div>
                  </div>

                  {isLocked && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#E8562A] bg-[#FFF8E7] border border-[#F2CE74] rounded-xl px-3 py-1.5 tabular-nums">
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        Бэлэн болсон · {(pack.orderPriceMnt || 9500).toLocaleString()}₮ төлж авна
                      </span>
                    </p>
                  )}

                  {pack.sourceBookTitle && (
                    <p className="text-xs font-bold text-[#6B4EE6] bg-[#F0ECFE] border border-[#C9BAFA] rounded-xl px-3 py-1.5">
                      Эх сурвалж: {pack.sourceBookTitle}
                    </p>
                  )}

                  <p className="text-xs text-[#4A5F6B] leading-relaxed">{pack.description}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#E3ECE9]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 flex items-center gap-2">
                      <div className="flex-1 h-2.5 bg-[#E3ECE9] rounded-full overflow-hidden">
                        <div
                          className={`h-full ${style.bg}`}
                          style={{ width: `${masteryPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#4A5F6B] tabular-nums">
                        {masteredCount}/{pack.flashcards.length} карт
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= stars ? 'text-[#C98A00] fill-[#FFD166]' : 'text-[#D2DEDA]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPack(pack)}
                      className={`flex-1 py-2.5 px-4 text-xs font-extrabold text-white ${style.bg} ${style.shadow} rounded-2xl active:translate-y-[2px] transition-all cursor-pointer tabular-nums`}
                    >
                      {isLocked
                        ? `Төлбөр төлж авах (${(pack.orderPriceMnt || 9500).toLocaleString()}₮)`
                        : isActive
                          ? 'Одоо нээлттэй'
                          : 'Нээж тоглох'}
                    </button>

                    {!pack.isBuiltIn && (
                      <button
                        type="button"
                        aria-label="Багц устгах"
                        onClick={() => onDeletePack(pack.id)}
                        className="p-2.5 text-[#4A5F6B] hover:text-[#D03A45] border-2 border-[#D2DEDA] rounded-2xl cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
