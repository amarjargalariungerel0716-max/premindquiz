import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, Play } from 'lucide-react';

const ELEMENT_NAMES = [
  'Устөрөгч',
  'Гели',
  'Лити',
  'Берилли',
  'Бор',
  'Нүүрстөрөгч',
  'Азот',
  'Хүчилтөрөгч',
  'Фтор',
  'Неон',
  'Натри',
  'Магни',
  'Хөнгөнцагаан',
  'Цахиур',
  'Фосфор',
  'Хүхэр',
  'Хлор',
  'Аргон',
  'Кали',
  'Кальци',
];

const ELEMENT_SYMBOLS = [
  'H',
  'He',
  'Li',
  'Be',
  'B',
  'C',
  'N',
  'O',
  'F',
  'Ne',
  'Na',
  'Mg',
  'Al',
  'Si',
  'P',
  'S',
  'Cl',
  'Ar',
  'K',
  'Ca',
];

const DEFAULT_NEUTRONS = [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20];
const GROUP_LABELS = ['IA', 'IIA', 'IIIA', 'IVA', 'VA', 'VIA', 'VIIA', 'VIIIA'];

function getShells(protons: number): number[] {
  const result: number[] = [];
  let remaining = protons;
  for (const capacity of [2, 8, 8, 8]) {
    if (remaining <= 0) break;
    const count = Math.min(capacity, remaining);
    result.push(count);
    remaining -= count;
  }
  return result;
}

interface Particle {
  x: number;
  y: number;
  angle: number;
  side: 0 | 1;
  hot: number;
}

