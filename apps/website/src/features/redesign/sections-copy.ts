import type { Locale } from "@/i18n/config";

/**
 * Copy for the redesign's further sections (the rest comes from the site dictionaries:
 * problem, features, product, demo). Claims only what the product does today.
 */
const en = {
  nav: { screens: "Screens", faq: "FAQ" },
  problem: { arrow: "One place" },
  features: {
    spend: [
      { source: "Facebook", perLead: "142 EGP", share: 0.82 },
      { source: "Google", perLead: "205 EGP", share: 0.56 },
      { source: "Website", perLead: "64 EGP", share: 0.34 },
    ],
    perLead: "per lead",
    projects: [
      { name: "Sky Towers", leads: 42 },
      { name: "Palm Residence", leads: 31 },
      { name: "Nile View", leads: 18 },
    ],
    leads: "leads",
    audit: [
      { who: "Karim", what: "made Mona a team lead", when: "2m" },
      { who: "Nour", what: "reassigned 6 leads", when: "1h" },
      { who: "Omar", what: "changed a deal's price", when: "3h" },
    ],
  },
  screens: { swipe: "Swipe to look around" },
  audiences: {
    label: "Who it's for",
    title: "Built for the people who sell, and the people who lead them.",
    agent: {
      kicker: "For agents",
      title: "Your day, in order.",
      points: [
        "Who to call first, what's overdue, what's next.",
        "Call or WhatsApp from the lead, then log it in one tap.",
        "Your own numbers, hidden until you choose to show them.",
      ],
    },
    manager: {
      kicker: "For managers",
      title: "See who follows up.",
      points: [
        "What needs you now: overdue tasks, untouched hot leads, stuck deals.",
        "Nudge an agent or reassign leads in one click.",
        "Targets for each person and for the company.",
      ],
      shotAlt: "The manager dashboard in Nomow.",
    },
  },
  faq: {
    label: "Questions",
    title: "Good questions, plain answers.",
    items: [
      {
        q: "When can my team start using Nomow?",
        a: "Nomow opens to its first agencies soon. Book a demo and we'll call you to arrange it and tell you when your team can start.",
      },
      { q: "Does it work in Arabic?", a: "Yes. The whole app works in Arabic, right to left, and in English. Each person picks their language." },
      { q: "Can we bring the leads we already have?", a: "Yes. Import them from a CSV or Excel file. Each lead keeps its source, owner and notes." },
      {
        q: "Where do new leads come from?",
        a: "Your team can add them, and leads from your website and ad forms can arrive on their own through Nomow's inbound leads API.",
      },
      {
        q: "Can every agent see every lead?",
        a: "You decide. Roles and permissions control what each person sees and does, and an audit log records who changed what.",
      },
      { q: "How much does it cost?", a: "Pricing will be announced at launch. Tell us your team size when you book a demo, and we'll go through it with you." },
    ],
  },
  footer: {
    product: "Product",
    start: "Get started",
    contact: "Contact",
    tagline: "The CRM for real-estate sales teams in Egypt.",
    rights: "All rights reserved.",
  },
};

const ar: typeof en = {
  nav: { screens: "الشاشات", faq: "الأسئلة" },
  problem: { arrow: "مكان واحد" },
  features: {
    spend: [
      { source: "فيسبوك", perLead: "142 ج.م", share: 0.82 },
      { source: "جوجل", perLead: "205 ج.م", share: 0.56 },
      { source: "الموقع", perLead: "64 ج.م", share: 0.34 },
    ],
    perLead: "لكل عميل",
    projects: [
      { name: "سكاي تاورز", leads: 42 },
      { name: "بالم ريزيدنس", leads: 31 },
      { name: "نايل فيو", leads: 18 },
    ],
    leads: "عميل",
    audit: [
      { who: "كريم", what: "عيّن منى قائدة فريق", when: "2د" },
      { who: "نور", what: "أعاد إسناد 6 عملاء", when: "1س" },
      { who: "عمر", what: "غيّر سعر صفقة", when: "3س" },
    ],
  },
  screens: { swipe: "اسحب للتنقل في الشاشة" },
  audiences: {
    label: "لمن نومو",
    title: "لمن يبيع، ولمن يقود فريق البيع.",
    agent: {
      kicker: "للوكلاء",
      title: "يومك مرتب.",
      points: [
        "بمن تتصل أولًا، وما المتأخر، وما التالي.",
        "اتصل أو راسل على واتساب من صفحة العميل، ثم سجّل ذلك بلمسة واحدة.",
        "أرقامك الخاصة، مخفية حتى تختار إظهارها.",
      ],
    },
    manager: {
      kicker: "للمديرين",
      title: "اعرف من يتابع.",
      points: [
        "ما يحتاجك الآن: المهام المتأخرة، والعملاء الساخنون بلا تواصل، والصفقات المتوقفة.",
        "نبّه وكيلًا أو أعد إسناد العملاء بنقرة واحدة.",
        "أهداف لكل شخص وللشركة.",
      ],
      shotAlt: "لوحة المدير في نومو.",
    },
  },
  faq: {
    label: "الأسئلة",
    title: "أسئلة واضحة، وإجابات مباشرة.",
    items: [
      {
        q: "متى يمكن لفريقي بدء استخدام نومو؟",
        a: "يفتح نومو أبوابه لأوائل الوكالات قريبًا. اطلب عرضًا وسنتصل بك لترتيبه ونخبرك متى يمكن لفريقك البدء.",
      },
      { q: "هل يعمل بالعربية؟", a: "نعم. يعمل التطبيق كله بالعربية من اليمين إلى اليسار، وبالإنجليزية. يختار كل شخص لغته." },
      { q: "هل يمكننا نقل العملاء الحاليين؟", a: "نعم. استوردهم من ملف CSV أو Excel. يحتفظ كل عميل بمصدره ومسؤوله وملاحظاته." },
      {
        q: "من أين يأتي العملاء الجدد؟",
        a: "يضيفهم فريقك، ويمكن أن يصل العملاء من موقعك ونماذج إعلاناتك تلقائيًا عبر واجهة استقبال العملاء في نومو.",
      },
      {
        q: "هل يرى كل وكيل جميع العملاء؟",
        a: "القرار لك. تحدد الأدوار والصلاحيات ما يراه كل شخص وما يفعله، ويسجل سجل التدقيق من غيّر ماذا.",
      },
      { q: "كم التكلفة؟", a: "سنعلن الأسعار عند الإطلاق. أخبرنا بحجم فريقك عند طلب العرض، وسنراجعها معك." },
    ],
  },
  footer: {
    product: "المنتج",
    start: "ابدأ",
    contact: "تواصل",
    tagline: "نظام إدارة العملاء لفرق مبيعات العقارات في مصر.",
    rights: "جميع الحقوق محفوظة.",
  },
};

export type SectionsCopy = typeof en;
export const SECTIONS_COPY: Record<Locale, SectionsCopy> = { en, ar };
