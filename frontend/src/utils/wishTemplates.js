export const MAX_MESSAGE_LENGTH = 300;
export const DRAFT_STORAGE_KEY = "br_reminder_content_draft";

export const RELATIONSHIPS = [
  "Best Friend",
  "Family",
  "Partner",
  "College Squad",
  "Work",
];

export const EMOJI_BAR = [
  "🎂",
  "🎉",
  "🥳",
  "❤️",
  "✨",
  "🎁",
  "🔥",
  "😂",
  "🥂",
  "🌟",
];

export const TIMING_OPTIONS = [
  { id: "on_day", label: "On the day" },
  { id: "1_day_before", label: "1 day before" },
  { id: "3_days_before", label: "3 days before" },
  { id: "1_week_before", label: "1 week before" },
];

export const TEMPLATES_BY_VIBE = {
  "Best Friend": [
    {
      label: "Warm",
      text: "Happy Birthday {name}! ❤️ Grateful for all our laughs, late-night talks, and memories. Hope your day is truly amazing! 🎂✨",
    },
    {
      label: "Funny",
      text: "Happy Birthday {name}! 🎉 Another year older, still no wiser — and I wouldn't want it any other way! 😂 Cake's on you! 🍰",
    },
    {
      label: "Short & Sweet",
      text: "Happiest birthday, {name}! 🥳 Wishing you pure joy, big smiles, and the best year ahead! ✨",
    },
    {
      label: "Midnight Hype",
      text: "It's officially {name} day! 🔥 Drop everything and celebrate like a legend! Have the wildest birthday ever! 🥂🎉",
    },
  ],
  Family: [
    {
      label: "Warm",
      text: "Happy Birthday {name}! ❤️ Thank you for always being my biggest support and blessing. Wishing you health, peace, and joy! 🎂",
    },
    {
      label: "Funny",
      text: "Happy Birthday {name}! 😂 Still the coolest person in the family (most days). Save me the biggest slice of cake! 🎂🎁",
    },
    {
      label: "Short & Sweet",
      text: "Sending you the biggest birthday hug, {name}! ❤️ May your year shine bright! 🌟",
    },
    {
      label: "Midnight Hype",
      text: "Time to celebrate our favorite person — Happy Birthday {name}! 🎉 Wishing you nonstop laughter and happiness all year! 🥳",
    },
  ],
  Partner: [
    {
      label: "Warm",
      text: "Happy Birthday my love, {name}! ❤️ Every day with you feels special, and today I get to celebrate you even louder. 🎂✨",
    },
    {
      label: "Funny",
      text: "Happy Birthday {name}! 😂 Congrats on surviving another year of putting up with me. Your gift is... me! 🎁❤️",
    },
    {
      label: "Short & Sweet",
      text: "Happiest birthday, {name}. You mean the world to me — today and every day. ❤️✨",
    },
    {
      label: "Midnight Hype",
      text: "First to say it — Happy Birthday {name}! 🥂 Let's make today unforgettable and celebrate all weekend! 🔥🎉",
    },
  ],
  "College Squad": [
    {
      label: "Warm",
      text: "Happy Birthday {name}! 🎉 Miss our chaotic campus days and endless chai breaks. Wishing you huge wins this year! 🌟",
    },
    {
      label: "Funny",
      text: "Happy Birthday {name}! 😂 Remember when we swore we'd get our lives together after college? Anyway, treat when? 🎂🔥",
    },
    {
      label: "Short & Sweet",
      text: "HBD legend {name}! 🥳 Hope today is packed with good vibes, cake, and zero deadlines! 🎉",
    },
    {
      label: "Midnight Hype",
      text: "Squad alert! It's {name}'s birthday! 🔥 Turn the music up and let's plan the next reunion right now! 🥂🥳",
    },
  ],
  Work: [
    {
      label: "Warm",
      text: "Happy Birthday {name}! 🎉 Wishing you a fantastic day filled with happiness and a year full of exciting milestones ahead! ✨",
    },
    {
      label: "Funny",
      text: "Happy Birthday {name}! 🎂 Hope your inbox stays quiet today and your calendar is strictly blocked for cake! 😂",
    },
    {
      label: "Short & Sweet",
      text: "Warmest birthday wishes, {name}! 🥳 Enjoy your special day and the year ahead! 🌟",
    },
    {
      label: "Midnight Hype",
      text: "Cheers to {name} today! 🥂 Thanks for bringing great energy to the team — have an awesome celebration! 🎉",
    },
  ],
};

export function personalizeTemplate(text, friendName) {
  const cleanName = (friendName || "").trim() || "friend";
  return text.replaceAll("{name}", cleanName);
}

export function getTimingLabel(timingId) {
  return (
    TIMING_OPTIONS.find((opt) => opt.id === timingId)?.label || "On the day"
  );
}

export function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
}
