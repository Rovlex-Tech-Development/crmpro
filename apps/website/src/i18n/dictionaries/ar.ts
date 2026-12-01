import type { Dictionary } from "./en";

/**
 * Arabic copy: clear, professional Modern Standard Arabic in short sentences, as a
 * business software company would write it. No colloquial Egyptian; no word-for-word
 * translation of the English. Same shape as `en.ts`. The name is written نومو (never
 * plain نمو); the logo stays Latin. Rules: docs/website/README.md → Copy.
 */
const ar: Dictionary = {
  meta: {
    title: "نومو · كل عميل، متابعة حتى النهاية",
    description:
      "نومو نظام CRM لفرق مبيعات العقارات في مصر. لكل عميل مسؤول وخطوة تالية بموعد محدد، ويرى المدير من يتابع ومن لا يتابع. قريبًا.",
  },
  demo: {
    form: {
      name: "الاسم",
      phone: "رقم الهاتف المحمول",
      phoneHint: "سنتصل بك على هذا الرقم.",
      company: "اسم الشركة",
      teamSize: "حجم فريق المبيعات",
      optional: "اختياري",
      teamSizes: [
        { value: "1-5", label: "1–5" },
        { value: "6-15", label: "6–15" },
        { value: "16-50", label: "16–50" },
        { value: "50+", label: "+50" },
      ],
      submit: "اطلب عرضًا توضيحيًا",
      sending: "جارٍ الإرسال…",
      privacy: "نستخدم بياناتك فقط للتواصل معك بشأن نومو.",
      errors: {
        name: "اكتب اسمك.",
        phone: "اكتب رقم هاتف محمول يمكننا الاتصال به.",
        company: "اكتب اسم الشركة.",
        summary: "يرجى مراجعة الحقول المحددة أدناه.",
        failed: "تعذّر إرسال طلبك. حاول مرة أخرى، أو راسلنا على",
      },
      success: {
        title: "شكرًا لك، وصلنا طلبك.",
        text: "سنتواصل معك قريبًا لتحديد موعد العرض التوضيحي.",
      },
    },
  },
  notFound: {
    title: "هذه الصفحة غير موجودة.",
    text: "ربما يكون العنوان غير صحيح، أو نُقلت الصفحة.",
    back: "العودة إلى الصفحة الرئيسية",
  },
};

export default ar;
