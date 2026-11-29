import type { WorkspaceView } from './TopBar';

interface TeacherStudentSectionProps {
  onSelectRoleAndCreate: (role: 'student' | 'teacher') => void;
}

export function TeacherStudentSection({ onSelectRoleAndCreate }: TeacherStudentSectionProps) {
  return (
    <section id="roles" className="py-12 lg:py-16 border-t border-[#D2DEDA] bg-white">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#10202A]">
            Багш болон сурагчдад зориулсан хоёр ухаалаг урсгал
          </h2>
          <p className="mt-2.5 text-base text-[#4A5F6B] leading-relaxed">
            Ангид хичээл заах бэлтгэлээ хурдасгах эсвэл шалгалтад өөрийгөө сорьж давтахын аль
            алинд тохирно.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[#D2DEDA] bg-[#EDF3F1]/45 rounded-2xl p-7 lg:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="font-mono text-xs font-bold text-[#6B4EE6]">01. БАГШИЙН ГОРИМ</p>
              <h3 className="text-xl font-extrabold text-[#10202A]">
                Хичээлийн үзүүлэн ба шалгалтын материал хурдан бэлдэх
              </h3>
              <ul className="space-y-2.5 text-sm text-[#4A5F6B]">
                <li>• Слайд бүр дээр ангид хэлэлцэх “Багшийн чиглүүлэг” автоматаар бэлдэнэ.</li>
                <li>• Сорил доторх “Хариултын түлхүүр” хэсгээр бүх асуултыг нэг дор шалгана.</li>
                <li>• “HTML татах” товчоор сурагчдадаа интернетгүй үед ч ажиллах файл илгээнэ.</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onSelectRoleAndCreate('teacher')}
              className="self-start px-5 py-2.5 text-xs font-bold text-white bg-[#6B4EE6] hover:bg-[#5B3ED6] rounded-xl shadow-[0_3px_0_#462FA8] active:translate-y-[2px] cursor-pointer"
            >
              Багшийн горимоор үүсгэх
            </button>
          </div>

          <div className="border border-[#D2DEDA] bg-[#EDF3F1]/45 rounded-2xl p-7 lg:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="font-mono text-xs font-bold text-[#0B8F7F]">02. СУРАГЧИЙН ГОРИМ</p>
              <h3 className="text-xl font-extrabold text-[#10202A]">
                Ой санамжаа шалгаж, алдсан сэдвээ давтаж бататгах
              </h3>
              <ul className="space-y-2.5 text-sm text-[#4A5F6B]">
                <li>• Флэшкарт дээр “Мэдлээ” гэж тэмдэглэхэд XP нэмэгдэж, ахиц хадгалагдана.</li>
                <li>• 3 зүрхтэй сорилд алдсан асуулт төгсгөлд автоматаар дахин гарч давтуулна.</li>
                <li>• Сорил бүрийг 1–3 одоор үнэлж, өдөр тутмын дарааллыг (streak) хөтөлнө.</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onSelectRoleAndCreate('student')}
              className="self-start px-5 py-2.5 text-xs font-bold text-white bg-[#0B8F7F] hover:bg-[#09786A] rounded-xl shadow-[0_3px_0_#075E54] active:translate-y-[2px] cursor-pointer"
            >
              Сурагчийн горимоор давтах
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface SiteFooterProps {
  onSelectView: (view: WorkspaceView) => void;
}

export function SiteFooter({ onSelectView }: SiteFooterProps) {
  return (
    <footer className="border-t border-[#D2DEDA] bg-[#EDF3F1] py-8">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-base font-extrabold tracking-tight text-[#10202A]">
            PreMindQuiz
          </span>
          <p className="text-xs text-[#4A5F6B]">
            © 2026 PreMindQuiz · 1–12-р ангийн багш ба сурагчдын интерактив сургалтын платформ.
          </p>
          <p className="text-xs text-[#4A5F6B]">
            AI-аар бүтээсэн агуулгыг хичээлд ашиглахаасаа өмнө шалгана уу.
          </p>
          <p className="text-xs font-semibold text-[#10202A] tabular-nums">
            Утас: 94705304 · Facebook: Premindquiz · Instagram: doit_alone_summerr · Данс: 5743005496
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[#4A5F6B]">
          <button
            type="button"
            onClick={() => onSelectView('home')}
            className="py-2 hover:text-[#10202A] cursor-pointer"
          >
            Нүүр
          </button>
          <button
            type="button"
            onClick={() => onSelectView('books')}
            className="py-2 hover:text-[#10202A] cursor-pointer"
          >
            БШУЯ Номнууд
          </button>
          <button
            type="button"
            onClick={() => onSelectView('creator')}
            className="py-2 hover:text-[#10202A] cursor-pointer"
          >
            AI Бүтээгч
          </button>
          <button
            type="button"
            onClick={() => onSelectView('player')}
            className="py-2 hover:text-[#10202A] cursor-pointer"
          >
            Хичээл &amp; Сорил
          </button>
        </nav>
      </div>
    </footer>
  );
}

