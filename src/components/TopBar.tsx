import { useState } from 'react';
import { CreditCard, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PreMindBuddy } from './CuteMascots';

export type WorkspaceView = 'home' | 'books' | 'creator' | 'player';

interface TopBarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  onCreateNew: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string }> = [
  { id: 'home', label: 'Нүүр ба Заавар' },
  { id: 'books', label: 'Номын сан (185)' },
  { id: 'creator', label: 'Шинэ бүтээл' },
  { id: 'player', label: 'Миний хичээл' },
];

export function TopBar({ activeView, onSelectView, onCreateNew }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    firebaseUser,
    account,
    authReady,
    remainingCredits,
    isAdmin,
    adminPendingPayments,
    setPricingModalOpen,
    setAdminModalOpen,
    setAuthModalOpen,
    setUnlockingPack,
    logout,
  } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#EDF3F1]/95 backdrop-blur-sm border-b border-[#D2DEDA]">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand with cute mini mascot */}
        <button
          type="button"
          onClick={() => onSelectView('home')}
          className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-[#10202A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4EE6] rounded-sm cursor-pointer"
        >
          <PreMindBuddy mood="mini" className="w-8 h-8" />
          <span>PreMindQuiz</span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav aria-label="Үндсэн цэс" className="hidden md:flex items-center gap-6 h-full">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`h-full inline-flex items-center text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  isActive
                    ? 'border-[#0B8F7F] text-[#10202A] font-extrabold'
                    : 'border-transparent text-[#4A5F6B] font-semibold hover:text-[#10202A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth / Credit status + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] rounded-xl whitespace-nowrap cursor-pointer tabular-nums"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Админ ({adminPendingPayments.length})</span>
            </button>
          )}

          {authReady && (!firebaseUser || !account) && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex items-center px-3 py-2 text-xs font-extrabold text-[#10202A] bg-white border border-[#D2DEDA] hover:border-[#0B8F7F] rounded-xl whitespace-nowrap cursor-pointer"
            >
              Нэвтрэлт засах
            </button>
          )}

          {firebaseUser && (
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setUnlockingPack(null);
                  setPricingModalOpen(true);
                }}
                title="Төлбөрийн багц болон дансны мэдээлэл"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold text-[#10202A] bg-[#FFF8E7] border border-[#F2CE74] hover:bg-[#FFD166] rounded-xl whitespace-nowrap cursor-pointer tabular-nums"
              >
                <CreditCard className="w-3.5 h-3.5 text-[#E8562A]" />
                <span>{remainingCredits} эрх</span>
              </button>
              <button
                type="button"
                aria-label="Гарах"
                title="Зочин горимоос гарах"
                onClick={() => logout()}
                className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white border border-[#D2DEDA] hover:border-[#D03A45] text-[#4A5F6B] hover:text-[#D03A45] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onCreateNew}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-extrabold text-white bg-[#0B8F7F] hover:bg-[#09786A] rounded-xl shadow-[0_3px_0_#075E54] active:translate-y-[2px] active:shadow-[0_1px_0_#075E54] transition-all duration-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            + Бүтээл хийх
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Цэс хаах' : 'Цэс нээх'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#D2DEDA] bg-white px-6 py-4 space-y-3">
          <nav className="flex flex-col gap-2 text-sm font-semibold">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  setMobileOpen(false);
                }}
                className={`text-left py-2 px-2 rounded-lg cursor-pointer ${
                  activeView === item.id
                    ? 'text-[#0B8F7F] font-extrabold bg-[#D5F0EB]/40'
                    : 'text-[#10202A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E3ECE9]">
            {authReady && (!firebaseUser || !account) && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full py-2.5 px-3 text-xs font-extrabold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
              >
                Нэвтрэлт засах
              </button>
            )}

            {firebaseUser && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setPricingModalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 text-xs font-extrabold text-[#10202A] bg-[#FFF8E7] border border-[#F2CE74] rounded-xl cursor-pointer tabular-nums"
                >
                  Үлдсэн эрх: {remainingCredits} · Цэнэглэх
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="py-2.5 px-3 text-xs font-bold text-[#D03A45] bg-[#F9DADD] rounded-xl cursor-pointer"
                >
                  Гарах
                </button>
              </>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAdminModalOpen(true);
                }}
                className="w-full py-2.5 px-3 text-xs font-extrabold text-white bg-[#6B4EE6] rounded-xl cursor-pointer tabular-nums"
              >
                Админ · Төлбөр шалгах ({adminPendingPayments.length})
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onCreateNew();
            }}
            className="w-full py-2.5 px-4 text-sm font-bold text-white bg-[#0B8F7F] rounded-xl shadow-[0_3px_0_#075E54] cursor-pointer"
          >
            + Бүтээл хийх
          </button>
        </div>
      )}
    </header>
  );
}
