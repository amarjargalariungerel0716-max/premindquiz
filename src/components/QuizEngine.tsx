import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flame, Heart, RotateCcw, Star, Trophy, XCircle } from 'lucide-react';
import type { QuizQuestion, RoleMode } from '../types/premind';
import { playCorrectSound, playVictorySound, playWrongSound } from '../utils/soundEffects';

interface QuizEngineProps {
  questions: QuizQuestion[];
  roleMode: RoleMode;
  onComplete: (stars: number, earnedXp: number) => void;
  onGoToStudy: () => void;
}

interface PreparedQuestion {
  original: QuizQuestion;
  isReview: boolean;
  mcOptions?: string[];
  correctMcIndex?: number;
  ordShuffled?: string[];
  matchLeftIndices?: number[];
  matchRightLabels?: string[];
}

const CHEER_PHRASES = ['Яг зөв!', 'Гайхалтай!', 'Онолоо!', 'Супер!', 'Төгс!'];

const CONFETTI_BITS = [
  { x: -130, y: -70, color: '#0B8F7F', delay: 0.05 },
  { x: -90, y: -95, color: '#FFD166', delay: 0.09 },
  { x: -40, y: -110, color: '#6B4EE6', delay: 0.04 },
  { x: 30, y: -105, color: '#E8562A', delay: 0.08 },
  { x: 85, y: -90, color: '#0B8F7F', delay: 0.06 },
  { x: 130, y: -65, color: '#FFD166', delay: 0.1 },
  { x: -110, y: -30, color: '#E8562A', delay: 0.12 },
  { x: 115, y: -25, color: '#6B4EE6', delay: 0.11 },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prepareQuestion(q: QuizQuestion, isReview = false): PreparedQuestion {
  if (q.type === 'mc') {
    const opts = shuffleArray([q.answer, ...q.distractors]);
    return {
      original: q,
      isReview,
      mcOptions: opts,
      correctMcIndex: opts.indexOf(q.answer),
    };
  }
  if (q.type === 'ord') {
    let shuffled = shuffleArray(q.orderedItems);
    if (shuffled.join('|') === q.orderedItems.join('|')) {
      shuffled = q.orderedItems.slice().reverse();
    }
    return { original: q, isReview, ordShuffled: shuffled };
  }
  if (q.type === 'mt') {
    return {
      original: q,
      isReview,
      matchLeftIndices: shuffleArray(q.pairs.map((_, idx) => idx)),
      matchRightLabels: shuffleArray(q.pairs.map((p) => p.right)),
    };
  }
  return { original: q, isReview };
}

export function QuizEngine({ questions, roleMode, onComplete, onGoToStudy }: QuizEngineProps) {
  const initialQueue = useMemo(() => questions.map((q) => prepareQuestion(q, false)), [questions]);

  const [queue, setQueue] = useState<PreparedQuestion[]>(initialQueue);
  const [index, setIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; cheer?: string } | null>(null);
  const [finished, setFinished] = useState<'won' | 'dead' | null>(null);
  const [showTeacherKey, setShowTeacherKey] = useState(false);

  // Per-question interaction states
  const [pickedChoice, setPickedChoice] = useState<number | null>(null);
  const [numInput, setNumInput] = useState('');
  const [ordPicks, setOrdPicks] = useState<number[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<number[]>([]);
  const [matchMissCount, setMatchMissCount] = useState(0);
  const [shakeRight, setShakeRight] = useState<string | null>(null);

  const resetInteractionState = () => {
    setFeedback(null);
    setPickedChoice(null);
    setNumInput('');
    setOrdPicks([]);
    setSelectedLeft(null);
    setMatchedLefts([]);
    setMatchMissCount(0);
  };

  const restartQuiz = () => {
    setQueue(questions.map((q) => prepareQuestion(q, false)));
    setIndex(0);
    setHearts(3);
    setCombo(0);
    setBestCombo(0);
    setFirstTryCorrect(0);
    setXpEarned(0);
    setFinished(null);
    resetInteractionState();
  };

  const current = queue[index];

  const recordOutcome = (ok: boolean) => {
    if (feedback) return;
    if (ok) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      playCorrectSound(nextCombo);
      if (!current.isReview) {
        const comboBonus = nextCombo >= 3 ? 5 : 0;
        setFirstTryCorrect((c) => c + 1);
        setXpEarned((x) => x + 10 + comboBonus);
      }
      const cheer = CHEER_PHRASES[(index + nextCombo) % CHEER_PHRASES.length];
      setFeedback({ ok: true, cheer });
    } else {
      setCombo(0);
      playWrongSound();
      setHearts((h) => h - 1);
      if (!current.isReview) {
        setQueue((prev) => [...prev, prepareQuestion(current.original, true)]);
      }
      setFeedback({ ok: false });
    }
  };

  const handleContinue = () => {
    if (hearts <= 0) {
      setFinished('dead');
      return;
    }
    const nextIdx = index + 1;
    if (nextIdx >= queue.length) {
      const stars = hearts >= 3 ? 3 : hearts === 2 ? 2 : 1;
      const bonus = 20 + stars * 10;
      const totalXp = xpEarned + bonus;
      setXpEarned(totalXp);
      setFinished('won');
      playVictorySound();
      onComplete(stars, totalXp);
      return;
    }
    setIndex(nextIdx);
    resetInteractionState();
  };

  if (showTeacherKey && roleMode === 'teacher') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#10202A]">
            Багшийн хариултын түлхүүр ({questions.length} асуулт)
          </h3>
          <button
            type="button"
            onClick={() => setShowTeacherKey(false)}
            className="px-3 py-1.5 text-xs font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-lg cursor-pointer"
          >
            Тоглуулагч руу буцах
          </button>
        </div>
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="bg-white border border-[#D2DEDA] rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-mono text-[#4A5F6B] uppercase">
                {idx + 1}. {q.type === 'mc' && 'Олон сонголт'}
                {q.type === 'tf' && 'Үнэн / Худал'}
                {q.type === 'num' && 'Тоон хариу'}
                {q.type === 'ord' && 'Дараалал'}
                {q.type === 'mt' && 'Тохируулах'}
              </p>
              <p className="text-sm font-bold text-[#10202A]">{q.prompt}</p>
              <p className="text-xs font-bold text-[#168A4F]">
                Зөв хариу:{' '}
                {q.type === 'mc' && q.answer}
                {q.type === 'tf' && (q.answerBoolean ? 'Үнэн' : 'Худал')}
                {q.type === 'num' && `${q.answerNumber}${q.unit ? ' ' + q.unit : ''}`}
                {q.type === 'ord' && q.orderedItems.join(' → ')}
                {q.type === 'mt' && q.pairs.map((p) => `${p.left} = ${p.right}`).join(' · ')}
              </p>
              <p className="text-xs text-[#4A5F6B]">{q.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (finished === 'dead') {
    return (
      <div className="bg-white border border-[#D2DEDA] rounded-2xl p-8 text-center space-y-5">
        <Heart className="w-12 h-12 text-[#D03A45] mx-auto fill-[#D03A45]" />
        <div className="space-y-1.5">
          <h3 className="text-2xl font-extrabold text-[#10202A]">Зүрх дууслаа</h3>
          <p className="text-sm text-[#4A5F6B] max-w-md mx-auto">
            Үзүүлэн болон флэшкартаа дахин харчихаад буцаж ирээд сорилоо өгвөл илүү амархан давна.
          </p>
        </div>
        <p className="font-mono text-sm font-bold text-[#10202A] tabular-nums">
          Анхны оролдлогоор зөв: {firstTryCorrect} / {questions.length}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={restartQuiz}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B8F7F] rounded-xl shadow-[0_3px_0_#075E54] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Дахин оролдох</span>
          </button>
          <button
            type="button"
            onClick={onGoToStudy}
            className="px-5 py-2.5 text-sm font-bold text-[#10202A] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
          >
            Флэшкарт давтах
          </button>
        </div>
      </div>
    );
  }

  if (finished === 'won') {
    const stars = hearts >= 3 ? 3 : hearts === 2 ? 2 : 1;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white border border-[#D2DEDA] rounded-2xl p-8 text-center space-y-5"
      >
        {/* Animated celebration particles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
          {CONFETTI_BITS.map((bit, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
              animate={{ opacity: 0, x: bit.x, y: bit.y, scale: 1.2, rotate: i * 45 }}
              transition={{ duration: 0.9, delay: bit.delay, ease: 'easeOut' }}
              style={{ backgroundColor: bit.color }}
              className="absolute w-3 h-3 rounded-sm"
            />
          ))}
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-2">
          {[1, 2, 3].map((s) => (
            <motion.div
              key={s}
              initial={{ scale: 0.3, rotate: -18, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ delay: s * 0.1, type: 'spring', stiffness: 260, damping: 16 }}
            >
              <Star
                className={`w-12 h-12 ${
                  s <= stars ? 'text-[#C98A00] fill-[#FFD166]' : 'text-[#D2DEDA]'
                }`}
              />
            </motion.div>
          ))}
        </div>
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F]">
            <Trophy className="w-4 h-4" />
            <span>Тэмцээний үр дүн</span>
          </div>
          <h3 className="text-2xl font-extrabold text-[#10202A]">
            {stars === 3 ? 'Төгс гүйцэтгэл!' : stars === 2 ? 'Маш сайн!' : 'Амжилттай дуусгалаа!'}
          </h3>
          <p className="text-sm text-[#4A5F6B]">Та энэ хичээлийн шалгах сорилыг амжилттай давлаа.</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-sm font-bold tabular-nums">
          <span className="px-3.5 py-2 rounded-xl bg-[#D5F0EB] text-[#0B8F7F]">+{xpEarned} XP</span>
          <span className="px-3.5 py-2 rounded-xl bg-[#E3ECE9] text-[#10202A]">
            {firstTryCorrect}/{questions.length} анхны зөв
          </span>
          {bestCombo >= 2 && (
            <span className="px-3.5 py-2 rounded-xl bg-[#F8E8BE] text-[#855B00]">
              {bestCombo}x дээд дараалал
            </span>
          )}
          <span className="px-3.5 py-2 rounded-xl bg-[#F9DADD] text-[#D03A45]">
            {hearts}/3 зүрх
          </span>
        </div>
        <button
          type="button"
          onClick={restartQuiz}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B8F7F] rounded-xl shadow-[0_3px_0_#075E54] active:translate-y-[2px] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Дахин тоглох</span>
        </button>
      </motion.div>
    );
  }

  if (!current) return null;
  const q = current.original;

  return (
    <div className="space-y-4">
      {/* Top Quiz Meter */}
      <div className="flex items-center gap-4">
        <div className="flex-1 h-3 bg-[#E3ECE9] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0B8F7F] transition-all duration-300"
            style={{ width: `${Math.min(100, (index / queue.length) * 100)}%` }}
          />
        </div>

        <span className="font-mono text-xs font-bold text-[#4A5F6B] tabular-nums whitespace-nowrap">
          {index + 1} / {queue.length}
        </span>

        {combo >= 2 && (
          <motion.span
            key={combo}
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-[#E8562A] bg-[#FBDDD2] px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5 fill-[#E8562A]" />
            <span>{combo}x</span>
          </motion.span>
        )}

        <div className="flex items-center gap-1" aria-label={`Үлдсэн зүрх ${hearts}`}>
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-5 h-5 transition-transform ${
                i < hearts ? 'text-[#D03A45] fill-[#D03A45]' : 'text-[#D2DEDA]'
              }`}
            />
          ))}
        </div>

        {roleMode === 'teacher' && (
          <button
            type="button"
            onClick={() => setShowTeacherKey(true)}
            className="px-2.5 py-1 text-xs font-bold text-[#6B4EE6] bg-[#E6E0FB] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Хариултын түлхүүр
          </button>
        )}
      </div>

      {/* Question Card */}
      <div className="bg-white border border-[#D2DEDA] rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#4A5F6B]">
          <span>
            {q.type === 'mc' && 'Олон сонголт'}
            {q.type === 'tf' && 'Үнэн эсвэл Худал'}
            {q.type === 'num' && 'Тоон хариу'}
            {q.type === 'ord' && 'Зөв дараалал'}
            {q.type === 'mt' && 'Хосоор тохируулах'}
            {current.isReview && ' · Алдсан асуултын давтлага'}
          </span>
        </div>

        <h3 className="text-lg lg:text-xl font-bold text-[#10202A] leading-snug">{q.prompt}</h3>

        {/* Type: MC */}
        {q.type === 'mc' && current.mcOptions && (
          <div className="grid gap-2.5">
            {current.mcOptions.map((opt, idx) => {
              let cls = 'border-[#D2DEDA] bg-white hover:border-[#6B4EE6] shadow-[0_3px_0_#D2DEDA]';
              if (feedback) {
                if (idx === current.correctMcIndex) {
                  cls = 'border-[#168A4F] bg-[#D6F2E2] shadow-[0_3px_0_#168A4F]';
                } else if (idx === pickedChoice) {
                  cls = 'border-[#D03A45] bg-[#F9DADD] shadow-[0_3px_0_#D03A45]';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!!feedback}
                  onClick={() => {
                    setPickedChoice(idx);
                    recordOutcome(idx === current.correctMcIndex);
                  }}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border-2 text-sm font-semibold text-[#10202A] transition-all cursor-pointer ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {/* Type: TF */}
        {q.type === 'tf' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Үнэн', value: true, idx: 0 },
              { label: 'Худал', value: false, idx: 1 },
            ].map((item) => {
              const isCorrect = item.value === q.answerBoolean;
              let cls = 'border-[#D2DEDA] bg-white hover:border-[#6B4EE6] shadow-[0_3px_0_#D2DEDA]';
              if (feedback) {
                if (isCorrect) {
                  cls = 'border-[#168A4F] bg-[#D6F2E2] shadow-[0_3px_0_#168A4F]';
                } else if (pickedChoice === item.idx) {
                  cls = 'border-[#D03A45] bg-[#F9DADD] shadow-[0_3px_0_#D03A45]';
                }
              }
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled={!!feedback}
                  onClick={() => {
                    setPickedChoice(item.idx);
                    recordOutcome(isCorrect);
                  }}
                  className={`px-4 py-4 rounded-xl border-2 text-base font-bold text-[#10202A] transition-all cursor-pointer ${cls}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Type: NUM */}
        {q.type === 'num' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (feedback) return;
              const parsed = parseFloat(numInput.replace(',', '.').trim());
              if (Number.isNaN(parsed)) return;
              const ok = Math.abs(parsed - q.answerNumber) <= (q.tolerance ?? 1e-6);
              recordOutcome(ok);
            }}
            className="space-y-3"
          >
            <div className="flex items-center gap-3">
              <input
                type="text"
                inputMode="decimal"
                disabled={!!feedback}
                value={numInput}
                onChange={(e) => setNumInput(e.target.value)}
                placeholder="Тоон хариу оруулах"
                className="flex-1 px-4 py-3 font-mono text-lg font-bold text-[#10202A] border-2 border-[#D2DEDA] rounded-xl focus:outline-none focus:border-[#6B4EE6]"
              />
              {q.unit && (
                <span className="text-sm font-bold text-[#4A5F6B] shrink-0">{q.unit}</span>
              )}
            </div>
            {!feedback && (
              <button
                type="submit"
                disabled={!numInput.trim()}
                className="px-5 py-2.5 text-sm font-bold text-white bg-[#0B8F7F] disabled:bg-[#D2DEDA] rounded-xl shadow-[0_3px_0_#075E54] disabled:shadow-none cursor-pointer"
              >
                Шалгах
              </button>
            )}
          </form>
        )}

        {/* Type: ORD */}
        {q.type === 'ord' && current.ordShuffled && (
          <div className="space-y-4">
            <div className="min-h-[54px] p-3 rounded-xl border-2 border-dashed border-[#D2DEDA] flex flex-wrap gap-2 items-center">
              {ordPicks.length === 0 ? (
                <span className="text-xs font-semibold text-[#4A5F6B]">
                  Доорх хэсгүүдийг зөв дарааллаар нь дарж өрнө үү
                </span>
              ) : (
                ordPicks.map((i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 rounded-lg border-2 border-[#6B4EE6] bg-[#E6E0FB] text-xs font-bold text-[#10202A]"
                  >
                    {current.ordShuffled![i]}
                  </span>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {current.ordShuffled.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={!!feedback || ordPicks.includes(idx)}
                  onClick={() => setOrdPicks((prev) => [...prev, idx])}
                  className="px-3.5 py-2 rounded-xl border-2 border-[#D2DEDA] bg-white text-xs font-bold text-[#10202A] shadow-[0_3px_0_#D2DEDA] disabled:opacity-35 cursor-pointer"
                >
                  {item}
                </button>
              ))}
            </div>

            {!feedback && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={ordPicks.length < current.ordShuffled.length}
                  onClick={() => {
                    const userSeq = ordPicks.map((i) => current.ordShuffled![i]).join('|');
                    const correctSeq = q.orderedItems.join('|');
                    recordOutcome(userSeq === correctSeq);
                  }}
                  className="px-5 py-2.5 text-sm font-bold text-white bg-[#0B8F7F] disabled:bg-[#D2DEDA] rounded-xl shadow-[0_3px_0_#075E54] disabled:shadow-none cursor-pointer"
                >
                  Шалгах
                </button>
                <button
                  type="button"
                  onClick={() => setOrdPicks([])}
                  className="px-4 py-2.5 text-sm font-bold text-[#4A5F6B] bg-white border border-[#D2DEDA] rounded-xl cursor-pointer"
                >
                  Цэвэрлэх
                </button>
              </div>
            )}
          </div>
        )}

        {/* Type: MT */}
        {q.type === 'mt' && current.matchLeftIndices && current.matchRightLabels && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                {current.matchLeftIndices.map((pairIdx) => {
                  const isDone = matchedLefts.includes(pairIdx);
                  const isSel = selectedLeft === pairIdx;
                  return (
                    <button
                      key={pairIdx}
                      type="button"
                      disabled={isDone || !!feedback}
                      onClick={() => setSelectedLeft(pairIdx)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        isDone
                          ? 'border-[#168A4F] bg-[#D6F2E2] opacity-70'
                          : isSel
                            ? 'border-[#6B4EE6] bg-[#E6E0FB]'
                            : 'border-[#D2DEDA] bg-white hover:border-[#6B4EE6]'
                      }`}
                    >
                      {q.pairs[pairIdx].left}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                {current.matchRightLabels.map((rightLabel) => {
                  const isMatchedRight = matchedLefts.some(
                    (idx) => q.pairs[idx].right === rightLabel
                  );
                  const isShaking = shakeRight === rightLabel;
                  return (
                    <button
                      key={rightLabel}
                      type="button"
                      disabled={isMatchedRight || !!feedback}
                      onClick={() => {
                        if (selectedLeft === null) return;
                        if (q.pairs[selectedLeft].right === rightLabel) {
                          const nextMatched = [...matchedLefts, selectedLeft];
                          setMatchedLefts(nextMatched);
                          setSelectedLeft(null);
                          if (nextMatched.length === q.pairs.length) {
                            recordOutcome(matchMissCount === 0);
                          }
                        } else {
                          setMatchMissCount((c) => c + 1);
                          setShakeRight(rightLabel);
                          setTimeout(() => setShakeRight(null), 360);
                        }
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        isMatchedRight
                          ? 'border-[#168A4F] bg-[#D6F2E2] opacity-70'
                          : isShaking
                            ? 'border-[#D03A45] bg-[#F9DADD] animate-pmq-shake'
                            : 'border-[#D2DEDA] bg-white hover:border-[#6B4EE6]'
                      }`}
                    >
                      {rightLabel}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-[#4A5F6B]">
              Зүүн баганаас нэгийг сонгоод баруун баганаас тохирохыг дарна уу.
            </p>
          </div>
        )}

        {/* Instant Feedback Panel */}
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`p-4 rounded-xl border-2 space-y-3 ${
              feedback.ok
                ? 'border-[#168A4F] bg-[#D6F2E2]'
                : 'border-[#D03A45] bg-[#F9DADD]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {feedback.ok ? (
                  <CheckCircle2 className="w-5 h-5 text-[#168A4F]" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#D03A45]" />
                )}
                <span
                  className={`text-base font-extrabold ${
                    feedback.ok ? 'text-[#168A4F]' : 'text-[#D03A45]'
                  }`}
                >
                  {feedback.ok ? feedback.cheer || 'Зөв!' : 'Дахиад бодоод үзээрэй'}
                </span>
              </div>
              {feedback.ok && combo >= 2 && (
                <span className="font-mono text-xs font-extrabold text-[#168A4F] tabular-nums">
                  {combo} дарааллаа!
                </span>
              )}
            </div>

            {!feedback.ok && q.type === 'mc' && (
              <p className="text-xs font-bold text-[#10202A]">Зөв хариу: {q.answer}</p>
            )}
            {!feedback.ok && q.type === 'num' && (
              <p className="text-xs font-bold text-[#10202A]">
                Зөв хариу: {q.answerNumber} {q.unit}
              </p>
            )}
            {!feedback.ok && q.type === 'ord' && (
              <p className="text-xs font-bold text-[#10202A]">
                Зөв дараалал: {q.orderedItems.join(' → ')}
              </p>
            )}

            <p className="text-sm text-[#10202A] leading-relaxed">{q.explanation}</p>

            <button
              type="button"
              onClick={handleContinue}
              className="px-5 py-2.5 text-sm font-bold text-white bg-[#10202A] hover:bg-[#1E3340] rounded-xl cursor-pointer"
            >
              Үргэлжлүүлэх
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
