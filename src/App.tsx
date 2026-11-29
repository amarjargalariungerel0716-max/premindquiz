import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { TopBar, type WorkspaceView } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { HowToUseSection } from './components/HowToUseSection';
import { PricingAndContactSection } from './components/PricingAndContactSection';
import { AuthAndPricingModals } from './components/AuthAndPricingModals';
import { PackLibrary } from './components/PackLibrary';
import { SiteFooter, TeacherStudentSection } from './components/TeacherStudentSection';
import { MINISTRY_TEXTBOOKS } from './data/curriculum6to12';
import { BUILT_IN_PACKS, CREATOR_PRESETS } from './data/premindPacks';
import {
  deleteEbookFromDb,
  getAllSavedEbooks,
  saveEbookToDb,
} from './utils/ebookStorage';
import type {
  GradeLevel,
  GradeNumber,
  RoleMode,
  SavedEbook,
  StudyPack,
  UserProgress,
} from './types/premind';

const LessonCreator = lazy(() =>
  import('./components/LessonCreator').then((m) => ({ default: m.LessonCreator }))
);
const EbookVault = lazy(() =>
  import('./components/EbookVault').then((m) => ({ default: m.EbookVault }))
);
const PackPlayer = lazy(() =>
  import('./components/PackPlayer').then((m) => ({ default: m.PackPlayer }))
);

const CUSTOM_PACKS_KEY = 'premindquiz_custom_packs_v1';
const PROGRESS_KEY = 'premindquiz_progress_v1';

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateString(): string {
  return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
}

