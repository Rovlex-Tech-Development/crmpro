/**
 * English copy for the website. `ar.ts` must have the same shape (it is typed
 * as `Dictionary`). Copy rules live in docs/website/README.md: plain words,
 * short sentences, and claim only what the product does today.
 */
const en = {
  meta: {
    title: "Nomow · Every lead, followed through.",
    description:
      "Nomow is the CRM for real-estate sales teams in Egypt. Every lead gets an owner and a next step, and managers see who follows up. Coming soon.",
  },
  demo: {
    form: {
      name: "Your name",
      phone: "Mobile number",
      phoneHint: "We'll call you on this number.",
      company: "Company name",
      teamSize: "Sales team size",
      optional: "optional",
      teamSizes: [
        { value: "1-5", label: "1–5" },
        { value: "6-15", label: "6–15" },
        { value: "16-50", label: "16–50" },
        { value: "50+", label: "50+" },
      ],
      submit: "Request a demo",
      sending: "Sending…",
      privacy: "We only use your details to contact you about Nomow.",
      errors: {
        name: "Enter your name.",
        phone: "Enter a mobile number we can call.",
        company: "Enter your company name.",
        summary: "Please check the fields marked below.",
        failed: "We couldn't send your request. Please try again, or email us at",
      },
      success: {
        title: "Thanks, we've got it.",
        text: "We'll call you soon to arrange your demo.",
      },
    },
  },
  notFound: {
    title: "This page isn't here.",
    text: "The address may be wrong, or the page has moved.",
    back: "Back to the home page",
  },
};

export type Dictionary = typeof en;
export default en;
