import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileUp,
  Loader2,
  Search,
  Trash2,
  Wand2,
} from 'lucide-react';
import { ACCENT_STYLES } from '../data/premindPacks';
import {
  ALL_GRADES,
  MINISTRY_TEXTBOOKS,
  SUBJECT_CATALOG,
} from '../data/curriculum6to12';
import type { GradeNumber, MinistryTextbook, SavedEbook } from '../types/premind';
import { EbookReaderModal } from './EbookReaderModal';

interface EbookVaultProps {
  selectedGrade: GradeNumber;
  onSelectedGradeChange: (grade: GradeNumber) => void;
  ebooks: SavedEbook[];
  onSaveEbook: (book: SavedEbook) => Promise<void>;
  onDeleteEbook: (id: string) => Promise<void>;
  onPickCurriculumTopic: (grade: GradeNumber, subject: string, topic: string) => void;
  onCreateFromEbook: (book: SavedEbook, chapterTitle?: string, pageRange?: string) => void;
}

const MAX_EBOOK_BYTES = 100 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function TextbookCover({ textbook }: { textbook: MinistryTextbook }) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = ACCENT_STYLES[textbook.accent];

  if (imgFailed || !textbook.coverUrl) {
    return (
      <div
        className={`w-20 h-28 rounded-xl ${style.bg} text-white font-mono p-2 flex flex-col justify-between shrink-0 shadow-[0_3px_0_rgba(0,0,0,0.18)]`}
      >
        <span className="text-[10px] font-bold leading-none tabular-nums">{textbook.grade}-р</span>
        <span className="text-2xl font-bold text-center leading-none">{textbook.symbol}</span>
        <span className="text-[8px] text-center opacity-90 truncate">БШУЯ</span>
      </div>
    );
  }

  return (
    <div className="w-20 h-28 rounded-xl overflow-hidden border border-[#D2DEDA] bg-[#EDF3F1] shrink-0 shadow-sm">
      <img
        src={`/api/premind/econtent-asset?url=${encodeURIComponent(textbook.coverUrl)}`}
        alt={textbook.title}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function EbookVault({
  selectedGrade,
  onSelectedGradeChange,
  ebooks,
  onSaveEbook,
  onDeleteEbook,
  onPickCurriculumTopic,
  onCreateFromEbook,
}: EbookVaultProps) {
  const [vaultTab, setVaultTab] = useState<'catalog' | 'saved'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadGrade, setUploadGrade] = useState<GradeNumber>(9);
  const [uploadSubject, setUploadSubject] = useState<string>('Хими');
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [batchStatus, setBatchStatus] = useState<{ done: number; total: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [openShelfBookId, setOpenShelfBookId] = useState<string | null>(null);
  const [expandedSavedId, setExpandedSavedId] = useState<string | null>(null);
  const [readerBook, setReaderBook] = useState<MinistryTextbook | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleTextbooks = normalizedQuery
    ? MINISTRY_TEXTBOOKS.filter(
        (b) =>
          b.title.toLowerCase().includes(normalizedQuery) ||
          b.subject.toLowerCase().includes(normalizedQuery) ||
          `${b.grade}-р анги`.includes(normalizedQuery)
      )
    : MINISTRY_TEXTBOOKS.filter((b) => b.grade === selectedGrade);

  const findSavedForTextbook = (tb: MinistryTextbook): SavedEbook | undefined => {
    return (
      ebooks.find((b) => b.catalogId === tb.id || b.econtentId === tb.econtentId) ||
      ebooks.find((b) => b.grade === tb.grade && b.subject === tb.subject)
    );
  };

  const importOfficialTextbook = async (tb: MinistryTextbook): Promise<SavedEbook | null> => {
    setUploadError(null);
    setUploadingTarget(tb.id);
    try {
      const res = await fetch('/api/premind/import-econtent-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          econtentId: tb.econtentId,
          grade: tb.grade,
          subject: tb.subject,
          title: tb.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || `${tb.title} номыг татахад алдаа гарлаа.`);
        return null;
      }

      const pageUrls: string[] = Array.isArray(data.econtentPageUrls) ? data.econtentPageUrls : [];
      const newBook: SavedEbook = {
        id: `ebook-econtent-${tb.econtentId}-${Date.now()}`,
        catalogId: tb.id,
        econtentId: tb.econtentId,
        coverUrl: tb.coverUrl,
        title: data.title || tb.title,
        grade: tb.grade,
        subject: tb.subject,
        fileName: `${tb.title}.econtent`,
        mimeType: 'application/econtent-pages',
        sizeBytes: pageUrls.length * 180000,
        totalPages: Number(data.totalPages) || pageUrls.length || 1,
        pages: [],
        econtentPageUrls: pageUrls,
        chapters:
          Array.isArray(data.chapters) && data.chapters.length > 0
            ? data.chapters
            : tb.defaultChapters,
        addedAt: new Date().toISOString(),
      };

      await onSaveEbook(newBook);
      return newBook;
    } catch {
      setUploadError(`${tb.title} номыг татах үед сүлжээний алдаа гарлаа.`);
      return null;
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleBatchDownloadGrade = async () => {
    if (batchStatus || uploadingTarget) return;
    const missingBooks = MINISTRY_TEXTBOOKS.filter(
      (b) => b.grade === selectedGrade && !findSavedForTextbook(b)
    );
    if (missingBooks.length === 0) return;

    setBatchStatus({ done: 0, total: missingBooks.length });
    setUploadError(null);
    let completed = 0;
    for (const tb of missingBooks) {
      await importOfficialTextbook(tb);
      completed += 1;
      setBatchStatus({ done: completed, total: missingBooks.length });
    }
    setBatchStatus(null);
  };

  const uploadLocalFile = async (file: File) => {
    setUploadError(null);
    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
    const isText =
      file.type.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.md');

    if (!isPdf && !isText) {
      setUploadError('PDF, TXT эсвэл MD өргөтгөлтэй сурах бичиг оруулна уу.');
      return;
    }
    if (file.size > MAX_EBOOK_BYTES) {
      setUploadError('Файлын хэмжээ 100 МБ-аас ихгүй байх шаардлагатай.');
      return;
    }

    setUploadingTarget('custom-upload');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('grade', String(uploadGrade));
      formData.append('subject', uploadSubject);

      const res = await fetch('/api/premind/index-ebook', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'И-бүүк хадгалахад алдаа гарлаа.');
        return;
      }

      const pages: string[] = Array.isArray(data.pages) ? data.pages : [];
      const newBook: SavedEbook = {
        id: `ebook-file-${Date.now()}`,
        title: data.title || file.name.replace(/\.[^.]+$/, ''),
        grade: uploadGrade,
        subject: uploadSubject,
        fileName: file.name,
        mimeType: isPdf ? 'application/pdf' : 'text/plain',
        sizeBytes: file.size,
        totalPages: Number(data.totalPages) || pages.length || 1,
        pages,
        textContent: !isPdf ? pages.join('\n\n') : undefined,
        chapters: Array.isArray(data.chapters) ? data.chapters : [],
        addedAt: new Date().toISOString(),
      };

      await onSaveEbook(newBook);
      setExpandedSavedId(newBook.id);
    } catch {
      setUploadError('Ном боловсруулах үед алдаа гарлаа. Файл 100 МБ-аас бага эсэхийг шалгаарай.');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleGenericFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadLocalFile(file);
  };

  const missingInGradeCount = MINISTRY_TEXTBOOKS.filter(
    (b) => b.grade === selectedGrade && !findSavedForTextbook(b)
  ).length;

  const totalAllPages = MINISTRY_TEXTBOOKS.reduce((sum, b) => sum + (b.totalPages || 0), 0);

  return (
    <section id="ebooks" className="py-10 lg:py-14">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 space-y-6">
        {/* Clean Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F] mb-1.5 tabular-nums">
              1–12-р анги · БШУЯ Бүх {MINISTRY_TEXTBOOKS.length} сурах бичиг · {totalAllPages.toLocaleString()} хуудас бэлэн
            </p>
            <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#10202A]">
              Бүх ангийн сурах бичиг унших, татах &amp; хичээл бүтээх
            </h2>
            <p className="mt-1.5 text-sm text-[#4A5F6B] max-w-2xl">
              1–12-р ангийн БШУЯ-ны бүх {MINISTRY_TEXTBOOKS.length} номыг бүрэн татаж холбосон тул
              шууд уншиж, дурын бүлэг болон хуудсаар нь үзүүлэн, флэшкарт, сорил болгоорой.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Clean 2-tab switch */}
            <div className="flex items-center p-1 bg-[#E3ECE9] rounded-xl">
              <button
                type="button"
                onClick={() => setVaultTab('catalog')}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  vaultTab === 'catalog'
                    ? 'bg-white text-[#10202A] shadow-sm'
                    : 'text-[#4A5F6B] hover:text-[#10202A]'
                }`}
              >
                БШУЯ Бүх Ном ({MINISTRY_TEXTBOOKS.length})
              </button>
              <button
                type="button"
                onClick={() => setVaultTab('saved')}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  vaultTab === 'saved'
                    ? 'bg-white text-[#10202A] shadow-sm'
                    : 'text-[#4A5F6B] hover:text-[#10202A]'
                }`}
              >
                Хадгалсан · 100 МБ PDF ({ebooks.length})
              </button>
            </div>

            <a
              href="https://econtent.edu.mn/book"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] hover:border-[#0B8F7F] rounded-xl transition-colors whitespace-nowrap"
            >
              <span>econtent.edu.mn</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#4A5F6B]" />
            </a>
          </div>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="p-4 rounded-2xl border-2 border-[#D03A45] bg-[#F9DADD] text-xs sm:text-sm font-semibold text-[#10202A] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-[#D03A45] shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        {vaultTab === 'catalog' ? (
          <div className="bg-white border border-[#D2DEDA] rounded-3xl p-5 lg:p-7 space-y-6">
            {/* Search & Grade 1-12 Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E3ECE9]">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#4A5F6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Номын нэр эсвэл хичээл хайх (жишээ: Хими, Математик 7)..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm text-[#10202A] bg-[#EDF3F1]/65 border border-[#D2DEDA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B8F7F] focus:bg-white"
                />
              </div>

              {!normalizedQuery && (
                <div className="flex flex-wrap items-center gap-2">
                  {batchStatus ? (
                    <span className="inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold text-[#6B4EE6] bg-[#E6E0FB] rounded-xl tabular-nums">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {batchStatus.done}/{batchStatus.total} номын бүлэг татаж байна...
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={missingInGradeCount === 0 || !!uploadingTarget}
                      onClick={handleBatchDownloadGrade}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] disabled:bg-[#D2DEDA] disabled:text-[#4A5F6B] rounded-xl shadow-[0_3px_0_#462FA8] disabled:shadow-none active:translate-y-[1px] transition-all whitespace-nowrap cursor-pointer tabular-nums"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {missingInGradeCount === 0
                          ? `${selectedGrade}-р ангийн бүх ном хадгалагдсан`
                          : `${selectedGrade}-р ангийн номнуудыг санд хадгалах (${missingInGradeCount})`}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Grade 1-12 Horizontal Selector */}
            {!normalizedQuery && (
              <div className="flex flex-wrap items-center gap-1.5">
                {ALL_GRADES.map((g) => {
                  const active = selectedGrade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onSelectedGradeChange(g)}
                      className={`px-3 py-2 text-xs font-extrabold rounded-xl transition-all whitespace-nowrap cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[#10202A] text-white shadow-[0_3px_0_#000000]'
                          : 'bg-[#EDF3F1] text-[#10202A] hover:bg-[#D5F0EB]'
                      }`}
                    >
                      {g}-р анги
                    </button>
                  );
                })}
              </div>
            )}

            {/* Textbook Grid */}
            {visibleTextbooks.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#4A5F6B]">
                Хайлтад тохирох сурах бичиг олдсонгүй. Өөр нэрээр хайж үзнэ үү.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleTextbooks.map((tb) => {
                  const style = ACCENT_STYLES[tb.accent];
                  const savedBook = findSavedForTextbook(tb);
                  const isDownloading = uploadingTarget === tb.id;
                  const isOpen = openShelfBookId === tb.id;
                  const chapters =
                    savedBook && savedBook.chapters.length > 0
                      ? savedBook.chapters
                      : tb.defaultChapters;
                  const displayPages = savedBook?.totalPages || tb.totalPages || 0;

                  return (
                    <article
                      key={tb.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                        savedBook
                          ? 'border-[#0B8F7F]/60 bg-[#D5F0EB]/20'
                          : 'border-[#D2DEDA] bg-[#EDF3F1]/40 hover:border-[#0B8F7F]/50'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <TextbookCover textbook={tb} />

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="text-[11px] font-bold text-[#4A5F6B] tabular-nums">
                            {tb.grade}-р анги · {tb.subject}
                          </p>
                          <h3 className="text-base font-extrabold text-[#10202A] leading-snug">
                            {tb.title}
                          </h3>
                          <p
                            className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                              savedBook ? 'text-[#168A4F]' : 'text-[#0B8F7F]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {savedBook
                                ? `Бүлэг хадгалагдсан · ${displayPages} хуудас`
                                : `Бүрэн бэлэн · ${displayPages} хуудас`}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (savedBook) {
                                onCreateFromEbook(savedBook);
                              } else {
                                const imported = await importOfficialTextbook(tb);
                                if (imported) {
                                  onCreateFromEbook(imported);
                                } else {
                                  onPickCurriculumTopic(
                                    tb.grade,
                                    tb.subject,
                                    `${tb.title} номын үндсэн сэдвүүд`
                                  );
                                }
                              }
                            }}
                            disabled={isDownloading}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white ${style.bg} ${style.shadow} rounded-xl active:translate-y-[1px] transition-all whitespace-nowrap cursor-pointer`}
                          >
                            {isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Wand2 className="w-3.5 h-3.5" />
                            )}
                            <span>Хичээл бүтээх</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setReaderBook(tb)}
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] hover:border-[#0B8F7F] rounded-xl whitespace-nowrap cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#0B8F7F]" />
                            <span>Унших</span>
                          </button>

                          {!savedBook && (
                            <button
                              type="button"
                              disabled={isDownloading || !!uploadingTarget}
                              onClick={() => importOfficialTextbook(tb)}
                              title="Номыг бүлгүүдтэй нь татаж хадгалах"
                              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-[#6B4EE6] bg-[#E6E0FB]/60 hover:bg-[#E6E0FB] rounded-xl whitespace-nowrap cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Татах</span>
                            </button>
                          )}

                          <button
                            type="button"
                            aria-label={`${tb.title} бүлгүүд`}
                            onClick={() => setOpenShelfBookId(isOpen ? null : tb.id)}
                            className="p-2 text-[#4A5F6B] hover:text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
                          >
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {isOpen && (
                          <ul className="space-y-1.5 pt-2.5 border-t border-[#D2DEDA]">
                            {chapters.map((ch, idx) => (
                              <li
                                key={idx}
                                className="flex items-center justify-between gap-2 bg-white border border-[#D2DEDA] rounded-xl px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#10202A] truncate">
                                    {ch.title}
                                  </p>
                                  {ch.pageRange && (
                                    <p className="text-[10px] font-mono text-[#4A5F6B] tabular-nums">
                                      Хуудас: {ch.pageRange}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    savedBook
                                      ? onCreateFromEbook(savedBook, ch.title, ch.pageRange)
                                      : onPickCurriculumTopic(tb.grade, tb.subject, ch.title)
                                  }
                                  className="px-2.5 py-1 text-[11px] font-bold text-[#0B8F7F] bg-[#D5F0EB] hover:bg-[#0B8F7F] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Сонгох
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Tab 2: Custom <= 100 MB PDF Upload & Saved Books */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-[#D2DEDA] rounded-3xl p-6 space-y-5">
              <div className="flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-[#6B4EE6]" />
                <h3 className="text-lg font-extrabold text-[#10202A]">
                  Өөрийн сурах бичиг / PDF оруулах
                </h3>
              </div>

              <p className="text-xs text-[#4A5F6B] leading-relaxed">
                Багш, сурагчид өөрсдийн татсан сурах бичиг, гарын авлага, тестийн номыг (100 МБ
                хүртэл) оруулж хадгалаад бүлгээр нь хичээл үүсгэнэ.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="eb-grade" className="block text-[11px] font-bold text-[#4A5F6B] mb-1">
                    Номын анги
                  </label>
                  <select
                    id="eb-grade"
                    value={uploadGrade}
                    onChange={(e) => setUploadGrade(Number(e.target.value) as GradeNumber)}
                    className="w-full px-3 py-2 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                  >
                    {ALL_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}-р анги
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="eb-subj" className="block text-[11px] font-bold text-[#4A5F6B] mb-1">
                    Хичээл
                  </label>
                  <select
                    id="eb-subj"
                    value={uploadSubject}
                    onChange={(e) => setUploadSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl"
                  >
                    {SUBJECT_CATALOG.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-[#6B4EE6]/45 bg-[#E6E0FB]/30 hover:bg-[#E6E0FB]/50 transition-colors cursor-pointer text-center">
                {uploadingTarget === 'custom-upload' ? (
                  <>
                    <Loader2 className="w-6 h-6 text-[#6B4EE6] animate-spin" />
                    <span className="text-xs font-bold text-[#10202A]">
                      Сурах бичгийг уншиж, бүлгүүдийг задалж байна...
                    </span>
                  </>
                ) : (
                  <>
                    <FileUp className="w-7 h-7 text-[#6B4EE6]" />
                    <span className="text-sm font-extrabold text-[#10202A]">
                      И-бүүк файл сонгох (PDF · TXT · MD)
                    </span>
                    <span className="text-xs font-semibold text-[#4A5F6B] tabular-nums">
                      Хөтөч дээр хадгалагдана · Дээд хэмжээ 100 МБ
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain"
                  disabled={!!uploadingTarget}
                  onChange={handleGenericFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#D2DEDA] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-extrabold text-[#10202A]">
                  Хадгалсан сурах бичгүүдийн сан
                </h3>
                <span className="font-mono text-xs font-bold text-[#4A5F6B] tabular-nums">
                  {ebooks.length} ном
                </span>
              </div>

              {ebooks.length === 0 ? (
                <div className="py-12 text-center space-y-2 text-sm text-[#4A5F6B]">
                  <BookOpen className="w-8 h-8 text-[#0B8F7F] mx-auto opacity-75" />
                  <p>Одоогоор хадгалсан и-бүүк алга.</p>
                  <p className="text-xs">
                    “БШУЯ Бүх Ном” хэсгээс дурын номоо татах эсвэл зүүн талаас өөрийн PDF оруулна уу.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {ebooks.map((book) => {
                    const isExpanded = expandedSavedId === book.id;
                    const catalogMatch = MINISTRY_TEXTBOOKS.find(
                      (tb) => tb.id === book.catalogId || tb.econtentId === book.econtentId
                    );
                    return (
                      <div
                        key={book.id}
                        className="border border-[#D2DEDA] rounded-2xl p-4 space-y-3 bg-[#EDF3F1]/40"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#4A5F6B] tabular-nums">
                              {book.grade}-р анги · {book.subject} · {book.totalPages} хуудас
                              {book.mimeType === 'application/pdf'
                                ? ` · ${formatBytes(book.sizeBytes)}`
                                : ' · БШУЯ Цахим ном'}
                            </p>
                            <h4 className="text-base font-extrabold text-[#10202A] truncate">
                              {book.title}
                            </h4>
                          </div>
                          <button
                            type="button"
                            aria-label="Ном устгах"
                            onClick={() => onDeleteEbook(book.id)}
                            className="p-1.5 text-[#4A5F6B] hover:text-[#D03A45] rounded-lg cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onCreateFromEbook(book)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#6B4EE6] rounded-xl shadow-[0_2px_0_#462FA8] cursor-pointer"
                          >
                            <Wand2 className="w-3.5 h-3.5" />
                            <span>Энэ номоос бүтээх</span>
                          </button>

                          {catalogMatch && (
                            <button
                              type="button"
                              onClick={() => setReaderBook(catalogMatch)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#0B8F7F]" />
                              <span>Унших</span>
                            </button>
                          )}

                          {book.chapters.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedSavedId(isExpanded ? null : book.id)}
                              className="px-3 py-2 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
                            >
                              {isExpanded
                                ? 'Бүлгүүд хаах'
                                : `${book.chapters.length} бүлэг харах`}
                            </button>
                          )}
                        </div>

                        {isExpanded && book.chapters.length > 0 && (
                          <ul className="space-y-2 pt-2 border-t border-[#D2DEDA]">
                            {book.chapters.map((ch, idx) => (
                              <li
                                key={idx}
                                className="flex items-center justify-between gap-2 bg-white border border-[#D2DEDA] rounded-xl p-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#10202A] truncate">
                                    {ch.title}
                                  </p>
                                  <p className="text-[11px] text-[#4A5F6B] truncate">
                                    {ch.pageRange ? `${ch.pageRange} · ` : ''}
                                    {ch.summary}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onCreateFromEbook(book, ch.title, ch.pageRange)}
                                  className="px-2.5 py-1 text-[11px] font-bold text-[#0B8F7F] bg-[#D5F0EB] hover:bg-[#0B8F7F] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Сонгох
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {readerBook && (
        <EbookReaderModal
          textbook={readerBook}
          savedBook={findSavedForTextbook(readerBook)}
          onClose={() => setReaderBook(null)}
          onSaveEbook={onSaveEbook}
          onGenerateFromPages={(saved, range) => {
            setReaderBook(null);
            onCreateFromEbook(saved, `${range}-р хуудас`, range);
          }}
        />
      )}
    </section>
  );
}