export function ChemistryLab() {
  const [labTab, setLabTab] = useState<'atom' | 'gas'>('atom');

  // Atom builder state
  const [protons, setProtons] = useState(11);
  const [neutrons, setNeutrons] = useState(12);

  // Gas lab state
  const [gasMode, setGasMode] = useState<'pressure' | 'diffusion'>('pressure');
  const [temperature, setTemperature] = useState(300);
  const [volume, setVolume] = useState(100);
  const [redMass, setRedMass] = useState(1);
  const [wallOpen, setWallOpen] = useState(false);
  const [readout, setReadout] = useState({ a: '0', b: '0', c: '0' });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<{
    particles: Particle[];
    hits: number[];
    lastTime: number;
    width: number;
  }>({
    particles: [],
    hits: [],
    lastTime: 0,
    width: 600,
  });
  const paramsRef = useRef({ gasMode, temperature, volume, redMass, wallOpen });
  paramsRef.current = { gasMode, temperature, volume, redMass, wallOpen };

  const initParticles = (mode: 'pressure' | 'diffusion', vol: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.clientWidth || 600;
    const height = 240;
    simRef.current.width = width;
    simRef.current.hits = [];
    const bw = mode === 'pressure' ? (width * vol) / 100 : width;
    const count = mode === 'pressure' ? 34 : 28;
    const total = mode === 'pressure' ? count : count * 2;
    const particles: Particle[] = [];

    for (let i = 0; i < total; i++) {
      const side: 0 | 1 = i < count ? 0 : 1;
      const x =
        mode === 'pressure'
          ? 8 + Math.random() * Math.max(20, bw - 16)
          : side === 0
            ? 8 + Math.random() * Math.max(20, width / 2 - 16)
            : width / 2 + 8 + Math.random() * Math.max(20, width / 2 - 16);
      particles.push({
        x,
        y: 8 + Math.random() * (height - 16),
        angle: Math.random() * Math.PI * 2,
        side,
        hot: Math.random(),
      });
    }
    simRef.current.particles = particles;
    simRef.current.lastTime = performance.now();
  };

  useEffect(() => {
    if (labTab !== 'gas') return;
    setWallOpen(false);
    initParticles(gasMode, volume);

    let rafId = 0;
    const height = 240;

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth || 600;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }
      simRef.current.width = width;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dt = Math.min(0.05, (now - (simRef.current.lastTime || now)) / 1000);
      simRef.current.lastTime = now;

      const { gasMode: gm, temperature: T, volume: V, redMass: M, wallOpen: open } = paramsRef.current;
      const bw = gm === 'pressure' ? (width * V) / 100 : width;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, bw, height);
      ctx.strokeStyle = '#4A5F6B';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(1.5, 1.5, bw - 3, height - 3);

      if (gm === 'diffusion' && !open) {
        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, height);
        ctx.stroke();
      }

      const baseSpeed = 10.5 * Math.sqrt(T);
      for (const p of simRef.current.particles) {
        const mass = gm === 'diffusion' && p.side === 0 ? M : 1;
        const speed =
          gm === 'pressure'
            ? baseSpeed * (0.7 + p.hot * 0.6)
            : (baseSpeed / Math.sqrt(mass)) * (0.7 + p.hot * 0.6);

        p.x += Math.cos(p.angle) * speed * dt;
        p.y += Math.sin(p.angle) * speed * dt;

        let minX = 5;
        let maxX = bw - 5;
        if (gm === 'diffusion' && !open) {
          if (p.side === 0) maxX = width / 2 - 5;
          else minX = width / 2 + 5;
        }

        let hit = false;
        if (p.x < minX) {
          p.x = minX;
          p.angle = Math.PI - p.angle;
          hit = true;
        }
        if (p.x > maxX) {
          p.x = maxX;
          p.angle = Math.PI - p.angle;
          hit = true;
        }
        if (p.y < 5) {
          p.y = 5;
          p.angle = -p.angle;
          hit = true;
        }
        if (p.y > height - 5) {
          p.y = height - 5;
          p.angle = -p.angle;
          hit = true;
        }

        if (hit && gm === 'pressure') {
          simRef.current.hits.push(now);
        }

        ctx.fillStyle = gm === 'pressure' ? '#0B8F7F' : p.side === 0 ? '#E8562A' : '#6B4EE6';
        ctx.beginPath();
        ctx.arc(p.x, p.y, gm === 'diffusion' && p.side === 0 ? 3.2 + M * 1.4 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (gm === 'pressure') {
        while (simRef.current.hits.length && now - simRef.current.hits[0] > 2000) {
          simRef.current.hits.shift();
        }
        const rate = simRef.current.hits.length / 2;
        const perim = 2 * (bw + height);
        setReadout({
          a: String(Math.round(rate)),
          b: String(Math.round((rate / perim) * 100)),
          c: `${Math.round(baseSpeed)} px/с`,
        });
      } else {
        const reds = simRef.current.particles.filter((pt) => pt.side === 0);
        const crossed = reds.filter((pt) => pt.x > width / 2).length;
        setReadout({
          a: `${Math.round((crossed / Math.max(1, reds.length)) * 100)}%`,
          b: `${M}×`,
          c: open ? 'Авсан (холилдож байна)' : 'Хаалттай',
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [labTab, gasMode]);

  const shells = getShells(protons);
  const valence = shells[shells.length - 1];
  const massNumber = protons + neutrons;
  const defaultN = DEFAULT_NEUTRONS[protons - 1];
  const groupName = protons === 2 ? 'VIIIA' : GROUP_LABELS[valence - 1];
  const isUnstable = neutrons > protons;
  const radii = [36, 60, 84, 108];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E3ECE9] rounded-xl max-w-md">
        <button
          type="button"
          onClick={() => setLabTab('atom')}
          className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            labTab === 'atom' ? 'bg-white text-[#10202A] shadow-sm' : 'text-[#4A5F6B]'
          }`}
        >
          Атом бүтээгч
        </button>
        <button
          type="button"
          onClick={() => setLabTab('gas')}
          className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            labTab === 'gas' ? 'bg-white text-[#10202A] shadow-sm' : 'text-[#4A5F6B]'
          }`}
        >
          Хийн лаборатор
        </button>
      </div>

      {labTab === 'atom' ? (
        <div className="bg-white border border-[#D2DEDA] rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A5F6B]">
                Протон (Z)
              </span>
              <button
                type="button"
                aria-label="Протон хасах"
                onClick={() => {
                  const next = Math.max(1, protons - 1);
                  setProtons(next);
                  setNeutrons(DEFAULT_NEUTRONS[next - 1]);
                }}
                className="w-9 h-9 rounded-lg border border-[#D2DEDA] bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-xl font-bold w-8 text-center tabular-nums">
                {protons}
              </span>
              <button
                type="button"
                aria-label="Протон нэмэх"
                onClick={() => {
                  const next = Math.min(20, protons + 1);
                  setProtons(next);
                  setNeutrons(DEFAULT_NEUTRONS[next - 1]);
                }}
                className="w-9 h-9 rounded-lg border border-[#D2DEDA] bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A5F6B]">
                Нейтрон (n)
              </span>
              <button
                type="button"
                aria-label="Нейтрон хасах"
                onClick={() => setNeutrons((prev) => Math.max(0, prev - 1))}
                className="w-9 h-9 rounded-lg border border-[#D2DEDA] bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-xl font-bold w-8 text-center tabular-nums">
                {neutrons}
              </span>
              <button
                type="button"
                aria-label="Нейтрон нэмэх"
                onClick={() => setNeutrons((prev) => Math.min(25, prev + 1))}
                className="w-9 h-9 rounded-lg border border-[#D2DEDA] bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex justify-center">
              <svg
                viewBox="0 0 250 250"
                className="w-56 h-56"
                role="img"
                aria-label={`${ELEMENT_NAMES[protons - 1]} атомын электрон давхрааны загвар`}
              >
                {shells.map((count, shellIdx) => (
                  <g key={shellIdx}>
                    <circle
                      cx={125}
                      cy={125}
                      r={radii[shellIdx]}
                      fill="none"
                      stroke="#D2DEDA"
                      strokeWidth={2}
                    />
                    {Array.from({ length: count }).map((_, eIdx) => {
                      const angle = (Math.PI * 2 * eIdx) / count - Math.PI / 2 + shellIdx * 0.4;
                      const cx = 125 + radii[shellIdx] * Math.cos(angle);
                      const cy = 125 + radii[shellIdx] * Math.sin(angle);
                      return <circle key={eIdx} cx={cx} cy={cy} r={5.5} fill="#6B4EE6" />;
                    })}
                  </g>
                ))}
                <circle cx={125} cy={125} r={21} fill="#E8562A" />
                <text
                  x={125}
                  y={130}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  +{protons}
                </text>
              </svg>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-24 rounded-xl bg-[#0B8F7F] text-white font-mono relative flex items-center justify-center shrink-0">
                  <span className="absolute left-2 top-1.5 text-xs font-bold tabular-nums">
                    {massNumber}
                  </span>
                  <span className="text-3xl font-bold">{ELEMENT_SYMBOLS[protons - 1]}</span>
                  <span className="absolute left-2 bottom-1.5 text-xs font-bold tabular-nums">
                    {protons}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-[#10202A]">
                    {ELEMENT_NAMES[protons - 1]}
                  </h3>
                  <p className="text-xs font-semibold text-[#4A5F6B] mt-0.5">
                    {neutrons === defaultN
                      ? 'Байгалийн түгээмэл изотоп'
                      : `Изотоп: ${ELEMENT_SYMBOLS[protons - 1]}-${massNumber} (түгээмэл нь ${ELEMENT_SYMBOLS[protons - 1]}-${protons + defaultN})`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="bg-[#EDF3F1] rounded-xl p-2.5">
                  <span className="block text-[11px] text-[#4A5F6B]">Протон = Электрон</span>
                  <span className="font-mono text-base font-bold text-[#10202A] tabular-nums">
                    {protons}
                  </span>
                </div>
                <div className="bg-[#EDF3F1] rounded-xl p-2.5">
                  <span className="block text-[11px] text-[#4A5F6B]">Массын тоо</span>
                  <span className="font-mono text-base font-bold text-[#10202A] tabular-nums">
                    {massNumber}
                  </span>
                </div>
                <div className="bg-[#EDF3F1] rounded-xl p-2.5">
                  <span className="block text-[11px] text-[#4A5F6B]">Үе · Бүлэг</span>
                  <span className="font-mono text-base font-bold text-[#10202A] tabular-nums">
                    {shells.length} · {groupName}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-[#10202A]">
                  +{protons} {shells.map(() => ')').join(' ')} ({shells.join('-')})
                </span>
                <span
                  className={`font-bold px-2.5 py-1 rounded-lg ${
                    isUnstable
                      ? 'bg-[#F9DADD] text-[#D03A45]'
                      : 'bg-[#D6F2E2] text-[#168A4F]'
                  }`}
                >
                  {isUnstable ? '▲ Нейтрон > протон (задрах хандлагатай)' : '● Тогтвортой харьцаа'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#D2DEDA] rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E3ECE9] rounded-xl">
              <button
                type="button"
                onClick={() => setGasMode('pressure')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  gasMode === 'pressure' ? 'bg-white text-[#10202A] shadow-sm' : 'text-[#4A5F6B]'
                }`}
              >
                Даралт
              </button>
              <button
                type="button"
                onClick={() => setGasMode('diffusion')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  gasMode === 'diffusion' ? 'bg-white text-[#10202A] shadow-sm' : 'text-[#4A5F6B]'
                }`}
              >
                Диффуз
              </button>
            </div>

            {gasMode === 'diffusion' && (
              <button
                type="button"
                onClick={() => {
                  if (!wallOpen) {
                    setWallOpen(true);
                  } else {
                    setWallOpen(false);
                    initParticles('diffusion', volume);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#6B4EE6] rounded-xl shadow-[0_3px_0_#462FA8] active:translate-y-[2px] cursor-pointer"
              >
                {wallOpen ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{wallOpen ? 'Дахин эхлүүлэх' : 'Таславчийг авах'}</span>
              </button>
            )}
          </div>

          <canvas
            ref={canvasRef}
            height={240}
            className="w-full h-[240px] rounded-xl bg-[#E3ECE9] block"
          />

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#EDF3F1] rounded-xl p-3">
              <span className="block text-[11px] text-[#4A5F6B]">
                {gasMode === 'pressure' ? 'Мөргөлдөлт / с' : 'Улаан хэсэг баруун талд'}
              </span>
              <span className="font-mono text-base font-bold text-[#10202A] tabular-nums">
                {readout.a}
              </span>
            </div>
            <div className="bg-[#EDF3F1] rounded-xl p-3">
              <span className="block text-[11px] text-[#4A5F6B]">
                {gasMode === 'pressure' ? 'Даралт (харьц.)' : 'Хөнгөн/хүнд харьцаа'}
              </span>
              <span className="font-mono text-base font-bold text-[#10202A] tabular-nums">
                {readout.b}
              </span>
            </div>
            <div className="bg-[#EDF3F1] rounded-xl p-3">
              <span className="block text-[11px] text-[#4A5F6B]">
                {gasMode === 'pressure' ? 'Дундаж хурд' : 'Таславч'}
              </span>
              <span className="font-mono text-sm font-bold text-[#10202A] tabular-nums">
                {readout.c}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lab-temp"
                className="flex justify-between text-xs font-bold text-[#10202A] mb-1"
              >
                <span>Температур</span>
                <span className="font-mono tabular-nums">{temperature} К</span>
              </label>
              <input
                id="lab-temp"
                type="range"
                min={100}
                max={500}
                step={10}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-[#0B8F7F]"
              />
            </div>

            {gasMode === 'pressure' ? (
              <div>
                <label
                  htmlFor="lab-vol"
                  className="flex justify-between text-xs font-bold text-[#10202A] mb-1"
                >
                  <span>Савны эзлэхүүн</span>
                  <span className="font-mono tabular-nums">{volume}%</span>
                </label>
                <input
                  id="lab-vol"
                  type="range"
                  min={35}
                  max={100}
                  step={5}
                  value={volume}
                  onChange={(e) => {
                    const nextV = Number(e.target.value);
                    setVolume(nextV);
                    const maxW = (simRef.current.width * nextV) / 100 - 6;
                    for (const pt of simRef.current.particles) {
                      if (pt.x > maxW) pt.x = maxW;
                    }
                  }}
                  className="w-full accent-[#0B8F7F]"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="lab-mass"
                  className="flex justify-between text-xs font-bold text-[#10202A] mb-1"
                >
                  <span>Улаан хэсгийн масс</span>
                  <span className="font-mono tabular-nums">{redMass}×</span>
                </label>
                <input
                  id="lab-mass"
                  type="range"
                  min={1}
                  max={4}
                  step={0.5}
                  value={redMass}
                  onChange={(e) => setRedMass(Number(e.target.value))}
                  className="w-full accent-[#E8562A]"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