function loadInitialProgress(): UserProgress {
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProgress;
      const streak =
        parsed.lastActiveDate === today
          ? parsed.streak
          : parsed.lastActiveDate === yesterday
            ? parsed.streak + 1
            : 1;
      return {
        xp: parsed.xp || 0,
        streak,
        lastActiveDate: today,
        masteredCards: parsed.masteredCards || {},
        packStars: parsed.packStars || {},
      };
    }
  } catch {
    // Fallback to fresh progress
  }
  return {
    xp: 0,
    streak: 1,
    lastActiveDate: today,
    masteredCards: {},
    packStars: {},
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('home');
  const [roleMode, setRoleMode] = useState<RoleMode>('student');
  const [topic, setTopic] = useState<string>(CREATOR_PRESETS[0].topic);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('Дурын сэдэв');
  const [subject, setSubject] = useState<string>('Дурын сэдэв');
  const [selectedEbookId, setSelectedEbookId] = useState<string | null>(null);
  const [selectedPageRange, setSelectedPageRange] = useState<string>('');
  const [selectedVaultGrade, setSelectedVaultGrade] = useState<GradeNumber>(9);
  const [autoGenerateNonce, setAutoGenerateNonce] = useState<number>(0);
  const [ebooks, setEbooks] = useState<SavedEbook[]>([]);

  const [customPacks, setCustomPacks] = useState<StudyPack[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PACKS_KEY);
      return raw ? (JSON.parse(raw) as StudyPack[]) : [];
    } catch {
      return [];
    }
  });
  const [progress, setProgress] = useState<UserProgress>(loadInitialProgress);

  const allPacks = [...customPacks, ...BUILT_IN_PACKS];
  const [activePackId, setActivePackId] = useState<string>(allPacks[0].id);
  const activePack = allPacks.find((p) => p.id === activePackId) || BUILT_IN_PACKS[0];

  const topicInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    getAllSavedEbooks().then(setEbooks);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PACKS_KEY, JSON.stringify(customPacks.slice(0, 20)));
    } catch {
      // Ignore storage quota issues
    }
  }, [customPacks]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  const switchView = (view: WorkspaceView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreator = () => {
    setActiveView('creator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => topicInputRef.current?.focus(), 250);
  };

  const handleQuickCreateTopic = (chosenTopic: string) => {
    setGradeLevel('Дурын сэдэв');
    setSubject('Дурын сэдэв');
    setSelectedEbookId(null);
    setSelectedPageRange('');
    setTopic(chosenTopic);
    setAutoGenerateNonce((n) => n + 1);
    setActiveView('creator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePackGenerated = (pack: StudyPack) => {
    setCustomPacks((prev) => [pack, ...prev]);
    setActivePackId(pack.id);
    switchView('player');
  };

  const handleSelectPack = (pack: StudyPack) => {
    setActivePackId(pack.id);
    switchView('player');
  };

  const handleDeletePack = (packId: string) => {
    setCustomPacks((prev) => prev.filter((p) => p.id !== packId));
    if (activePackId === packId) {
      setActivePackId(BUILT_IN_PACKS[0].id);
    }
  };

  const handleSaveEbook = async (book: SavedEbook) => {
    const existingForSlot = book.catalogId
      ? ebooks.find((b) => b.catalogId === book.catalogId)
      : undefined;
    if (existingForSlot) {
      await deleteEbookFromDb(existingForSlot.id);
    }
    await saveEbookToDb(book);
    setEbooks((prev) => [
      book,
      ...prev.filter((b) => (book.catalogId ? b.catalogId !== book.catalogId : true)),
    ]);
  };

  const handleDeleteEbook = async (id: string) => {
    await deleteEbookFromDb(id);
    setEbooks((prev) => prev.filter((b) => b.id !== id));
    if (selectedEbookId === id) {
      setSelectedEbookId(null);
      setSelectedPageRange('');
    }
  };

  const handlePickCurriculumTopic = (grade: GradeNumber, subj: string, chosenTopic: string) => {
    setGradeLevel(`${grade}-р анги` as GradeLevel);
    setSubject(subj);
    setSelectedEbookId(null);
    setSelectedPageRange('');
    setTopic(`${grade}-р анги ${subj}: ${chosenTopic}`);
    openCreator();
  };

  const handleCreateFromEbook = (
    book: SavedEbook,
    chapterTitle?: string,
    pageRange?: string
  ) => {
    setGradeLevel(`${book.grade}-р анги` as GradeLevel);
    setSubject(book.subject);
    setSelectedEbookId(book.id);
    setSelectedPageRange(pageRange ? pageRange.replace(/[^0-9–-]/g, '') : '');
    setTopic(
      chapterTitle
        ? `Хадгалсан "${book.title}" сурах бичгийн "${chapterTitle}" хэсэг дээр үндэслэсэн хичээл, флэшкарт болон сорил.`
        : `Хадгалсан "${book.title}" сурах бичгийн гол агуулгаар үзүүлэн, флэшкарт болон сорил.`
    );
    openCreator();
  };

  const handleMasterCard = (packId: string, cardId: string) => {
    const key = `${packId}:${cardId}`;
    setProgress((prev) => {
      if (prev.masteredCards[key]) return prev;
      return {
        ...prev,
        xp: prev.xp + 3,
        masteredCards: { ...prev.masteredCards, [key]: true },
      };
    });
  };

  const handleQuizComplete = (packId: string, stars: number, earnedXp: number) => {
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + earnedXp,
      packStars: {
        ...prev.packStars,
        [packId]: Math.max(prev.packStars[packId] || 0, stars),
      },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EDF3F1] text-[#10202A]">
      <TopBar
        activeView={activeView}
        onSelectView={switchView}
        onCreateNew={openCreator}
      />

      <main className="flex-1">
        <Suspense
          fallback={
            <div role="status" className="py-24 text-center text-sm font-bold text-[#4A5F6B]">
              Ачаалж байна…
            </div>
          }
        >
        {activeView === 'home' && (
          <>
            <HeroSection
              totalBooksCount={MINISTRY_TEXTBOOKS.length}
              onStartCreator={openCreator}
              onQuickCreateTopic={handleQuickCreateTopic}
              onJumpToEbooks={() => switchView('books')}
              onJumpToPlayer={() => switchView('player')}
              onPickGrade={(g) => {
                setSelectedVaultGrade(g);
                switchView('books');
              }}
            />

            <HowToUseSection
              totalBooksCount={MINISTRY_TEXTBOOKS.length}
              onNavigate={switchView}
              onStartCreator={openCreator}
            />

            <PackLibrary
              packs={allPacks}
              activePackId={activePack.id}
              progress={progress}
              onSelectPack={handleSelectPack}
              onDeletePack={handleDeletePack}
            />

            <TeacherStudentSection
              onSelectRoleAndCreate={(role) => {
                setRoleMode(role);
                openCreator();
              }}
            />

            <PricingAndContactSection />
          </>
        )}

        {activeView === 'books' && (
          <EbookVault
            selectedGrade={selectedVaultGrade}
            onSelectedGradeChange={setSelectedVaultGrade}
            ebooks={ebooks}
            onSaveEbook={handleSaveEbook}
            onDeleteEbook={handleDeleteEbook}
            onPickCurriculumTopic={handlePickCurriculumTopic}
            onCreateFromEbook={handleCreateFromEbook}
          />
        )}

        {activeView === 'creator' && (
          <LessonCreator
            roleMode={roleMode}
            onRoleModeChange={setRoleMode}
            topic={topic}
            onTopicChange={setTopic}
            gradeLevel={gradeLevel}
            onGradeLevelChange={setGradeLevel}
            subject={subject}
            onSubjectChange={setSubject}
            ebooks={ebooks}
            selectedEbookId={selectedEbookId}
            onSelectEbookId={setSelectedEbookId}
            selectedPageRange={selectedPageRange}
            onSelectPageRange={setSelectedPageRange}
            autoGenerateNonce={autoGenerateNonce}
            onJumpToBooks={() => switchView('books')}
            onPackGenerated={handlePackGenerated}
            topicInputRef={topicInputRef}
          />
        )}

        {activeView === 'player' && (
          <>
            <PackPlayer
              pack={activePack}
              roleMode={roleMode}
              onRoleModeChange={setRoleMode}
              progress={progress}
              onMasterCard={handleMasterCard}
              onQuizComplete={handleQuizComplete}
            />

            <PackLibrary
              packs={allPacks}
              activePackId={activePack.id}
              progress={progress}
              onSelectPack={handleSelectPack}
              onDeletePack={handleDeletePack}
            />
          </>
        )}
        </Suspense>
      </main>

      <SiteFooter onSelectView={switchView} />
      <AuthAndPricingModals />
    </div>
  );
}
