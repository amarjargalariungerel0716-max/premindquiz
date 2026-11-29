import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Flame,
  FlaskConical,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  PartyPopper,
  Presentation,
  RotateCw,
  Search,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACCENT_STYLES } from '../data/premindPacks';
import { CONTACT_AND_PAYMENT_INFO } from '../firebase';
import { useAuth } from '../context/AuthContext';
import type { RoleMode, StudyPack, UserProgress } from '../types/premind';
import { downloadStandaloneHtml } from '../utils/exportHtml';
import {
  isSoundEnabled,
  playFlipSound,
  playSlideSound,
  setSoundEnabled,
} from '../utils/soundEffects';
import { ChemistryLab } from './ChemistryLab';
import { PreMindBuddy, SlideCornerIllustration } from './CuteMascots';
import { QuizEngine } from './QuizEngine';

type PlayerTab = 'slides' | 'flashcards' | 'quiz' | 'notes' | 'lab';

interface PackPlayerProps {
  pack: StudyPack;
  roleMode: RoleMode;
  onRoleModeChange: (role: RoleMode) => void;
  progress: UserProgress;
  onMasterCard: (packId: string, cardId: string) => void;
  onQuizComplete: (packId: string, stars: number, earnedXp: number) => void;
}

const LEVELS = [
  'Атом',
  'Протон',
  'Электрон',
  'Молекул',
  'Изотоп',
  'Галоген',
  'Язгууртан хий',
  'Эрдэмтэн',
];

