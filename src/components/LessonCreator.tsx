import { useCallback, useEffect, useState, type RefObject } from 'react';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  CreditCard,
  GraduationCap,
  Layers,
  Loader2,
  Presentation,
  UserCheck,
  Wand2,
  X,
} from 'lucide-react';
import { CREATOR_PRESETS } from '../data/premindPacks';
import {
  ALL_GRADES,
  MINISTRY_TEXTBOOKS,
  SUBJECT_CATALOG,
} from '../data/curriculum6to12';
import { calculateOrderPricing } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { PrePaymentNotice } from './PrePaymentNotice';
import type {
  GenerationFocus,
  GradeLevel,
  GradeNumber,
  MinistryTextbook,
  RoleMode,
  SavedEbook,
  StudyPack,
} from '../types/premind';
import { PreMindBuddy } from './CuteMascots';

interface LessonCreatorProps {
  roleMode: RoleMode;
  onRoleModeChange: (role: RoleMode) => void;
  topic: string;
  onTopicChange: (value: string) => void;
  gradeLevel: GradeLevel;
  onGradeLevelChange: (grade: GradeLevel) => void;
  subject: string;
  onSubjectChange: (subject: string) => void;
  ebooks: SavedEbook[];
  selectedEbookId: string | null;
  onSelectEbookId: (id: string | null) => void;
  selectedPageRange: string;
  onSelectPageRange: (range: string) => void;
  autoGenerateNonce: number;
  onJumpToBooks: () => void;
  onPackGenerated: (pack: StudyPack) => void;
  topicInputRef: RefObject<HTMLTextAreaElement | null>;
}

const GRADE_OPTIONS: GradeLevel[] = [
  'Дурын сэдэв',
  ...ALL_GRADES.map((g) => `${g}-р анги` as GradeLevel),
  'ЭЕШ ба Олимпиад',
];

