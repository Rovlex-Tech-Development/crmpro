import type { Locale } from "@/i18n/config";

/**
 * Copy for the redesign prototype (/[locale]/preview). Moves into the dictionaries once the
 * design is approved. Claims only what the product does today (docs/website/README.md).
 */
const en = {
  nav: { product: "Product", how: "How it works", features: "Features", demo: "Book a demo", signIn: "Sign in" },
  hero: {
    badge: "Coming soon",
    badgeText: "The CRM for real-estate sales teams in Egypt",
    badgeShort: "CRM for real-estate teams",
    // The headline with two inline pieces: a photo chip after the first word, a live chip after "followed".
    titleStart: "Every",
    titleMiddle: "lead,",
    titleFollowed: "followed",
    titleEnd: "through.",
    lede: "Nomow gives every lead an owner and a next step with a date. Your agents know who to call today, and you see who is following up.",
    primary: "Book a demo",
    secondary: "See how it works",
    chipCalling: "Calling",
    chipDone: "Done",
    shotAlt: "An agent's Today page in Nomow: the next follow-up, overdue tasks and this month's targets.",
    toastNew: "New lead",
    toastSource: "Facebook ad · Sheikh Zayed",
    toastAssigned: "Assigned to Nour",
    toastNext: "Call tomorrow, 11:00",
  },
  bento: {
    label: "How it works",
    title: "Every lead has an owner. Every owner knows what's next.",
    lede: "No more sheets, group chats and notebooks. One place where each lead is followed until it closes.",
    flow: {
      title: "From the ad to the agent, in seconds",
      text: "Leads from your ads, website and walk-ins land in Nomow, get an owner and a next step with a date.",
      steps: [
        { kicker: "New lead", main: "Mohamed Samir", meta: "Facebook ad · Hot" },
        { kicker: "Owner", main: "Nour El-Sayed", meta: "Assigned automatically" },
        { kicker: "Next step", main: "Call tomorrow, 11:00", meta: "On Nour's Today page" },
      ],
    },
    nudge: {
      title: "Nudge in one click",
      text: "See who is behind and nudge them. The reminder lands at the top of their day.",
      agents: [
        { name: "Yasmin Tarek", meta: "43 overdue" },
        { name: "Omar Khaled", meta: "24 overdue" },
        { name: "Mona Adel", meta: "24 overdue" },
      ],
      action: "Nudge",
      done: "Nudged",
      toast: "3 nudges sent · they'll see them in Today",
    },
    target: {
      title: "Money against target",
      text: "Revenue, commission and reservations this month, against your targets.",
      rows: [
        { label: "Revenue", value: "233.7M EGP", fill: 0.82, behind: false },
        { label: "Commission", value: "5M EGP", fill: 0.58, behind: true },
        { label: "Reservations", value: "38", fill: 0.71, behind: false },
      ],
      behind: "Behind",
      onTrack: "On track",
      ofTarget: "of target",
    },
    arabic: {
      title: "Arabic and English",
      text: "The whole app works right to left. Each person picks their language.",
      sample: "متابعة العرض",
      sampleMeta: "نسمة فوزي · ساخن",
      sampleOwn: "Follow up on the offer",
      sampleOwnMeta: "Nesma Fawzy · Hot",
      hoverHint: "Hover to switch",
    },
  },
};

const ar: typeof en = {
  nav: { product: "المنتج", how: "طريقة العمل", features: "المزايا", demo: "اطلب عرضًا", signIn: "تسجيل الدخول" },
  hero: {
    badge: "قريبًا",
    badgeText: "نظام إدارة العملاء لفرق مبيعات العقارات في مصر",
    badgeShort: "لفرق مبيعات العقارات",
    titleStart: "كل",
    titleMiddle: "عميل،",
    titleFollowed: "متابعة",
    titleEnd: "حتى النهاية.",
    lede: "يمنح نومو كل عميل مسؤولًا وخطوة تالية بموعد محدد. يعرف وكلاؤك بمن يتصلون اليوم، وترى أنت من يتابع ومن لا يتابع.",
    primary: "اطلب عرضًا",
    secondary: "شاهد طريقة العمل",
    chipCalling: "جارٍ الاتصال",
    chipDone: "تم",
    shotAlt: "صفحة اليوم لوكيل في نومو: المتابعة التالية والمهام المتأخرة وأهداف الشهر.",
    toastNew: "عميل جديد",
    toastSource: "إعلان فيسبوك · الشيخ زايد",
    toastAssigned: "أُسند إلى نور",
    toastNext: "اتصال غدًا، 11:00",
  },
  bento: {
    label: "طريقة العمل",
    title: "لكل عميل مسؤول، ولكل مسؤول خطوة تالية.",
    lede: "لا جداول ولا مجموعات محادثة ولا دفاتر بعد اليوم. مكان واحد يُتابَع فيه كل عميل حتى إتمام الصفقة.",
    flow: {
      title: "من الإعلان إلى الوكيل في ثوانٍ",
      text: "تصل العملاء من إعلاناتك وموقعك وزيارات المكتب إلى نومو، ويحصل كل منهم على مسؤول وخطوة تالية بموعد.",
      steps: [
        { kicker: "عميل جديد", main: "محمد سمير", meta: "إعلان فيسبوك · ساخن" },
        { kicker: "المسؤول", main: "نور السيد", meta: "إسناد تلقائي" },
        { kicker: "الخطوة التالية", main: "اتصال غدًا، 11:00", meta: "في صفحة اليوم لدى نور" },
      ],
    },
    nudge: {
      title: "تنبيه بنقرة واحدة",
      text: "اعرف من تأخر ونبّهه. يظهر التذكير في أعلى يومه.",
      agents: [
        { name: "ياسمين طارق", meta: "43 متأخرة" },
        { name: "عمر خالد", meta: "24 متأخرة" },
        { name: "منى عادل", meta: "24 متأخرة" },
      ],
      action: "تنبيه",
      done: "تم التنبيه",
      toast: "أُرسلت 3 تنبيهات · ستظهر في صفحة اليوم",
    },
    target: {
      title: "المبيعات مقابل الهدف",
      text: "الإيرادات والعمولات والحجوزات هذا الشهر مقارنة بأهدافك.",
      rows: [
        { label: "الإيرادات", value: "233.7 مليون ج.م", fill: 0.82, behind: false },
        { label: "العمولات", value: "5 ملايين ج.م", fill: 0.58, behind: true },
        { label: "الحجوزات", value: "38", fill: 0.71, behind: false },
      ],
      behind: "متأخر",
      onTrack: "على المسار",
      ofTarget: "من الهدف",
    },
    arabic: {
      title: "العربية والإنجليزية",
      text: "يعمل التطبيق كله من اليمين إلى اليسار. يختار كل شخص لغته.",
      sample: "Follow up on the offer",
      sampleMeta: "Nesma Fawzy · Hot",
      sampleOwn: "متابعة العرض",
      sampleOwnMeta: "نسمة فوزي · ساخن",
      hoverHint: "مرّر المؤشر للتبديل",
    },
  },
};

export type RedesignCopy = typeof en;
export const REDESIGN_COPY: Record<Locale, RedesignCopy> = { en, ar };
