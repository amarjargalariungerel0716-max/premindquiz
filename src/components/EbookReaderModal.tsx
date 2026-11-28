import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Wand2,
  X,
} from 'lucide-react';
import type { MinistryTextbook, SavedEbook } from '../types/premind';

interface EbookReaderModalProps {
  textbook: MinistryTextbook;
  savedBook?: SavedEbook;
  onClose: () => void;
  onSaveEbook: (book: SavedEbook) => Promise<void>;
  onGenerateFromPages: (book: SavedEbook, pageRange: string) => void;
}

export function EbookReaderModal({
  textbook,
  savedBook,
  onClose,
  onSaveEbook,
  onGenerateFromPages,
}: EbookReaderModalProps) {
  const [pageUrls, setPageUrls] = useState<string[]>(savedBook?.econtentPageUrls || []);
  const [loading, setLoading] = useState(!savedBook?.econtentPageUrls?.length);
  const [error, setError] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [jumpInput, setJumpInput] = useState('1');
  const [preparingLesson, setPreparingLesson] = useState(false);

  useEffect(() => {
    if (savedBook?.econtentPageUrls?.length) {
      setPageUrls(savedBook.econtentPageUrls);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/premind/econtent-pages?id=${encodeURIComponent(textbook.econtentId)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Хуудсууд ачаалж чадсангүй.');
        if (!cancelled) {
          setPageUrls(Array.isArray(data.pageUrls) ? data.pageUrls : []);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Номын хуудсуудыг татаж чадсангүй.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [textbook.econtentId, savedBook?.econtentPageUrls]);

  const totalPages = pageUrls.length;
  const currentUrl = pageUrls[pageIndex];
  const currentNum = pageIndex + 1;

  const goToPage = (idx: number) => {
    if (totalPages === 0) return;
    const clamped = Math.max(0, Math.min(totalPages - 1, idx));
    setPageIndex(clamped);
    setJumpInput(String(clamped + 1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goToPage(pageIndex + 1);
      if (e.key === 'ArrowLeft') goToPage(pageIndex - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleUseCurrentPages = async () => {
    if (totalPages === 0 || preparingLesson) return;
    setPreparingLesson(true);
    try {
      const startPage = currentNum;
      const endPage = Math.min(totalPages, startPage + 4);
      const rangeStr = `${startPage}–${endPage}`;

      let bookToUse = savedBook;
      if (!bookToUse || !bookToUse.econtentPageUrls?.length) {
        const newBook: SavedEbook = {
          id: savedBook?.id || `ebook-econtent-${textbook.econtentId}-${Date.now()}`,
          catalogId: textbook.id,
          econtentId: textbook.econtentId,
          coverUrl: textbook.coverUrl,
          title: textbook.title,
          grade: textbook.grade,
          subject: textbook.subject,
          fileName: `${textbook.title}.econtent`,
          mimeType: 'application/econtent-pages',
          sizeBytes: pageUrls.length * 180000,
          totalPages: pageUrls.length,
          pages: [],
          econtentPageUrls: pageUrls,
          chapters: savedBook?.chapters?.length ? savedBook.chapters : textbook.defaultChapters,
          addedAt: new Date().toISOString(),
        };
        await onSaveEbook(newBook);
        bookToUse = newBook;
      }

      onGenerateFromPages(bookToUse, rangeStr);
    } finally {
      setPreparingLesson(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={textbook.title}
      className="fixed inset-0 z-50 bg-[#10202A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-white border border-[#D2DEDA] rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Modal Bar */}
        <div className="px-5 py-4 border-b border-[#E3ECE9] flex items-center justify-between gap-4 bg-[#EDF3F1]">
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className="w-5 h-5 text-[#0B8F7F] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#4A5F6B] tabular-nums">
                {textbook.publisher} · {textbook.grade}-р анги ·{' '}
                {totalPages > 0 ? `${totalPages} хуудас` : 'Ачаалж байна'}
              </p>
              <h3 className="text-base font-extrabold text-[#10202A] truncate">{textbook.title}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {totalPages > 0 && (
              <button
                type="button"
                disabled={preparingLesson}
                onClick={handleUseCurrentPages}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] rounded-xl shadow-[0_3px_0_#462FA8] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
              >
                {preparingLesson ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {currentNum}–{Math.min(totalPages, currentNum + 4)}-р хуудсаас бүтээх
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Уншигч хаах"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white border border-[#D2DEDA] text-[#10202A] hover:border-[#D03A45] hover:text-[#D03A45] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Stage */}
        <div className="flex-1 overflow-y-auto bg-[#E3ECE9]/60 p-4 sm:p-6 flex flex-col items-center justify-center min-h-[380px]">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <Loader2 className="w-8 h-8 text-[#0B8F7F] animate-spin" />
              <p className="text-sm font-bold text-[#10202A]">
                БШУЯ сурах бичгийн хуудсуудыг нээж байна...
              </p>
            </div>
          ) : error ? (
            <div className="max-w-md bg-[#F9DADD] border border-[#D03A45] rounded-2xl p-5 flex items-start gap-3 text-sm text-[#10202A]">
              <AlertCircle className="w-5 h-5 text-[#D03A45] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Ном нээхэд алдаа гарлаа</p>
                <p className="text-xs mt-1">{error}</p>
              </div>
            </div>
          ) : currentUrl ? (
            <img
              src={`/api/premind/econtent-asset?url=${encodeURIComponent(currentUrl)}`}
              alt={`${textbook.title} — хуудас ${currentNum}`}
              className="max-h-[64vh] w-auto rounded-xl border border-[#D2DEDA] bg-white shadow-md object-contain"
            />
          ) : null}
        </div>

        {/* Bottom Navigation Bar */}
        {totalPages > 0 && (
          <div className="px-5 py-3.5 border-t border-[#E3ECE9] bg-white flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={pageIndex === 0}
              onClick={() => goToPage(pageIndex - 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#10202A] bg-[#EDF3F1] hover:bg-[#D5F0EB] rounded-xl disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Өмнөх</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(jumpInput, 10);
                if (!Number.isNaN(parsed)) {
                  goToPage(parsed - 1);
                }
              }}
              className="flex items-center gap-2 text-xs font-bold text-[#4A5F6B] tabular-nums"
            >
              <span>Хуудас</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                className="w-16 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-[#10202A] border border-[#D2DEDA] rounded-lg"
              />
              <span>/ {totalPages}</span>
              <button
                type="submit"
                className="px-2.5 py-1.5 text-xs font-bold text-[#0B8F7F] bg-[#D5F0EB] rounded-lg cursor-pointer"
              >
                Очих
              </button>
            </form>

            <button
              type="button"
              disabled={pageIndex >= totalPages - 1}
              onClick={() => goToPage(pageIndex + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B8F7F] hover:bg-[#09786A] rounded-xl disabled:opacity-40 cursor-pointer"
            >
              <span>Дараах</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