export function PackPlayer({
  pack,
  roleMode,
  onRoleModeChange,
  progress,
  onMasterCard,
  onQuizComplete,
}: PackPlayerProps) {
  const [activeTab, setActiveTab] = useState<PlayerTab>('slides');
  const [slideIndex, setSlideIndex] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [noteQuery, setNoteQuery] = useState('');
  const [presenterOpen, setPresenterOpen] = useState(false);
  const [showPresenterNotes, setShowPresenterNotes] = useState(roleMode === 'teacher');
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const { approvedPackIds, pendingPackIds, setUnlockingPack, setPricingModalOpen } = useAuth();
  const isLocked = !!pack.requiresPayment && !approvedPackIds.has(pack.id);
  const isPendingApproval = isLocked && pendingPackIds.has(pack.id);
  const orderPrice = pack.orderPriceMnt || 9500;

  // Always start on the Presentation slides tab when opening/creating a pack
  const [prevPackId, setPrevPackId] = useState(pack.id);
  if (pack.id !== prevPackId) {
    setPrevPackId(pack.id);
    setSlideIndex(0);
    setCardIndex(0);
    setCardFlipped(false);
    setNoteQuery('');
    setPresenterOpen(false);
    setActiveTab('slides');
  }

  const levelIdx = Math.min(Math.floor(progress.xp / 150), LEVELS.length - 1);
  const levelProgressPct = ((progress.xp % 150) / 150) * 100;
  const style = ACCENT_STYLES[pack.accent];

  const safeSlideIndex = Math.min(slideIndex, Math.max(0, pack.slides.length - 1));
  const currentSlide = pack.slides[safeSlideIndex];

  const safeCardIndex = Math.min(cardIndex, Math.max(0, pack.flashcards.length - 1));
  const currentCard = pack.flashcards[safeCardIndex];
  const isCardMastered = currentCard
    ? !!progress.masteredCards[`${pack.id}:${currentCard.id}`]
    : false;

  const goSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(pack.slides.length - 1, idx));
    if (clamped !== safeSlideIndex) {
      playSlideSound();
      setSlideIndex(clamped);
    }
  };

  useEffect(() => {
    if (!presenterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresenterOpen(false);
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goSlide(safeSlideIndex + 1);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goSlide(safeSlideIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const filteredNotes = pack.notes.filter((n) => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q) ||
      n.keyPoints.some((kp) => kp.toLowerCase().includes(q))
    );
  });

  const tabs: Array<{ id: PlayerTab; label: string; icon: typeof Presentation }> = [
    { id: 'slides', label: `Үзүүлэн (${pack.slides.length})`, icon: Presentation },
    { id: 'flashcards', label: `Флэшкарт (${pack.flashcards.length})`, icon: Layers },
    { id: 'quiz', label: `Тэмцээн (${pack.questions.length})`, icon: Trophy },
    { id: 'notes', label: 'Хураангуй', icon: BookOpen },
  ];

  if (pack.hasChemistryLab) {
    tabs.push({ id: 'lab', label: 'Лаборатори', icon: FlaskConical });
  }

  return (
    <section id="player" className="py-12 lg:py-16 border-t border-b border-[#D2DEDA] bg-[#E3ECE9]/55">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 space-y-6">
        {/* Player Top Status & Controls */}
        <div className="bg-white border-2 border-[#D2DEDA] shadow-[0_6px_0_#D2DEDA] rounded-3xl p-5 lg:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <PreMindBuddy mood="cheer" className="hidden sm:block w-14 h-14 shrink-0" />
            <div
              className={`w-14 h-16 rounded-2xl ${style.bg} text-white font-mono p-1.5 flex flex-col justify-between shrink-0 shadow-[0_3px_0_rgba(0,0,0,0.2)]`}
            >
              <span className="text-[10px] font-bold leading-none tabular-nums">
                {pack.codeNumber}
              </span>
              <span className="text-2xl font-bold text-center leading-none">{pack.symbol}</span>
              <span className="text-[8px] text-center truncate opacity-90">{pack.subject}</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#0B8F7F]">
                Идэвхтэй хичээл · {pack.subject} · {pack.gradeLevel}
              </p>
              <h2 className="text-xl lg:text-2xl font-extrabold text-[#10202A] truncate">
                {pack.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* XP & Streak */}
            <div className="flex items-center gap-4 bg-[#EDF3F1] px-4 py-2 rounded-xl">
              <div className="min-w-[130px]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#4A5F6B]">
                  <span className="text-[#10202A]">
                    {levelIdx + 1}-р шат · {LEVELS[levelIdx]}
                  </span>
                  <span className="font-mono tabular-nums">{progress.xp} XP</span>
                </div>
                <div className="h-2 bg-[#D2DEDA] rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-[#0B8F7F] transition-all duration-300"
                    style={{ width: `${levelProgressPct}%` }}
                  />
                </div>
              </div>
              <div
                className="flex items-center gap-1 font-mono text-sm font-extrabold text-[#E8562A] tabular-nums"
                title="Дараалсан өдөр"
              >
                <Flame className="w-4 h-4 fill-[#E8562A]" />
                <span>{progress.streak}</span>
              </div>
            </div>

            {/* Role Switch */}
            <div className="flex items-center p-1 bg-[#E3ECE9] rounded-xl">
              <button
                type="button"
                onClick={() => onRoleModeChange('student')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  roleMode === 'student'
                    ? 'bg-white text-[#10202A] shadow-sm'
                    : 'text-[#4A5F6B] hover:text-[#10202A]'
                }`}
              >
                Сурагч
              </button>
              <button
                type="button"
                onClick={() => onRoleModeChange('teacher')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  roleMode === 'teacher'
                    ? 'bg-white text-[#10202A] shadow-sm'
                    : 'text-[#4A5F6B] hover:text-[#10202A]'
                }`}
              >
                Багш
              </button>
            </div>

            {/* Sound Toggle */}
            <button
              type="button"
              aria-label={soundOn ? 'Дуу хаах' : 'Дуу нээх'}
              title={soundOn ? 'Дуу нээлттэй' : 'Дуу хаалттай'}
              onClick={() => {
                const next = !soundOn;
                setSoundEnabled(next);
                setSoundOn(next);
              }}
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white border border-[#D2DEDA] hover:border-[#0B8F7F] text-[#10202A] cursor-pointer shrink-0"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-[#0B8F7F]" /> : <VolumeX className="w-4 h-4 text-[#4A5F6B]" />}
            </button>

            {!isLocked && (
              <button
                type="button"
                onClick={() => downloadStandaloneHtml(pack)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] hover:border-[#0B8F7F] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>HTML татах</span>
              </button>
            )}
          </div>
        </div>

        {isLocked ? (
          <div className="bg-white border-2 border-[#0B8F7F] shadow-[0_8px_0_#075E54] rounded-3xl p-6 lg:p-10 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E3ECE9]">
              <div className="flex items-center gap-4">
                <PreMindBuddy mood="cheer" className="w-24 h-24 shrink-0" />
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F]">
                    <PartyPopper className="w-4 h-4 text-[#E8562A]" />
                    <span>Таны бүтээл бэлэн боллоо!</span>
                  </p>
                  <h3 className="text-2xl lg:text-3xl font-extrabold text-[#10202A] mt-1">
                    Төлбөрөө төлөөд бүтээлээ аваарай
                  </h3>
                  <p className="text-sm text-[#4A5F6B] mt-1 tabular-nums">
                    Бүтэц: <strong>{pack.slides.length} слайд үзүүлэн</strong> ·{' '}
                    <strong>{pack.flashcards.length} флэшкарт</strong> ·{' '}
                    <strong>{pack.questions.length} төрлийн сорил</strong> · Хураангуй
                  </p>
                </div>
              </div>

              <div className="bg-[#FFF8E7] border-2 border-[#F2CE74] rounded-2xl px-5 py-3.5 text-left md:text-right shrink-0">
                <p className="text-[11px] font-extrabold text-[#4A5F6B]">
                  {pack.orderSizeLabel || 'Бэлэн бүтээлийн үнэ'}
                </p>
                <p className="font-mono text-3xl font-extrabold text-[#10202A] tabular-nums">
                  {orderPrice.toLocaleString()}₮
                </p>
              </div>
            </div>

            {pack.slides[0] && (
              <div className="bg-[#EDF3F1]/60 border-2 border-[#D2DEDA] rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#6B4EE6]">
                  <span>Урьдчилсан харагдац · Слайд 01</span>
                  <span className="inline-flex items-center gap-1 text-[#4A5F6B]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Үлдсэн {pack.slides.length - 1} слайд ба сорил түгжээтэй</span>
                  </span>
                </div>
                <h4 className="text-lg font-extrabold text-[#10202A]">{pack.slides[0].title}</h4>
                <p className="text-sm text-[#4A5F6B]">{pack.slides[0].keyTakeaway}</p>
              </div>
            )}

            {isPendingApproval ? (
              <div className="bg-[#E5F7F3] border-2 border-[#0B8F7F] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#0B8F7F] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-extrabold text-[#10202A]">
                      Таны төлбөрийн мэдэгдлийг шалгаж байна!
                    </p>
                    <p className="text-xs text-[#4A5F6B] mt-0.5">
                      Данс {CONTACT_AND_PAYMENT_INFO.bankAccount} дээр баталгаажмагц энэ бүтээл
                      автоматаар нээгдэнэ. Яаралтай бол утас:{' '}
                      <strong>{CONTACT_AND_PAYMENT_INFO.phone}</strong>, FB:{' '}
                      <strong>{CONTACT_AND_PAYMENT_INFO.facebook}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockingPack(pack);
                    setPricingModalOpen(true);
                  }}
                  className="px-4 py-2.5 text-xs font-extrabold text-[#10202A] bg-white border-2 border-[#0B8F7F] rounded-xl whitespace-nowrap cursor-pointer shrink-0"
                >
                  Мэдээлэл харах
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <p className="text-xs sm:text-sm font-semibold text-[#4A5F6B] tabular-nums">
                  Данс: <strong className="text-[#10202A]">{CONTACT_AND_PAYMENT_INFO.bankAccount}</strong>{' '}
                  · Утас: <strong className="text-[#10202A]">{CONTACT_AND_PAYMENT_INFO.phone}</strong>{' '}
                  · FB: <strong className="text-[#10202A]">{CONTACT_AND_PAYMENT_INFO.facebook}</strong>
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setUnlockingPack(pack);
                    setPricingModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-extrabold text-[#10202A] bg-[#FFD166] hover:bg-[#FFC43D] rounded-2xl shadow-[0_5px_0_#C98A00] active:translate-y-[2px] transition-all whitespace-nowrap cursor-pointer shrink-0"
                >
                  <CreditCard className="w-5 h-5" />
                  <span>Төлбөр төлөөд бүтээлээ авах ({orderPrice.toLocaleString()}₮)</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Mode Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-[#10202A] text-white shadow-[0_3px_0_#000000]'
                          : 'bg-white text-[#4A5F6B] border border-[#D2DEDA] hover:text-[#10202A]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTab === 'slides' && currentSlide && (
                <button
                  type="button"
                  onClick={() => setPresenterOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] rounded-xl shadow-[0_3px_0_#462FA8] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
                >
                  <Maximize2 className="w-4 h-4" />
                  <span>Том дэлгэцээр үзүүлэх</span>
                </button>
              )}
            </div>

            {/* Tab Viewports */}
            {activeTab === 'slides' && currentSlide && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                {pack.slides.map((s, idx) => (
                  <button
                    key={s.slideNumber}
                    type="button"
                    aria-label={`Слайд ${idx + 1}`}
                    onClick={() => goSlide(idx)}
                    className="py-3 px-0.5 cursor-pointer"
                  >
                    <span
                      className={`block h-2.5 rounded-full transition-all ${
                        idx === safeSlideIndex
                          ? 'w-7 bg-[#0B8F7F]'
                          : 'w-2.5 bg-[#D2DEDA] hover:bg-[#4A5F6B]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs font-bold text-[#4A5F6B] tabular-nums">
                Слайд {safeSlideIndex + 1} / {pack.slides.length}
              </span>
            </div>

            <motion.div
              key={`${pack.id}-slide-${safeSlideIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white border-2 border-[#D2DEDA] shadow-[0_8px_0_#D2DEDA] rounded-3xl p-6 lg:p-9 min-h-[400px] flex flex-col justify-between gap-7"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E3ECE9]">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`font-mono text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-xl text-white ${style.bg} tabular-nums`}>
                        Слайд {String(safeSlideIndex + 1).padStart(2, '0')} / {String(pack.slides.length).padStart(2, '0')}
                      </span>
                      {currentSlide.formulaOrTag && (
                        <span className="font-mono text-xs font-extrabold text-[#6B4EE6] bg-[#F0ECFE] border border-[#C9BAFA] px-3 py-1 rounded-xl">
                          {currentSlide.formulaOrTag}
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl lg:text-3xl font-extrabold text-[#10202A] leading-tight pt-1">
                      {currentSlide.title}
                    </h3>
                  </div>

                  <SlideCornerIllustration accent={pack.accent} />
                </div>

                <div className="bg-[#E5F7F3] border-2 border-[#9ADCCF] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F] mb-1">
                    Гол санаа
                  </p>
                  <p className="text-base lg:text-lg font-bold text-[#10202A] leading-snug">
                    {currentSlide.keyTakeaway}
                  </p>
                </div>

                <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {currentSlide.bullets.map((bullet, i) => {
                    const cardPalettes = [
                      { box: 'bg-[#FFF8E7] border-[#F2CE74]', badge: 'bg-[#FFD166] text-[#10202A]' },
                      { box: 'bg-[#F0ECFE] border-[#C9BAFA]', badge: 'bg-[#6B4EE6] text-white' },
                      { box: 'bg-[#E5F7F3] border-[#9ADCCF]', badge: 'bg-[#0B8F7F] text-white' },
                    ];
                    const palette = cardPalettes[i % cardPalettes.length];
                    return (
                      <li
                        key={i}
                        className={`flex flex-col gap-2.5 border-2 rounded-2xl p-4 text-sm text-[#10202A] ${palette.box}`}
                      >
                        <span
                          className={`self-start font-mono text-xs font-extrabold px-2.5 py-1 rounded-xl tabular-nums ${palette.badge}`}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="leading-relaxed font-semibold">{bullet}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#E3ECE9]">
                <div className="bg-[#FFF8E7] border-2 border-[#F2CE74] rounded-2xl p-4 flex items-center gap-3.5 text-sm text-[#10202A]">
                  <PreMindBuddy mood="teach" className="w-12 h-12 shrink-0" />
                  <div>
                    <span className="font-extrabold text-[#E8562A]">Хөгжилтэй санамж: </span>
                    <span className="font-medium">{currentSlide.memoryTip}</span>
                  </div>
                </div>

                {roleMode === 'teacher' && currentSlide.teacherNote && (
                  <div className="bg-[#F0ECFE] border-2 border-[#C9BAFA] rounded-2xl p-4 text-sm text-[#10202A]">
                    <span className="font-extrabold text-[#6B4EE6]">Багшийн чиглүүлэг: </span>
                    <span className="font-medium">{currentSlide.teacherNote}</span>
                  </div>
                )}
              </div>
            </motion.div>

            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={safeSlideIndex === 0}
                onClick={() => goSlide(safeSlideIndex - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Өмнөх слайд</span>
              </button>

              {safeSlideIndex < pack.slides.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goSlide(safeSlideIndex + 1)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-[#0B8F7F] rounded-xl shadow-[0_3px_0_#075E54] active:translate-y-[2px] cursor-pointer"
                >
                  <span>Дараагийн слайд</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('flashcards')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-[#6B4EE6] rounded-xl shadow-[0_3px_0_#462FA8] active:translate-y-[2px] cursor-pointer"
                >
                  <span>Флэшкарт руу шилжих</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'flashcards' && currentCard && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                {pack.flashcards.map((fc, idx) => {
                  const mastered = !!progress.masteredCards[`${pack.id}:${fc.id}`];
                  return (
                    <button
                      key={fc.id}
                      type="button"
                      aria-label={`Карт ${idx + 1}`}
                      onClick={() => {
                        setCardIndex(idx);
                        setCardFlipped(false);
                      }}
                      className={`w-3 h-3 rounded-full transition-all cursor-pointer ${
                        mastered ? 'bg-[#0B8F7F]' : 'bg-[#D2DEDA]'
                      } ${idx === safeCardIndex ? 'ring-2 ring-[#10202A] ring-offset-2' : ''}`}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-xs font-bold text-[#4A5F6B] tabular-nums">
                Карт {safeCardIndex + 1} / {pack.flashcards.length}
              </span>
            </div>

            <motion.button
              key={`${pack.id}-card-${safeCardIndex}-${cardFlipped}`}
              initial={{ opacity: 0.85, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18 }}
              type="button"
              onClick={() => {
                playFlipSound();
                setCardFlipped((f) => !f);
              }}
              className={`w-full min-h-[320px] text-left rounded-3xl border-2 p-7 lg:p-10 flex flex-col justify-between transition-all cursor-pointer ${
                cardFlipped
                  ? 'bg-[#E5F7F3] border-[#0B8F7F] shadow-[0_7px_0_#65C2AF]'
                  : 'bg-[#FFFDF7] border-[#F2CE74] hover:border-[#6B4EE6] shadow-[0_7px_0_#E6B94C]'
              }`}
            >
              <div className="flex items-center justify-between gap-3 text-xs font-extrabold text-[#4A5F6B]">
                <div className="flex items-center gap-2.5">
                  <PreMindBuddy mood={cardFlipped ? 'cheer' : 'happy'} className="w-11 h-11 shrink-0" />
                  <span className="uppercase tracking-wider">
                    {cardFlipped ? 'ТАЙЛБАР БА ЖИШЭЭ' : 'ТҮЛХҮҮР ОЙЛГОЛТ'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[#6B4EE6] bg-white px-3 py-1.5 rounded-xl border border-[#C9BAFA]">
                  <RotateCw className="w-4 h-4" />
                  <span>Эргүүлэх</span>
                </span>
              </div>

              {!cardFlipped ? (
                <div className="my-auto py-6 space-y-3">
                  <h3 className="text-2xl lg:text-3xl font-extrabold text-[#10202A]">
                    {currentCard.term}
                  </h3>
                  <p className="text-sm lg:text-base font-medium text-[#4A5F6B]">{currentCard.hint}</p>
                </div>
              ) : (
                <div className="my-auto py-5 space-y-4">
                  <p className="text-lg lg:text-xl font-bold text-[#10202A] leading-relaxed">
                    {currentCard.definition}
                  </p>
                  <div className="bg-white border-2 border-[#9ADCCF] rounded-2xl p-4 text-sm text-[#10202A]">
                    <span className="font-extrabold text-[#0B8F7F]">Жишээ: </span>
                    <span className="font-medium">{currentCard.example}</span>
                  </div>
                </div>
              )}

              <p className="text-xs font-bold text-[#4A5F6B]">
                {isCardMastered ? '✓ Эзэмшсэн гэж тэмдэглэсэн (+3 XP)' : 'Карт дээр дарж ар талыг нь харна уу'}
              </p>
            </motion.button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={safeCardIndex === 0}
                onClick={() => {
                  setCardIndex((i) => Math.max(0, i - 1));
                  setCardFlipped(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Өмнөх</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                {safeCardIndex < pack.flashcards.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playFlipSound();
                      setCardIndex((i) => i + 1);
                      setCardFlipped(false);
                    }}
                    className="px-4 py-2.5 text-sm font-bold text-[#4A5F6B] bg-white border border-[#D2DEDA] hover:border-[#6B4EE6] rounded-xl cursor-pointer"
                  >
                    Дахиад харъя
                  </button>
                )}

                {safeCardIndex < pack.flashcards.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSlideSound();
                      onMasterCard(pack.id, currentCard.id);
                      setCardIndex((i) => i + 1);
                      setCardFlipped(false);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B8F7F] rounded-xl shadow-[0_3px_0_#075E54] active:translate-y-[2px] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Мэдлээ (+3 XP) · Дараагийнх</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onMasterCard(pack.id, currentCard.id);
                      setActiveTab('quiz');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#E8562A] rounded-xl shadow-[0_3px_0_#A93816] active:translate-y-[2px] cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Тэмцээн эхлэх</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="max-w-3xl mx-auto">
            <QuizEngine
              key={`${pack.id}-${pack.questions.length}`}
              questions={pack.questions}
              roleMode={roleMode}
              onComplete={(stars, earnedXp) => onQuizComplete(pack.id, stars, earnedXp)}
              onGoToStudy={() => setActiveTab('flashcards')}
            />
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#4A5F6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder="Хураангуйгаас хайх: изотоп, диффуз, томьёо..."
                className="w-full pl-10 pr-4 py-3 text-sm text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B4EE6]"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <div className="bg-white border border-[#D2DEDA] rounded-xl p-6 text-center text-sm text-[#4A5F6B]">
                Хайлтад тохирох тэмдэглэл олдсонгүй.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNotes.map((section, idx) => (
                  <details
                    key={idx}
                    open={!!noteQuery.trim() || idx === 0}
                    className="bg-white border-2 border-[#D2DEDA] shadow-[0_4px_0_#D2DEDA] rounded-2xl overflow-hidden"
                  >
                    <summary className="px-5 py-4 font-extrabold text-sm lg:text-base text-[#10202A] cursor-pointer select-none flex items-center justify-between">
                      <span>{section.title}</span>
                    </summary>
                    <div className="px-5 pb-5 pt-1 space-y-2.5 border-t border-[#E3ECE9]">
                      <p className="text-sm font-semibold text-[#4A5F6B]">{section.summary}</p>
                      <ul className="space-y-1.5 text-sm text-[#10202A]">
                        {section.keyPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-mono text-xs text-[#0B8F7F] mt-0.5 tabular-nums">
                              •
                            </span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'lab' && pack.hasChemistryLab && (
          <div className="max-w-4xl mx-auto">
            <ChemistryLab />
          </div>
        )}
          </>
        )}
      </div>

      {/* Fullscreen Classroom Presenter Modal */}
      {!isLocked && presenterOpen && currentSlide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${pack.title} — Үзүүлэн горим`}
          className="fixed inset-0 z-50 bg-[#10202A] text-white flex flex-col justify-between p-4 sm:p-8 overflow-y-auto"
        >
          {/* Presenter Header */}
          <div className="max-w-[1200px] w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/15">
            <div className="flex items-center gap-3 min-w-0">
              <PreMindBuddy mood="teach" className="w-12 h-12 shrink-0" />
              <div className={`w-10 h-10 rounded-xl ${style.bg} font-mono font-extrabold flex items-center justify-center shrink-0`}>
                {pack.symbol}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#FFD166] truncate">
                  {pack.title} · {pack.gradeLevel}
                </p>
                <p className="text-xs text-[#E3ECE9] font-mono tabular-nums">
                  Слайд {safeSlideIndex + 1} / {pack.slides.length} (← / → товчоор гүйлгэнэ)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {currentSlide.teacherNote && (
                <button
                  type="button"
                  onClick={() => setShowPresenterNotes((v) => !v)}
                  className={`px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                    showPresenterNotes
                      ? 'bg-[#6B4EE6] border-[#6B4EE6] text-white'
                      : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                  }`}
                >
                  Багшийн тайлбар
                </button>
              )}

              <button
                type="button"
                onClick={() => setPresenterOpen(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-white/15 hover:bg-white/25 rounded-xl cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Гарах (Esc)</span>
              </button>

              <button
                type="button"
                aria-label="Үзүүлэн хаах"
                onClick={() => setPresenterOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-[#D03A45] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Presenter Slide Stage */}
          <motion.div
            key={`presenter-${pack.id}-${safeSlideIndex}`}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="max-w-[1200px] w-full mx-auto my-auto py-6 space-y-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-sm font-extrabold uppercase tracking-wider text-[#FFD166]">
                СЛАЙД {String(safeSlideIndex + 1).padStart(2, '0')}
              </span>
              {currentSlide.formulaOrTag && (
                <span className="font-mono text-sm font-bold bg-[#6B4EE6] text-white px-4 py-1.5 rounded-xl">
                  {currentSlide.formulaOrTag}
                </span>
              )}
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight text-white">
              {currentSlide.title}
            </h2>

            <div className="bg-[#0B8F7F]/25 border border-[#0B8F7F] rounded-2xl p-5 lg:p-6">
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-[#D5F0EB] leading-snug">
                {currentSlide.keyTakeaway}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {currentSlide.bullets.map((b, i) => (
                <div
                  key={i}
                  className="bg-white/10 border border-white/15 rounded-2xl p-5 space-y-2"
                >
                  <span className="font-mono text-sm font-extrabold text-[#FFD166] tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="text-base sm:text-lg text-white leading-relaxed font-medium">
                    {b}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#FFD166]/15 border border-[#FFD166]/45 rounded-2xl p-4 text-sm sm:text-base text-[#FFD166]">
                <span className="font-extrabold">Хөгжилтэй санамж: </span>
                <span className="text-white">{currentSlide.memoryTip}</span>
              </div>

              {showPresenterNotes && currentSlide.teacherNote && (
                <div className="bg-[#6B4EE6]/25 border border-[#6B4EE6] rounded-2xl p-4 text-sm sm:text-base">
                  <span className="font-extrabold text-[#E6E0FB]">Багшийн тайлбар: </span>
                  <span className="text-white">{currentSlide.teacherNote}</span>
                </div>
              )}
            </div>
          </motion.div>

          {/* Presenter Footer Navigation */}
          <div className="max-w-[1200px] w-full mx-auto pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              disabled={safeSlideIndex === 0}
              onClick={() => goSlide(safeSlideIndex - 1)}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold bg-white/15 hover:bg-white/25 rounded-xl disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Өмнөх</span>
            </button>

            <div className="flex items-center gap-2 overflow-x-auto py-1">
              {pack.slides.map((s, idx) => (
                <button
                  key={s.slideNumber}
                  type="button"
                  onClick={() => goSlide(idx)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    idx === safeSlideIndex
                      ? 'bg-[#FFD166] text-[#10202A]'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {safeSlideIndex < pack.slides.length - 1 ? (
              <button
                type="button"
                onClick={() => goSlide(safeSlideIndex + 1)}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold text-[#10202A] bg-[#FFD166] hover:bg-[#FFC43D] rounded-xl cursor-pointer"
              >
                <span>Дараагийн слайд</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPresenterOpen(false);
                  setActiveTab('quiz');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#E8562A] hover:bg-[#D14820] rounded-xl cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                <span>Шууд сорил руу орох</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
