import { useEffect, useState } from 'react';
import { Check, Copy, Phone, X } from 'lucide-react';
import { CONTACT_AND_PAYMENT_INFO } from '../firebase';

interface PrePaymentNoticeProps {
  open: boolean;
  amountMnt: number;
  sizeLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Shown right before a paid creation starts: price estimate, bank account,
 * QR code and contact details. The QR image is read from /payment-qr.png
 * (upload your bank's QR to the `public` folder); it is hidden if missing.
 */
export function PrePaymentNotice({
  open,
  amountMnt,
  sizeLabel,
  onClose,
  onConfirm,
}: PrePaymentNoticeProps) {
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copyAccount = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_AND_PAYMENT_INFO.bankAccount);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable: the number is still visible */
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-[#10202A]/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prepay-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border-2 border-[#D2DEDA] p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4EE6]">
              Төлбөрийн мэдээлэл
            </p>
            <h2 id="prepay-title" className="text-xl font-extrabold text-[#10202A]">
              Бүтээлээс өмнө мэдэж аваарай
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-xl border border-[#D2DEDA] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#FFF8E7] border-2 border-[#F2CE74] p-4">
          <p className="text-xs font-bold text-[#4A5F6B]">Урьдчилсан үнэ · {sizeLabel}</p>
          <p className="text-3xl font-extrabold text-[#10202A] tabular-nums">
            {amountMnt.toLocaleString('en-US')}₮
          </p>
          <p className="mt-1 text-xs text-[#4A5F6B]">
            Эцсийн үнэ нь бүтээл бэлэн болсны дараа слайд, асуултын тоогоор (5,500₮ / 9,500₮ /
            15,000₮) тогтоогдоно.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#D2DEDA] p-4">
            <div>
              <p className="text-xs font-bold text-[#4A5F6B]">Дансны дугаар</p>
              <p className="text-xl font-extrabold tabular-nums text-[#10202A]">
                {CONTACT_AND_PAYMENT_INFO.bankAccount}
              </p>
            </div>
            <button
              type="button"
              onClick={copyAccount}
              className="inline-flex items-center gap-2 min-h-11 px-4 text-sm font-extrabold text-[#0B8F7F] bg-[#D5F0EB] rounded-xl cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Хуулсан' : 'Хуулах'}
            </button>
          </div>

          {!qrFailed && (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#D2DEDA] p-4">
              <img
                src="/payment-qr.png"
                alt="Төлбөрийн QR код"
                className="w-48 h-48 object-contain"
                onError={() => setQrFailed(true)}
              />
              <p className="text-xs text-[#4A5F6B]">Банкны аппаараа QR-ыг уншуулж төлж болно.</p>
            </div>
          )}
        </div>

        <ol className="space-y-1 text-sm text-[#10202A] list-decimal pl-5">
          <li>“Бүтээж эхлэх” дарахад бүтээл үүснэ.</li>
          <li>Бэлэн болсны дараа дээрх данс руу шилжүүлж, гүйлгээний утгаа оруулна.</li>
          <li>Баталгаажмагц бүтээл бүрэн нээгдэнэ.</li>
        </ol>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-[#10202A]">
          <a
            href={`tel:${CONTACT_AND_PAYMENT_INFO.phone}`}
            className="inline-flex items-center gap-2 min-h-11"
          >
            <Phone className="w-4 h-4 text-[#0B8F7F]" />
            <span className="tabular-nums">{CONTACT_AND_PAYMENT_INFO.phone}</span>
          </a>
          <span>FB: {CONTACT_AND_PAYMENT_INFO.facebook}</span>
          <span>IG: {CONTACT_AND_PAYMENT_INFO.instagram}</span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 px-5 font-extrabold text-[#10202A] border-2 border-[#D2DEDA] rounded-xl cursor-pointer"
          >
            Болих
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-12 px-5 font-extrabold text-white bg-[#0B8F7F] shadow-[0_4px_0_#08695D] rounded-xl cursor-pointer"
          >
            Ойлголоо, бүтээж эхлэх
          </button>
        </div>
      </div>
    </div>
  );
}