export function LessonCreator({
  roleMode,
  onRoleModeChange,
  topic,
  onTopicChange,
  gradeLevel,
  onGradeLevelChange,
  subject,
  onSubjectChange,
  ebooks,
  selectedEbookId,
  onSelectEbookId,
  selectedPageRange,
  onSelectPageRange,
  autoGenerateNonce,
  onJumpToBooks,
  onPackGenerated,
  topicInputRef,
}: LessonCreatorProps) {
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [generationFocus, setGenerationFocus] = useState<GenerationFocus>('presentation');
  const [sourceMode, setSourceMode] = useState<'arbitrary' | 'textbook'>(
    selectedEbookId ? 'textbook' : 'arbitrary'
  );
  const [catalogGrade, setCatalogGrade] = useState<GradeNumber>(9);
  const [selectedCatalogBookId, setSelectedCatalogBookId] = useState<string>('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handledNonce, setHandledNonce] = useState<number>(autoGenerateNonce);

  const {
    firebaseUser,
    account,
    remainingCredits,
    setAuthModalOpen,
    setPricingModalOpen,
    setUnlockingPack,
    consumeOneCredit,
    authError,
  } = useAuth();
  const [noticeOpen, setNoticeOpen] = useState(false);

  const attachedEbook = ebooks.find((b) => b.id === selectedEbookId) || null;
  const gradeBooks = MINISTRY_TEXTBOOKS.filter((b) => b.grade === catalogGrade);
  const selectedCatalogBook: MinistryTextbook | null =
    MINISTRY_TEXTBOOKS.find((b) => b.id === selectedCatalogBookId) || null;

  const hasSourceAttached = !!(attachedEbook || selectedCatalogBook);
  const canSubmit = !isGenerating && (topic.trim().length >= 2 || hasSourceAttached);

  const switchSourceMode = (mode: 'arbitrary' | 'textbook') => {
    setSourceMode(mode);
    setError(null);
    if (mode === 'arbitrary') {
      onSelectEbookId(null);
      setSelectedCatalogBookId('');
      onSelectPageRange('');
      onGradeLevelChange('Дурын сэдэв');
      onSubjectChange('Дурын сэдэв');
    } else if (gradeLevel === 'Дурын сэдэв') {
      onGradeLevelChange(`${catalogGrade}-р анги` as GradeLevel);
      onSubjectChange('Хими');
    }
  };

  const runGeneration = useCallback(async (paymentNoticeSeen = false) => {
    if (isGenerating || (topic.trim().length < 2 && !attachedEbook && !selectedCatalogBook)) {
      return;
    }

    // Paid creation: show price, bank account, QR and contacts BEFORE generating.
    if (firebaseUser && account && remainingCredits <= 0 && paymentNoticeSeen !== true) {
      setError(null);
      setNoticeOpen(true);
      return;
    }

    setError(null);
    setIsGenerating(true);

    const effectiveEbook = attachedEbook
      ? {
          econtentId: attachedEbook.econtentId,
          title: attachedEbook.title,
          pages: attachedEbook.pages,
          econtentPageUrls: attachedEbook.econtentPageUrls,
          textContent: attachedEbook.textContent,
        }
      : selectedCatalogBook
        ? {
            econtentId: selectedCatalogBook.econtentId,
            title: selectedCatalogBook.title,
          }
        : undefined;

    try {
      if (!firebaseUser) {
        setError(
          authError ||
            'Холболт бэлэн болоогүй байна. Хуудсаа дахин ачаалаад оролдоно уу. Давтагдвал Firebase дахь зочны нэвтрэлт (Anonymous) асаагүй байж магадгүй.',
        );
        setIsGenerating(false);
        return;
      }
      if (!account) {
        setError('Зочны эрхийн бүртгэл ачаалагдаагүй байна. Хуудсыг шинэчилж дахин оролдоно уу. Давтагдвал Firebase Firestore Rules-ийг Publish хийх шаардлагатай.');
        setIsGenerating(false);
        return;
      }
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/premind/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          topic: topic.trim(),
          roleMode,
          gradeLevel,
          subject,
          questionCount,
          generationFocus,
          pageRange: selectedPageRange.trim() || undefined,
          ebook: effectiveEbook,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setError(data.error || 'Түр алдаа гарлаа. Дахин оролдоно уу.');
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Хичээл үүсгэх үед алдаа гарлаа.');
        return;
      }

      const rawPack = data.pack as StudyPack;
      if (remainingCredits > 0) {
        try {
          await consumeOneCredit();
          onPackGenerated(rawPack);
          return;
        } catch (creditErr) {
          if (!(creditErr instanceof Error && creditErr.message === 'NO_CREDITS_LEFT')) {
            throw creditErr;
          }
        }
      }

      // Order-first flow: creation succeeded! Now propose payment (5,500 - 15,000 MNT) to unlock
      const pricing = calculateOrderPricing({
        slidesCount: rawPack.slides.length,
        questionsCount: rawPack.questions.length,
        hasBook: !!effectiveEbook,
      });
      const readyOrderPack: StudyPack = {
        ...rawPack,
        requiresPayment: true,
        orderPriceMnt: pricing.amountMnt,
        orderPlanId: pricing.planId,
        orderSizeLabel: pricing.sizeLabel,
      };
      onPackGenerated(readyOrderPack);
      setUnlockingPack(readyOrderPack);
      setPricingModalOpen(true);
    } catch {
      setError('Сервертэй холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу.');
    } finally {
      setIsGenerating(false);
    }
  }, [
    account,
    attachedEbook,
    authError,
    consumeOneCredit,
    firebaseUser,
    generationFocus,
    gradeLevel,
    isGenerating,
    onPackGenerated,
    questionCount,
    remainingCredits,
    roleMode,
    selectedCatalogBook,
    selectedPageRange,
    setAuthModalOpen,
    setPricingModalOpen,
    setUnlockingPack,
    subject,
    topic,
  ]);

  useEffect(() => {
    if (autoGenerateNonce > 0 && autoGenerateNonce !== handledNonce) {
      setHandledNonce(autoGenerateNonce);
      void runGeneration();
    }
  }, [autoGenerateNonce, handledNonce, runGeneration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGeneration();
  };

  const estimate = calculateOrderPricing({
    slidesCount: 6,
    questionsCount: questionCount,
    hasBook: hasSourceAttached,
  });

  return (
    <section id="creator" className="py-10 lg:py-14">
      <PrePaymentNotice
        open={noticeOpen}
        amountMnt={estimate.amountMnt}
        sizeLabel={estimate.sizeLabel}
        onClose={() => setNoticeOpen(false)}
        onConfirm={() => {
          setNoticeOpen(false);
          void runGeneration(true);
        }}
      />
      <div className="max-w-[1160px] mx-auto px-6 lg:px-10">
        <div className="bg-white border-2 border-[#D2DEDA] shadow-[0_8px_0_#D2DEDA] rounded-3xl p-6 lg:p-10 space-y-8">
          {/* Kid-friendly Header with Mascot */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-[#E3ECE9]">
            <div className="flex items-center gap-4">
              <PreMindBuddy mood="cheer" className="w-20 h-20 shrink-0" />
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4EE6]">
                  Хялбар Бүтээгч · Үзүүлэн, Карт, Сорил
                </p>
                <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#10202A]">
                  Юу бүтээхийг хүсэж байна вэ?
                </h2>
                <p className="mt-1 text-sm text-[#4A5F6B]">
                  Ердөө дүрээ сонгоод, сэдвээ бичээд л боллоо — үлдсэнийг нь бид бэлдэнэ!
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onJumpToBooks}
              className="self-start md:self-center inline-flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-[#0B8F7F] bg-[#D5F0EB]/70 hover:bg-[#D5F0EB] rounded-xl whitespace-nowrap cursor-pointer"
            >
              <BookMarked className="w-4 h-4" />
              <span>Бүх {MINISTRY_TEXTBOOKS.length} номын сан →</span>
            </button>
          </div>

          {/* Account & Free/Paid Credit Status Banner */}
          {!firebaseUser ? (
            <div className="bg-[#FFF8E7] border-2 border-[#F2CE74] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-[#E8562A] shrink-0" />
                <p className="text-xs sm:text-sm font-bold text-[#10202A]">
                  Эхний <strong>1 бүтээл үнэгүй</strong>! Бүтээлээ бэлдээд, авахын өмнө дансаар төлбөрөө баталгаажуулаарай.
                </p>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                remainingCredits > 0
                  ? 'bg-[#E5F7F3] border-[#9ADCCF]'
                  : 'bg-[#FFF8E7] border-[#F2CE74]'
              }`}
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-[#0B8F7F] shrink-0" />
                <p className="text-xs sm:text-sm font-bold text-[#10202A] tabular-nums">
                  {remainingCredits > 0 ? (
                    <>
                      Сайн уу! Танд{' '}
                      <strong>{remainingCredits} хичээл үнэгүй/нээлттэй бүтээх эрх</strong> байна.
                    </>
                  ) : (
                    <>
                      Эхлээд захиалгаа өгөөрэй! Бүтээл бэлэн болмогц хэмжээнээс хамаараад{' '}
                      <strong>5,500₮ – 15,000₮</strong> төлөөд шууд авах боломжтой.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUnlockingPack(null);
                  setPricingModalOpen(true);
                }}
                className="px-4 py-2 text-xs font-extrabold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] rounded-xl whitespace-nowrap cursor-pointer shrink-0"
              >
                Төлбөрийн мэдээлэл
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div
                role="alert"
                className="p-4 rounded-2xl border-2 border-[#D03A45] bg-[#F9DADD] text-[#10202A] flex items-start gap-3 text-sm"
              >
                <AlertCircle className="w-5 h-5 text-[#D03A45] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Анхаарна уу</p>
                  <p className="text-xs mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Step 1: Role Selection (Kid vs Teacher friendly cards) */}
            <div className="space-y-2.5">
              <span className="block text-xs font-extrabold uppercase tracking-wider text-[#4A5F6B]">
                Алхам 1 · Хэн ашиглах вэ?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onRoleModeChange('student')}
                  className={`p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                    roleMode === 'student'
                      ? 'border-[#0B8F7F] bg-[#D5F0EB]/55 shadow-[0_4px_0_#0B8F7F]'
                      : 'border-[#D2DEDA] bg-[#EDF3F1]/40 hover:border-[#0B8F7F]/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#0B8F7F] text-white flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#10202A]">Сурагч · Тоглоод давтъя</p>
                    <p className="text-xs text-[#4A5F6B]">
                      3 зүрхтэй сорил, хөөрхөн слайд ба XP оноо цуглуулна.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onRoleModeChange('teacher')}
                  className={`p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                    roleMode === 'teacher'
                      ? 'border-[#6B4EE6] bg-[#E6E0FB]/65 shadow-[0_4px_0_#6B4EE6]'
                      : 'border-[#D2DEDA] bg-[#EDF3F1]/40 hover:border-[#6B4EE6]/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#6B4EE6] text-white flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#10202A]">Багш · Ангид заая</p>
                    <p className="text-xs text-[#4A5F6B]">
                      Том дэлгэцийн үзүүлэн, чиглүүлэг ба хариултын түлхүүртэй.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Step 2: Topic or Book Selection */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#4A5F6B]">
                  Алхам 2 · Сэдэв эсвэл сурах бичиг сонгох
                </span>

                <div className="inline-flex items-center p-1 bg-[#E3ECE9] rounded-xl">
                  <button
                    type="button"
                    onClick={() => switchSourceMode('arbitrary')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      sourceMode === 'arbitrary'
                        ? 'bg-white text-[#10202A] shadow-sm'
                        : 'text-[#4A5F6B] hover:text-[#10202A]'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5 text-[#6B4EE6]" />
                    <span>Дурын сэдэв</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchSourceMode('textbook')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      sourceMode === 'textbook'
                        ? 'bg-white text-[#10202A] shadow-sm'
                        : 'text-[#4A5F6B] hover:text-[#10202A]'
                    }`}
                  >
                    <BookMarked className="w-3.5 h-3.5 text-[#0B8F7F]" />
                    <span>Сурах бичгээс (1–12)</span>
                  </button>
                </div>
              </div>

              {attachedEbook && (
                <div className="p-4 rounded-2xl bg-[#E6E0FB]/65 border-2 border-[#6B4EE6]/35 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#6B4EE6] tabular-nums">
                        Холбосон ном · {attachedEbook.grade}-р анги · {attachedEbook.subject} ·{' '}
                        {attachedEbook.totalPages} хуудас
                      </p>
                      <p className="text-sm font-extrabold text-[#10202A] truncate">
                        {attachedEbook.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Ном салгах"
                      onClick={() => {
                        onSelectEbookId(null);
                        onSelectPageRange('');
                      }}
                      className="p-1 text-[#4A5F6B] hover:text-[#D03A45] cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="pmq-pagerange" className="text-xs font-bold text-[#4A5F6B]">
                      Хуудас:
                    </label>
                    <input
                      id="pmq-pagerange"
                      type="text"
                      value={selectedPageRange}
                      onChange={(e) => onSelectPageRange(e.target.value)}
                      placeholder="жишээ: 12-18"
                      className="w-28 px-2.5 py-1 text-xs font-mono font-bold text-[#10202A] bg-white border border-[#6B4EE6]/30 rounded-lg"
                    />
                    {attachedEbook.chapters.slice(0, 4).map((ch, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          onTopicChange(
                            `"${attachedEbook.title}" сурах бичгийн "${ch.title}" бүлгийн дагуу үзүүлэн, флэшкарт, сорил.`
                          );
                          if (ch.pageRange) {
                            onSelectPageRange(ch.pageRange.replace(/[^0-9–-]/g, ''));
                          }
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold text-[#6B4EE6] bg-white hover:bg-[#6B4EE6] hover:text-white border border-[#6B4EE6]/25 rounded-lg transition-colors truncate max-w-[220px] cursor-pointer"
                      >
                        {ch.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sourceMode === 'textbook' && !attachedEbook && (
                <div className="p-4 rounded-2xl bg-[#D5F0EB]/40 border-2 border-[#0B8F7F]/30 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      aria-label="Анги сонгох"
                      value={catalogGrade}
                      onChange={(e) => {
                        const g = Number(e.target.value) as GradeNumber;
                        setCatalogGrade(g);
                        setSelectedCatalogBookId('');
                        onGradeLevelChange(`${g}-р анги` as GradeLevel);
                      }}
                      className="px-3 py-2.5 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                    >
                      {ALL_GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}-р анги
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Сурах бичиг сонгох"
                      value={selectedCatalogBookId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedCatalogBookId(id);
                        const book = MINISTRY_TEXTBOOKS.find((b) => b.id === id);
                        if (book) {
                          onGradeLevelChange(`${book.grade}-р анги` as GradeLevel);
                          onSubjectChange(book.subject);
                          if (!topic.trim()) {
                            onTopicChange(`${book.title} — үндсэн агуулга ба дасгал`);
                          }
                        }
                      }}
                      className="sm:col-span-2 px-3 py-2.5 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                    >
                      <option value="">Сурах бичиг сонгох ({catalogGrade}-р анги)...</option>
                      {gradeBooks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.totalPages} хуудас)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedCatalogBook && (
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="pmq-cat-range" className="text-xs font-bold text-[#4A5F6B]">
                        Хуудас:
                      </label>
                      <input
                        id="pmq-cat-range"
                        type="text"
                        value={selectedPageRange}
                        onChange={(e) => onSelectPageRange(e.target.value)}
                        placeholder="жишээ: 10-16"
                        className="w-24 px-2.5 py-1 text-xs font-mono font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-lg"
                      />
                      {selectedCatalogBook.defaultChapters.slice(0, 3).map((ch, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            onTopicChange(`"${selectedCatalogBook.title}" номын "${ch.title}" бүлэг`);
                            if (ch.pageRange) {
                              onSelectPageRange(ch.pageRange.replace(/[^0-9–-]/g, ''));
                            }
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#0B8F7F] bg-white hover:bg-[#0B8F7F] hover:text-white border border-[#0B8F7F]/30 rounded-lg transition-colors truncate max-w-[200px] cursor-pointer"
                        >
                          {ch.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pmq-topic" className="text-xs font-bold text-[#10202A]">
                    Сэдэв бичих хэсэг
                  </label>
                  <div className="flex items-center gap-3">
                    {topic.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => onTopicChange('')}
                        className="text-[11px] font-bold text-[#6B4EE6] hover:underline cursor-pointer"
                      >
                        Цэвэрлэх
                      </button>
                    )}
                    <span className="font-mono text-[11px] text-[#4A5F6B] tabular-nums">
                      {topic.length} тэмдэгт
                    </span>
                  </div>
                </div>

                <textarea
                  ref={topicInputRef}
                  id="pmq-topic"
                  rows={3}
                  value={topic}
                  onChange={(e) => onTopicChange(e.target.value)}
                  placeholder="Жишээ нь: Нарны аймгийн 8 гариг, Динозавруудын нууц, эсвэл 7-р ангийн Физик — Даралт..."
                  className="w-full px-4 py-3.5 text-sm sm:text-base text-[#10202A] bg-[#FFFDF7] border-2 border-[#D2DEDA] rounded-2xl focus:outline-none focus:border-[#6B4EE6] focus:bg-white resize-y"
                />

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-[#4A5F6B] mr-1">
                    Шуурхай санаа:
                  </span>
                  {CREATOR_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        onTopicChange(preset.topic);
                        if (preset.isArbitrary) {
                          switchSourceMode('arbitrary');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-[#10202A] bg-[#FFF8E7] hover:bg-[#FFD166] border border-[#F2CE74] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Collapsible Optional Settings */}
            <div className="border-t border-[#E3ECE9] pt-4 space-y-4">
              <button
                type="button"
                onClick={() => setShowMoreOptions((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A5F6B] hover:text-[#10202A] cursor-pointer"
              >
                {showMoreOptions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>Нарийвчилсан тохиргоо (Анги, чиглэл, асуултын тоо)</span>
              </button>

              {showMoreOptions && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#EDF3F1]/50 p-4 rounded-2xl border border-[#D2DEDA]">
                  <div>
                    <label htmlFor="pmq-focus" className="block text-xs font-bold text-[#10202A] mb-1.5">
                      Төрөл
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-white border border-[#D2DEDA] rounded-xl">
                      <button
                        type="button"
                        onClick={() => setGenerationFocus('presentation')}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-bold rounded-lg cursor-pointer ${
                          generationFocus === 'presentation'
                            ? 'bg-[#6B4EE6] text-white'
                            : 'text-[#4A5F6B]'
                        }`}
                      >
                        <Presentation className="w-3.5 h-3.5" />
                        <span>Үзүүлэн</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGenerationFocus('full')}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-bold rounded-lg cursor-pointer ${
                          generationFocus === 'full'
                            ? 'bg-[#0B8F7F] text-white'
                            : 'text-[#4A5F6B]'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Тэнцүү</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pmq-grade" className="block text-xs font-bold text-[#10202A] mb-1.5">
                      Түвшин / Анги
                    </label>
                    <select
                      id="pmq-grade"
                      value={gradeLevel}
                      onChange={(e) => onGradeLevelChange(e.target.value as GradeLevel)}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pmq-subject" className="block text-xs font-bold text-[#10202A] mb-1.5">
                      Чиглэл / Хичээл
                    </label>
                    <select
                      id="pmq-subject"
                      value={subject}
                      onChange={(e) => onSubjectChange(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                    >
                      {SUBJECT_CATALOG.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pmq-qcount" className="block text-xs font-bold text-[#10202A] mb-1.5">
                      Асуултын тоо
                    </label>
                    <select
                      id="pmq-qcount"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                    >
                      <option value={6}>6 асуулт</option>
                      <option value={8}>8 асуулт</option>
                      <option value={10}>10 асуулт</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-base font-extrabold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] disabled:bg-[#D2DEDA] disabled:text-[#4A5F6B] rounded-2xl shadow-[0_5px_0_#462FA8] disabled:shadow-none active:translate-y-[2px] transition-all duration-100 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Хөөрхөн үзүүлэн, флэшкарт, сорил бэлдэж байна...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" />
                  <span>Бүтээл үүсгэх (Үзүүлэн + Флэшкарт + Сорил)</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
