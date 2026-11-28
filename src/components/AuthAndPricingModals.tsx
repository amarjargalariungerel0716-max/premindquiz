import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Facebook,
  Instagram,
  Loader2,
  PartyPopper,
  Phone,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  CONTACT_AND_PAYMENT_INFO,
  PRICING_PLANS,
  type PricingPlanId,
} from '../firebase';
import { useAuth } from '../context/AuthContext';
import { PreMindBuddy } from './CuteMascots';

function GoogleGIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.7-5 6.8-5z"
      />
    </svg>
  );
}

export function AuthAndPricingModals({
  initialPlanId = 'standard_9500',
}: {
  initialPlanId?: PricingPlanId;
}) {
  const {
    firebaseUser,
    account,
    isSigningIn,
    authError,
    isAdmin,
    remainingCredits,
    myPayments,
    approvedPackIds,
    adminPendingPayments,
    authModalOpen,
    pricingModalOpen,
    adminModalOpen,
    unlockingPack,
    setAuthModalOpen,
    setPricingModalOpen,
    setAdminModalOpen,
    setUnlockingPack,
    signInWithGoogle,
    submitPaymentRequest,
    approvePaymentRequest,
    rejectPaymentRequest,
  } = useAuth();

  const [selectedPlanId, setSelectedPlanId] = useState<PricingPlanId>(initialPlanId);
  const [transferCode, setTransferCode] = useState<string>(() => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `PQ-${rand}`;
  });
  const [payerPhone, setPayerPhone] = useState('');
  const [note, setNote] = useState('');
  const [copiedField, setCopiedField] = useState<'bank' | 'code' | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);

  const isUnlockingOrder = !!(unlockingPack && !approvedPackIds.has(unlockingPack.id));

  const selectedPlan =
    PRICING_PLANS.find((p) => p.id === selectedPlanId) || PRICING_PLANS[1];

  const activeAmountMnt = isUnlockingOrder
    ? unlockingPack.orderPriceMnt || 9500
    : selectedPlan.amountMnt;
  const activePlanId: PricingPlanId = isUnlockingOrder
    ? unlockingPack.orderPlanId || 'order_9500'
    : selectedPlan.id;

  const handleCopy = async (val: string, field: 'bank' | 'code') => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const closePricing = () => {
    setPricingModalOpen(false);
    setUnlockingPack(null);
    setPaymentMessage(null);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentMessage(null);
    if (!firebaseUser) {
      setPricingModalOpen(false);
      setAuthModalOpen(true);
      return;
    }
    if (transferCode.trim().length < 4) {
      setPaymentMessage({
        type: 'err',
        text: 'Гүйлгээний утга дээр бичих кодоо дор хаяж 4 тэмдэгтээр оруулна уу.',
      });
      return;
    }

    setSubmittingPayment(true);
    try {
      await submitPaymentRequest({
        planId: activePlanId,
        transferCode: transferCode.trim(),
        payerPhone,
        note,
        packId: isUnlockingOrder ? unlockingPack.id : undefined,
        packTitle: isUnlockingOrder ? unlockingPack.title : undefined,
      });
      setPaymentMessage({
        type: 'ok',
        text: isUnlockingOrder
          ? 'Таны төлбөрийн мэдэгдэл илгээгдлээ! Шалгаж баталгаажмагц таны бэлэн болсон бүтээл шууд нээгдэнэ.'
          : 'Таны төлбөрийн мэдэгдэл амжилттай илгээгдлээ! Бид данс шалгаад эрхийг тань нээнэ.',
      });
      setNote('');
    } catch {
      setPaymentMessage({
        type: 'err',
        text: 'Илгээх үед алдаа гарлаа. 94705304 дугаар болон Premindquiz фэйсбүүкээр холбогдоно уу.',
      });
    } finally {
      setSubmittingPayment(false);
    }
  };

  return (
    <>
      {/* 1. Google Sign-In Modal */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Google бүртгэлээр нэвтрэх"
          className="fixed inset-0 z-50 bg-[#10202A]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white border-2 border-[#D2DEDA] shadow-[0_10px_0_#075E54] rounded-3xl p-6 sm:p-8 relative space-y-5">
            <button
              type="button"
              aria-label="Цонх хаах"
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center text-[#10202A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center space-y-3 pt-1">
              <PreMindBuddy mood="happy" className="w-24 h-24" />
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F]">
                Google Бүртгэл · 3 Хичээл Үнэгүй
              </p>
              <h3 className="text-2xl font-extrabold text-[#10202A] leading-tight">
                Нэвтрээд 3 хичээл үнэгүй бүтээгээрэй!
              </h3>
              <p className="text-sm text-[#4A5F6B] leading-relaxed">
                Google хаягаараа орсноор эхний <strong>3 хичээл / үзүүлэн үнэгүй</strong> нээгдэнэ.
                Дараа нь та эхлээд захиалгаа өгөөд, бүтээл бэлэн болсны дараа{' '}
                <strong>5,500₮ – 15,000₮</strong> төлөөд шууд авах боломжтой.
              </p>
            </div>

            {authError && (
              <div className="p-3 rounded-xl border border-[#D03A45] bg-[#F9DADD] text-xs font-semibold text-[#10202A]">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => signInWithGoogle()}
              className="w-full py-3.5 px-5 rounded-2xl border-2 border-[#10202A] bg-white hover:bg-[#FFF8E7] text-[#10202A] font-extrabold text-sm flex items-center justify-center gap-3 shadow-[0_4px_0_#10202A] active:translate-y-[2px] active:shadow-[0_2px_0_#10202A] transition-all cursor-pointer disabled:opacity-60"
            >
              {isSigningIn ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#0B8F7F]" />
              ) : (
                <GoogleGIcon />
              )}
              <span>{isSigningIn ? 'Холбогдож байна...' : 'Google бүртгэлээр нэвтрэх'}</span>
            </button>

            <p className="text-[11px] text-center text-[#4A5F6B]">
              Холбоо барих: Утас 94705304 · FB: Premindquiz · IG: doit_alone_summerr
            </p>
          </div>
        </div>
      )}

      {/* 2. Order Ready Payment Proposal OR Bundle Top-up Modal */}
      {pricingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Бэлэн болсон бүтээл болон төлбөр"
          className="fixed inset-0 z-50 bg-[#10202A]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="max-w-3xl w-full bg-white border-2 border-[#D2DEDA] shadow-[0_10px_0_#075E54] rounded-3xl p-6 lg:p-8 my-auto relative space-y-6 max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              aria-label="Цонх хаах"
              onClick={closePricing}
              className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center text-[#10202A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {isUnlockingOrder ? (
              /* Header when finished order is ready */
              <div className="space-y-4 pr-10 border-b border-[#E3ECE9] pb-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <PreMindBuddy mood="cheer" className="w-20 h-20 shrink-0" />
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0B8F7F]">
                      <PartyPopper className="w-4 h-4 text-[#E8562A]" />
                      <span>Таны бүтээл бэлэн боллоо!</span>
                    </p>
                    <h3 className="text-xl lg:text-2xl font-extrabold text-[#10202A] mt-0.5">
                      Төлбөрөө төлөөд бүтээлээ аваарай
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4A5F6B] mt-1">
                      <strong>“{unlockingPack.title}”</strong> ({unlockingPack.slides.length}{' '}
                      слайд, {unlockingPack.flashcards.length} флэшкарт,{' '}
                      {unlockingPack.questions.length} төрлийн сорил) амжилттай бэлэн боллоо.
                    </p>
                  </div>
                </div>

                <div className="bg-[#E5F7F3] border-2 border-[#0B8F7F] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold text-[#0B8F7F]">
                      {unlockingPack.orderSizeLabel || 'Бэлэн болсон бүтээлийн төрөл'}
                    </p>
                    <p className="text-sm font-bold text-[#10202A]">
                      Данс шалгаж баталгаажуулмагц шууд нээгдэнэ
                    </p>
                  </div>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-[#10202A] tabular-nums">
                    {activeAmountMnt.toLocaleString()}₮
                  </p>
                </div>
              </div>
            ) : (
              /* Header when browsing pricing / bundle top-up */
              <>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pr-10 border-b border-[#E3ECE9] pb-4">
                  <PreMindBuddy mood="teach" className="w-16 h-16 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4EE6]">
                      Үнэ ба Төлбөрийн Мэдээлэл
                    </p>
                    <h3 className="text-xl lg:text-2xl font-extrabold text-[#10202A]">
                      Хэр их зүйл хийлгэхээс хамаараад 5,500₮ – 15,000₮
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4A5F6B] mt-0.5 tabular-nums">
                      {account
                        ? `Үлдсэн эрх: ${remainingCredits} · Эхний 3 хичээл үнэгүй, дараа нь бүтээл бэлэн болсны дараа төлөх эсвэл багц авах боломжтой.`
                        : 'Google-ээр ормогц эхний 3 хичээл үнэгүй.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {PRICING_PLANS.map((plan) => {
                    const isSelected = selectedPlan.id === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`text-left rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#0B8F7F] bg-[#E5F7F3] shadow-[0_4px_0_#0B8F7F]'
                            : 'border-[#D2DEDA] bg-white hover:border-[#6B4EE6]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B4EE6]">
                              {plan.badge}
                            </span>
                            <span className="font-mono text-xs font-extrabold text-[#0B8F7F] tabular-nums">
                              +{plan.creditsToGrant} эрх
                            </span>
                          </div>
                          <h4 className="text-base font-extrabold text-[#10202A]">{plan.name}</h4>
                          <p className="text-2xl font-extrabold text-[#10202A] font-mono tabular-nums">
                            {plan.amountMnt.toLocaleString()}₮
                          </p>
                          <p className="text-xs text-[#4A5F6B] leading-snug">{plan.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Bank Account Instructions + Submission Form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 bg-[#FFF8E7] border-2 border-[#F2CE74] rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#10202A]">
                  <CreditCard className="w-5 h-5 text-[#E8562A]" />
                  <span>1. Доорх дансаар төлбөрөө шилжүүлнэ</span>
                </div>

                <div className="space-y-2.5 bg-white border border-[#F2CE74] rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold text-[#4A5F6B]">Дансны дугаар</p>
                      <p className="font-mono text-lg font-extrabold text-[#10202A] tabular-nums">
                        {CONTACT_AND_PAYMENT_INFO.bankAccount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(CONTACT_AND_PAYMENT_INFO.bankAccount, 'bank')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#EDF3F1] hover:bg-[#D5F0EB] text-[#10202A] rounded-lg cursor-pointer"
                    >
                      {copiedField === 'bank' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0B8F7F]" />
                          <span>Хуулсан</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Хуулах</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="pt-2 border-t border-[#E3ECE9]">
                    <p className="text-[11px] font-bold text-[#4A5F6B]">Төлөх дүн</p>
                    <p className="font-mono text-base font-extrabold text-[#E8562A] tabular-nums">
                      {activeAmountMnt.toLocaleString()}₮
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E3ECE9]">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#4A5F6B]">
                        Гүйлгээний утга дээр бичих код
                      </p>
                      <input
                        type="text"
                        value={transferCode}
                        maxLength={40}
                        onChange={(e) => setTransferCode(e.target.value)}
                        className="mt-1 w-full font-mono text-sm font-extrabold text-[#6B4EE6] bg-[#F0ECFE] border border-[#C9BAFA] rounded-lg px-2.5 py-1.5 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(transferCode, 'code')}
                      className="mt-4 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#EDF3F1] hover:bg-[#D5F0EB] text-[#10202A] rounded-lg cursor-pointer shrink-0"
                    >
                      {copiedField === 'code' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0B8F7F]" />
                          <span>Хуулсан</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Хуулах</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Direct Contact Links */}
                <div className="space-y-1.5 text-xs text-[#10202A]">
                  <p className="font-extrabold text-[#4A5F6B]">Шуурхай холбоо барих:</p>
                  <div className="flex flex-wrap gap-3 font-bold">
                    <a
                      href={`tel:${CONTACT_AND_PAYMENT_INFO.phone}`}
                      className="inline-flex items-center gap-1.5 text-[#10202A] hover:text-[#0B8F7F]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#0B8F7F]" />
                      <span className="tabular-nums">{CONTACT_AND_PAYMENT_INFO.phone}</span>
                    </a>
                    <a
                      href={`https://www.facebook.com/search/top?q=${CONTACT_AND_PAYMENT_INFO.facebook}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#10202A] hover:text-[#6B4EE6]"
                    >
                      <Facebook className="w-3.5 h-3.5 text-[#6B4EE6]" />
                      <span>{CONTACT_AND_PAYMENT_INFO.facebook}</span>
                    </a>
                    <a
                      href={`https://www.instagram.com/${CONTACT_AND_PAYMENT_INFO.instagram}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#10202A] hover:text-[#E8562A]"
                    >
                      <Instagram className="w-3.5 h-3.5 text-[#E8562A]" />
                      <span>{CONTACT_AND_PAYMENT_INFO.instagram}</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Step 2: Confirm Transfer */}
              <form
                onSubmit={handleSubmitPayment}
                className="lg:col-span-6 bg-[#EDF3F1]/55 border-2 border-[#D2DEDA] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <p className="text-sm font-extrabold text-[#10202A]">
                    2. Шилжүүлсний дараа мэдэгдээд бүтээлээ авна
                  </p>

                  <div>
                    <label className="block text-xs font-bold text-[#4A5F6B] mb-1">
                      Таны утасны дугаар (заавал биш)
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={payerPhone}
                      onChange={(e) => setPayerPhone(e.target.value)}
                      placeholder="Жишээ нь: 9911xxxx"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D2DEDA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B8F7F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4A5F6B] mb-1">
                      Тэмдэглэл (аль банкнаас шилжүүлсэн г.м)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={`Жишээ нь: ${activeAmountMnt.toLocaleString()}₮ шилжүүлэв`}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#D2DEDA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B8F7F] resize-none"
                    />
                  </div>

                  {paymentMessage && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold border ${
                        paymentMessage.type === 'ok'
                          ? 'bg-[#D6F2E2] border-[#168A4F] text-[#10202A]'
                          : 'bg-[#F9DADD] border-[#D03A45] text-[#10202A]'
                      }`}
                    >
                      {paymentMessage.text}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="w-full py-3 px-5 text-sm font-extrabold text-white bg-[#0B8F7F] hover:bg-[#09786A] rounded-2xl shadow-[0_4px_0_#075E54] active:translate-y-[2px] cursor-pointer disabled:opacity-60"
                >
                  {!firebaseUser
                    ? 'Эхлээд Google-ээр нэвтэрч илгээх'
                    : submittingPayment
                      ? 'Илгээж байна...'
                      : isUnlockingOrder
                        ? `Төлбөр шилжүүлсэн (${activeAmountMnt.toLocaleString()}₮) — Бүтээлээ авах`
                        : `Төлбөр шилжүүлсэн (${activeAmountMnt.toLocaleString()}₮) — Баталгаажуулах`}
                </button>
              </form>
            </div>

            {/* User Payment History */}
            {myPayments.length > 0 && (
              <div className="pt-2 border-t border-[#E3ECE9] space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#4A5F6B]">
                  Таны төлбөрийн хүсэлтүүд
                </p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {myPayments.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[#EDF3F1]/60 border border-[#D2DEDA] rounded-xl px-4 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-[#10202A] tabular-nums">
                          {req.packTitle ? `“${req.packTitle}” · ` : `${req.planName} · `}
                          {req.amountMnt.toLocaleString()}₮
                          {req.creditsToGrant > 0 ? ` (+${req.creditsToGrant} эрх)` : ''}
                        </p>
                        <p className="text-[#4A5F6B] font-mono">Утга: {req.transferCode}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-extrabold px-2.5 py-1 rounded-lg ${
                          req.status === 'approved'
                            ? 'bg-[#D6F2E2] text-[#168A4F]'
                            : req.status === 'rejected'
                              ? 'bg-[#F9DADD] text-[#D03A45]'
                              : 'bg-[#FFF8E7] text-[#C98A00]'
                        }`}
                      >
                        {req.status === 'approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {req.status === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                        {req.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                        <span>
                          {req.status === 'approved'
                            ? 'Баталгаажсан'
                            : req.status === 'rejected'
                              ? 'Татгалзсан'
                              : 'Шалгаж байна'}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Owner/Admin Verification Modal (Visible only to amarjargalariungerel0716@gmail.com) */}
      {isAdmin && adminModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Төлбөр баталгаажуулах админ самбар"
          className="fixed inset-0 z-50 bg-[#10202A]/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-2xl w-full bg-white border-2 border-[#6B4EE6] shadow-[0_10px_0_#462FA8] rounded-3xl p-6 lg:p-8 relative space-y-5 max-h-[88vh] overflow-y-auto">
            <button
              type="button"
              aria-label="Хаах"
              onClick={() => setAdminModalOpen(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-[#EDF3F1] hover:bg-[#D5F0EB] flex items-center justify-center text-[#10202A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <div className="w-11 h-11 rounded-2xl bg-[#6B4EE6] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4EE6]">
                  Эзэмшигчийн самбар · Данс {CONTACT_AND_PAYMENT_INFO.bankAccount}
                </p>
                <h3 className="text-xl font-extrabold text-[#10202A]">
                  Хүлээгдэж буй төлбөр баталгаажуулалт ({adminPendingPayments.length})
                </h3>
              </div>
            </div>

            {adminPendingPayments.length === 0 ? (
              <div className="bg-[#EDF3F1]/60 border border-[#D2DEDA] rounded-2xl p-6 text-center text-sm text-[#4A5F6B]">
                Одоогоор шалгагдаагүй шинэ төлбөрийн мэдэгдэл алга байна.
              </div>
            ) : (
              <div className="space-y-3">
                {adminPendingPayments.map((req) => (
                  <div
                    key={req.id}
                    className="border-2 border-[#D2DEDA] bg-[#FFFDF7] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="text-sm font-extrabold text-[#10202A]">
                        {req.userName} ({req.userEmail})
                      </p>
                      <p className="font-mono font-bold text-[#6B4EE6] tabular-nums">
                        {req.packTitle ? `Бүтээл: “${req.packTitle}” · ` : `${req.planName} · `}
                        {req.amountMnt.toLocaleString()}₮
                        {req.creditsToGrant > 0 ? ` (+${req.creditsToGrant} эрх)` : ' (Шууд нээх)'}
                      </p>
                      <p className="text-[#10202A]">
                        Гүйлгээний утга: <strong className="font-mono">{req.transferCode}</strong>
                        {req.payerPhone ? ` · Утас: ${req.payerPhone}` : ''}
                      </p>
                      {req.note && <p className="text-[#4A5F6B]">Тайлбар: {req.note}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={processingReqId === req.id}
                        onClick={async () => {
                          setProcessingReqId(req.id);
                          try {
                            await approvePaymentRequest(req);
                          } finally {
                            setProcessingReqId(null);
                          }
                        }}
                        className="px-3.5 py-2 text-xs font-extrabold text-white bg-[#168A4F] hover:bg-[#127040] rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        Төлбөр орсон · Нээх
                      </button>
                      <button
                        type="button"
                        disabled={processingReqId === req.id}
                        onClick={async () => {
                          setProcessingReqId(req.id);
                          try {
                            await rejectPaymentRequest(req);
                          } finally {
                            setProcessingReqId(null);
                          }
                        }}
                        className="px-3 py-2 text-xs font-bold text-[#D03A45] bg-[#F9DADD] hover:bg-[#F5C0C6] rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        Татгалзах
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
