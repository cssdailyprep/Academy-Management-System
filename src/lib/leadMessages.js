// Ready-to-send WhatsApp messages for brand-new leads.
// Single source for the Lead Messages page and the SYB Agent so the greeting,
// course list, free-demo ask, and monthly fee plans always read identically
// everywhere a lead message is copied. Fee lines are derived from
// ACADEMY_FEE_PLANS (the same tiers shown on Payment Details) so the two
// screens can never drift apart.

import { ACADEMY_FEE_PLANS, ACADEMY_PAYMENT_DETAILS } from './constants.js';

export const LEAD_MESSAGE_SECTIONS = [
  {
    key: 'greeting',
    label: 'Greeting',
    title: 'Greeting & intro',
    description: 'Assalamu Alaikum with a short welcome for our online Quran classes.',
  },
  {
    key: 'courses',
    label: 'Course info',
    title: 'Course info',
    description: 'Our Courses list — every academy program in one copy-paste block.',
  },
  {
    key: 'demo',
    label: 'Free demo booking details',
    title: 'Free demo booking details',
    description: 'The free first demo, the details we ask for, and the Zoom note.',
  },
  {
    key: 'payment',
    label: 'Payment info',
    title: 'Payment info (monthly fee plans)',
    description: 'SYB Hedayat Academy monthly fee plans, ready to paste as-is.',
  },
];

export const LEAD_MESSAGE_DEFAULT_INCLUDE = {
  greeting: true,
  courses: true,
  demo: true,
  payment: true,
};

const cleanName = (name) =>
  String(name || '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export function leadGreetingText(name = '') {
  const clean = cleanName(name);
  return `${clean ? `*Assalamu Alaikum, ${clean}!*` : '*Assalamu Alaikum!*'}\n\nWe provide *online Quran classes*.`;
}

export function leadCoursesText() {
  return [
    '*Our Courses:*',
    '- Manzil-e-Huroof (Noorani Qaida – Quran reading basics)',
    '- Bayaan-ul-Quran (Recitation & pronunciation)',
    '- Tarteel-ul-Quran (Tajweed & fluency)',
    '- Faham-ul-Quran (Translation & Tafseer)',
    '- Dirasaat-ul-Islamiyaah (Islamic Studies)',
    '- Ilm-ul-Hadees (Hadith & Seerah)',
    '- Lisaan-ul-Arab (Arabic Language)',
  ].join('\n');
}

export function leadDemoDetailsText() {
  return [
    '- *First demo class is FREE*',
    '- After you are satisfied with the demo, you will be enrolled as our regular student',
    '- Regular classes are paid',
    '',
    'To book your free demo, please share the following details:',
    '',
    '*Name:*',
    '*Age:*',
    '*Preference (Male/Female teacher, Urdu/English medium):*',
    '*Preferred demo date & time:*',
    '',
    "We will check our teachers' availability and schedule your demo accordingly.",
    '',
    '*Please make sure Zoom is installed on your device before the demo class.*',
    '',
    'Looking forward to hearing from you!',
  ].join('\n');
}

export function leadPaymentText() {
  return [
    `${ACADEMY_PAYMENT_DETAILS.academyName} — Monthly Fee Plans:`,
    ...ACADEMY_FEE_PLANS.map((plan) => `- ${plan.label}: ${plan.formatted}`),
  ].join('\n');
}

export function leadSectionText(key, { name = '' } = {}) {
  switch (key) {
    case 'greeting':
      return leadGreetingText(name);
    case 'courses':
      return leadCoursesText();
    case 'demo':
      return leadDemoDetailsText();
    case 'payment':
      return leadPaymentText();
    default:
      return '';
  }
}

/**
 * Resolves which parts to include from either a page include-object
 * ({ greeting, courses, demo, payment }) or an SYB Agent action shape
 * ({ sections: ['greeting', ...], includeGreeting, includeCourses /
 * includeCourseInfo, includeDemoDetails / includeDemo, includePayment /
 * includeFee }). Missing flags default ON so a bare "prepare the message"
 * request yields the full intro; an explicit sections list wins outright.
 */
export function resolveLeadMessageIncludes(source = {}) {
  const input = source && typeof source === 'object' ? source : {};
  if (Array.isArray(input.sections)) {
    const wanted = new Set(input.sections.filter(Boolean).map((s) => String(s).toLowerCase()));
    return {
      greeting: wanted.has('greeting'),
      courses: wanted.has('courses') || wanted.has('course') || wanted.has('courseinfo') || wanted.has('course-info'),
      demo: wanted.has('demo') || wanted.has('demodetails') || wanted.has('demo-details'),
      payment: wanted.has('payment') || wanted.has('fee') || wanted.has('fees') || wanted.has('paymentinfo') || wanted.has('payment-info'),
    };
  }
  const pick = (...values) => {
    for (const value of values) {
      if (typeof value === 'boolean') return value;
    }
    return true;
  };
  return {
    greeting: pick(input.greeting, input.includeGreeting),
    courses: pick(input.courses, input.courseInfo, input.includeCourses, input.includeCourseInfo),
    demo: pick(input.demo, input.demoDetails, input.includeDemo, input.includeDemoDetails),
    payment: pick(input.payment, input.paymentInfo, input.feeInfo, input.includePayment, input.includePaymentInfo, input.includeFee, input.includeFeeInfo),
  };
}

/**
 * Builds the combined WhatsApp message. When `include` is given as a plain
 * page object, only its truthy keys are used (missing keys are off). When it
 * is omitted, every part is included.
 */
export function buildLeadMessageText({ name = '', include } = {}) {
  const parts = LEAD_MESSAGE_SECTIONS.filter((section) =>
    include ? Boolean(include[section.key]) : true
  ).map((section) => leadSectionText(section.key, { name }));
  return parts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Leads that still need a first message, newest first. */
export function getNewLeads(data = {}) {
  const leads = Array.isArray(data?.leads) ? data.leads : [];
  return leads
    .filter((lead) => !lead?.status || lead.status === 'New')
    .slice()
    .sort(
      (a, b) =>
        String(b.created || '').localeCompare(String(a.created || '')) ||
        String(a.name || '').localeCompare(String(b.name || ''))
    );
}
