import { useEffect, useState } from "react";
import { getTimingLabel } from "../utils/wishTemplates.js";

function WishPreviewCard({
  formattedDate,
  friendName,
  message,
  timing,
  repeatYearly,
  defaultChannel = "whatsapp",
  recipientEmail = "",
  recipientWhatsapp = "",
}) {
  const [channel, setChannel] = useState(defaultChannel);

  useEffect(() => {
    setChannel(defaultChannel);
  }, [defaultChannel]);

  const isWhatsApp = channel === "whatsapp";

  const displayName = friendName.trim() || "friend";
  const displayDate = formattedDate || "Pick a date";
  const displayMessage =
    message.trim() || `Happy Birthday ${displayName}! 🎂`;
  const timingLabel = getTimingLabel(timing);

  return (
    <div
      aria-label="Live preview"
      className="h-full flex flex-col rounded-[26px] border border-[#0A0A0A]/12 bg-white p-5 sm:p-6 shadow-[0_12px_30px_rgba(10,10,10,0.05)]"
    >
      {/* Top Row: Label + Channel Tabs aligned inside card */}
      <div className="flex items-center justify-between gap-4 pb-3.5 mb-4 border-b border-[#0A0A0A]/10">
        <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6E665F]">
          Preview
        </span>

        <div
          className="inline-flex rounded-full bg-[#F6F1EC] p-1 border border-[#0A0A0A]/8"
          role="tablist"
          aria-label="Preview channel"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isWhatsApp}
            onClick={() => setChannel("whatsapp")}
            className={`rounded-full px-3.5 py-1 text-[11.5px] font-extrabold uppercase tracking-[0.04em] cursor-pointer transition-colors ${
              isWhatsApp
                ? "bg-[#0A0A0A] text-white"
                : "text-[#6E665F] hover:text-[#0A0A0A]"
            }`}
          >
            WhatsApp
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isWhatsApp}
            onClick={() => setChannel("email")}
            className={`rounded-full px-3.5 py-1 text-[11.5px] font-extrabold uppercase tracking-[0.04em] cursor-pointer transition-colors ${
              !isWhatsApp
                ? "bg-[#0A0A0A] text-white"
                : "text-[#6E665F] hover:text-[#0A0A0A]"
            }`}
          >
            Email
          </button>
        </div>
      </div>

      {/* Preview Bubble */}
      {isWhatsApp ? (
        <div className="flex-1 flex flex-col overflow-hidden rounded-[20px] bg-[#EAE2D8] border border-[#0A0A0A]/10">
          <div className="flex items-center gap-3 bg-[#075E54] px-4 py-3 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F91001] font-display text-[13px] leading-none shrink-0">
              BR
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold leading-tight truncate">
                Birthday Reminder
              </p>
              {recipientWhatsapp && (
                <p className="text-[11px] text-white/80 leading-tight truncate">
                  To: {recipientWhatsapp}
                </p>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 min-h-[210px] flex flex-col justify-start gap-4">
            <span className="mx-auto rounded-full bg-white/85 px-3.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#5C554F]">
              {displayDate}
            </span>

            <div className="ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-[#E7FFDB] px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
              <p className="whitespace-pre-wrap break-words text-[14.5px] font-medium leading-relaxed text-[#111B21]">
                {displayMessage}
              </p>
              <p className="mt-1.5 text-right text-[10.5px] font-semibold text-[#667781]">
                {timingLabel} &middot; 09:00 AM{" "}
                <span aria-hidden="true" className="text-[#53BDEB]">
                  ✓✓
                </span>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden rounded-[20px] bg-[#FAF7F4] border border-[#0A0A0A]/10">
          <div className="border-b border-[#0A0A0A]/8 bg-white px-4 py-3.5 space-y-1">
            {recipientEmail && (
              <p className="text-[12px] font-semibold text-[#6E665F] truncate">
                To: <span className="font-bold text-[#0A0A0A]">{recipientEmail}</span>
              </p>
            )}
            <p className="text-[13.5px] font-extrabold text-[#0A0A0A]">
              🎉 {displayName}&apos;s Birthday &mdash; {displayDate}
            </p>
          </div>

          <div className="flex-1 p-5 min-h-[210px] flex flex-col justify-between gap-5">
            <p className="whitespace-pre-wrap break-words text-[14.5px] font-medium leading-relaxed text-[#1F1F1F]">
              {displayMessage}
            </p>
            <p className="text-[11.5px] font-semibold text-[#8a827b]">
              {timingLabel}
              {repeatYearly ? " · Repeats yearly" : ""}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default WishPreviewCard;
