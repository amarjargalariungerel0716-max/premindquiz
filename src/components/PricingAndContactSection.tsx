import { Check, CreditCard, Facebook, Gift, Instagram, Phone } from 'lucide-react';
import { CONTACT_AND_PAYMENT_INFO, PRICING_PLANS } from '../firebase';
import { useAuth } from '../context/AuthContext';

export function PricingAndContactSection() {
  const { firebaseUser, setAuthModalOpen, setPricingModalOpen, setUnlockingPack } = useAuth();

  return (
    <section id="pricing" className="py-12 lg:py-16 border-t border-[#D2DEDA] bg-[#FFFDF7]">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F]">
              Үнэ ба Захиалгын Дараалал
            </p>
            <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#10202A]">
              Эхний 1 бүтээл үнэгүй · Дараа нь 5,500₮ – 15,000₮
            </h2>
            <p className="text-sm lg:text-base text-[#4A5F6B]">
              Нэвтрэх шаардлагагүй — эхний бүтээлээ шууд үүсгэж үзээрэй. Дараа нь эхлээд захиалгаа өгөөд
              бүтээл бэлэн болсны дараа хэмжээнээс хамаараад төлбөрөө төлж бүтээлээ авна.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (firebaseUser) {
                setUnlockingPack(null);
                setPricingModalOpen(true);
              } else {
                setAuthModalOpen(true);
              }
            }}
            className="self-start lg:self-end inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold text-[#10202A] bg-[#FFD166] hover:bg-[#FFC43D] rounded-2xl shadow-[0_4px_0_#C98A00] active:translate-y-[2px] transition-all whitespace-nowrap cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            <span>
              {firebaseUser ? 'Төлбөр ба Багц харах' : 'Үнэгүй бүтээл хэрхэн авах вэ?'}
            </span>
          </button>
        </div>

        {/* 3 Paid Tiers + Free Welcome Callout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PRICING_PLANS.map((plan, idx) => {
            const cardStyles = [
              { bg: 'bg-white border-[#D2DEDA] shadow-[0_6px_0_#D2DEDA]', btn: 'bg-[#10202A] text-white hover:bg-[#1E3340]' },
              { bg: 'bg-[#E5F7F3] border-[#0B8F7F] shadow-[0_6px_0_#075E54]', btn: 'bg-[#0B8F7F] text-white hover:bg-[#09786A]' },
              { bg: 'bg-[#F0ECFE] border-[#C9BAFA] shadow-[0_6px_0_#6B4EE6]', btn: 'bg-[#6B4EE6] text-white hover:bg-[#5B3ED6]' },
            ][idx];

            return (
              <div
                key={plan.id}
                className={`rounded-3xl border-2 p-6 flex flex-col justify-between gap-6 ${cardStyles.bg}`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#4A5F6B]">
                      {plan.badge}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-[#0B8F7F] tabular-nums">
                      {plan.creditsToGrant} хичээлийн багц
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-extrabold text-[#10202A]">{plan.name}</h3>
                    <p className="mt-1 font-mono text-3xl font-extrabold text-[#10202A] tabular-nums">
                      {plan.amountMnt.toLocaleString()}₮
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-[#4A5F6B] leading-relaxed">{plan.desc}</p>

                  <ul className="space-y-2 pt-2 border-t border-[#D2DEDA]/80">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-xs font-semibold text-[#10202A]">
                        <Check className="w-4 h-4 text-[#0B8F7F] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUnlockingPack(null);
                    setPricingModalOpen(true);
                  }}
                  className={`w-full py-3 px-4 text-xs sm:text-sm font-extrabold rounded-2xl transition-colors cursor-pointer ${cardStyles.btn}`}
                >
                  Дансны мэдээлэл харах ({plan.amountMnt.toLocaleString()}₮)
                </button>
              </div>
            );
          })}
        </div>

        {/* Direct Payment Account & Contact Strip */}
        <div className="bg-white border-2 border-[#F2CE74] rounded-3xl p-6 shadow-[0_5px_0_#E6B94C] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FFF8E7] border border-[#F2CE74] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-[#E8562A]" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#10202A]">
                Эхлээд захиалгаа өгөөд бүтээл бэлэн болсны дараа төлнө · Данс:{' '}
                <span className="font-mono text-base text-[#0B8F7F] tabular-nums">
                  {CONTACT_AND_PAYMENT_INFO.bankAccount}
                </span>
              </p>
              <p className="text-xs text-[#4A5F6B] mt-0.5">
                Бүтээл бэлэн болсны дараа шилжүүлгээ хийгээд доорх сувгаар баталгаажуулж аваарай.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-extrabold">
            <a
              href={`tel:${CONTACT_AND_PAYMENT_INFO.phone}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#EDF3F1] hover:bg-[#D5F0EB] rounded-xl text-[#10202A]"
            >
              <Phone className="w-4 h-4 text-[#0B8F7F]" />
              <span className="tabular-nums">{CONTACT_AND_PAYMENT_INFO.phone}</span>
            </a>
            <a
              href={`https://www.facebook.com/search/top?q=${CONTACT_AND_PAYMENT_INFO.facebook}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#F0ECFE] hover:bg-[#E6E0FB] rounded-xl text-[#10202A]"
            >
              <Facebook className="w-4 h-4 text-[#6B4EE6]" />
              <span>FB: {CONTACT_AND_PAYMENT_INFO.facebook}</span>
            </a>
            <a
              href={`https://www.instagram.com/${CONTACT_AND_PAYMENT_INFO.instagram}/`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FFF8E7] hover:bg-[#F8E8BE] rounded-xl text-[#10202A]"
            >
              <Instagram className="w-4 h-4 text-[#E8562A]" />
              <span>IG: {CONTACT_AND_PAYMENT_INFO.instagram}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
