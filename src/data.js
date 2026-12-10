// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to update the page. Everything below is content.
//  Lines marked TODO need real values before going live.
// ─────────────────────────────────────────────────────────────

export const SITE = {
  brand: 'FGIIT Fitness Academy',
  whatsapp: '', // TODO: WhatsApp number with country code, digits only, e.g. '9198XXXXXXXX'
  phone: '', // TODO
  address: 'FGIIT Academy, Surat', // TODO: full street address
  mapsUrl: 'https://maps.google.com/?q=FGIIT+Academy+Surat', // TODO
  // Bookings and payments go through the FG API (Razorpay: Gomzi Consulting). Orders show in Gomzi admin > FGIIT > All Order.
  api: 'https://api.fggroup.in/public/v1/fgiit-workshop',
  links: { terms: '#', privacy: '#', refund: '#' },
};

export const WORKSHOP = {
  slug: 'nutrition',
  name: 'Healthy & Weight Loss Recipes Workshop',
  short: 'Healthy Recipes',
  price: 1999,
  earlyBirdOff: 1000, // early bird = ₹999
  earlyBirdDays: 10,
  hours: 8,
  format: '1-day workshop with certificate',
  timeLabel: '9:30 AM – 5:30 PM',
  seatsTotal: 25,
  // TODO: real batch dates (YYYY-MM-DD)
  batches: [
    { id: '2027-01-31', date: '2027-01-31', seatsTaken: 0 },
    { id: '2027-03-07', date: '2027-03-07', seatsTaken: 0 },
  ],
};

export const DIETITIAN = {
  name: 'Princy Hiren Rasania',
  role: 'Dietitian',
  photo: './princy-hiren-rasania.png',
  photoAlt: 'Princy Hiren Rasania, dietitian',
  photoPos: '50% 12%',
};

export const TESTIMONIALS = [];

// Add approved photos from the live session here: { src, alt, caption }.
// Shoot the dietitian explaining and cooking in a lab coat and apron, plus Jairam's session.
export const WORKSHOP_PHOTOS = [];

export const PROBLEMS = [
  "People know what to eat. They don't know how to make it taste good every day.",
  'Bland diet food lasts two weeks. Then the old habits come back.',
  'Cook it once with someone who knows, and healthy food becomes the default.',
];

export const SWAPS = [
  { from: 'Oil', to: 'Measured spoons, non-stick & air-frying', d: 'Same crunch and colour, a fraction of the oil. You learn how much is enough, and how to measure it.' },
  { from: 'Sugar', to: 'Dates, fruit & natural sweetness', d: 'Desserts and drinks that still taste like a treat, sweetened smartly and in sensible amounts.' },
  { from: 'Maida', to: 'Whole wheat, oats & millet flours', d: 'Rotis, chillas and bakes with more fibre and protein, and the texture people actually like.' },
];

// Illustrative only — every recipe in the e-book comes with a card like this.
export const SAMPLE_MACROS = {
  dish: 'Moong dal chilla with paneer',
  serving: '2 chillas',
  kcal: 320,
  protein: 22,
  carbs: 34,
  fat: 10,
};

export const OUTCOMES = [
  { t: 'Read a recipe in macros', d: 'Calories, protein, carbs and fat for any dish you cook.' },
  { t: 'Make smart swaps', d: 'Replace oil, sugar and maida without losing the taste.' },
  { t: 'Cook healthier Indian food', d: 'Lighter vegetarian and non-vegetarian recipes for everyday meals and snacks.' },
  { t: 'Meal prep in less time', d: 'Plan, cook and portion a week of meals.' },
  { t: 'Recipes for every meal', d: 'Breakfasts, lunches, dinners, snacks, desserts and shakes.' },
  { t: 'Take 30–50 recipes home', d: 'An e-book with macros for every dish, plus a sample meal plan.' },
];

export const CATEGORIES = ['High-protein breakfasts', 'Weight-loss lunch & dinner', 'Healthy snacks', 'Guilt-free desserts', 'Pre & post-workout drinks'];

export const AUDIENCE = [
  { t: 'Nutrition students', d: 'Turn theory into food people will actually eat.' },
  { t: 'Trainers', d: 'Give clients recipes, not just a calorie number.' },
  { t: 'Home cooks', d: 'Feed the family lighter, without complaints.' },
  { t: 'Anyone losing weight', d: 'Food you will still enjoy in month three.' },
];

export const SCHEDULE = [
  { time: '9:30', course: 'Starter', title: 'Calories, macros & healthy swaps' },
  { time: '11:00', course: 'Starter', title: 'Indian dishes made lighter, meal prep' },
  { time: '12:30', course: 'Lunch', title: 'Lunch break (1 hr)' },
  { time: '1:30', course: 'Main', title: 'Live cooking: veg & non-veg recipes' },
  { time: '3:30', course: 'Dessert', title: 'Snacks, desserts & workout drinks' },
  { time: '5:00', course: 'To go', title: 'Q&A and certificates' },
];

export const INCLUDES = [
  'Recipe e-book: 30–50 recipes with macros',
  'Sample weekly meal plan',
  'FGIIT Certificate of Participation',
  'Access to the batch WhatsApp community',
];

// Every workshop's batches, so a combo can pick a date for each one. Keep in step with each page's WORKSHOP.batches
// and fg-api src/controllers/public/fgiit-workshop/catalog.js. Live seats come from the API when it answers.
export const WORKSHOP_DATES = {
  cupping: { short: 'Cupping & Recovery', batches: ['2027-01-10', '2027-02-14'] },
  peptide: { short: 'Peptide Science', batches: ['2027-01-17', '2027-02-21'] },
  strength: { short: 'Weightlifting & Powerlifting', batches: ['2027-01-24', '2027-02-28'] },
  nutrition: { short: 'Healthy Recipes', batches: ['2027-01-31', '2027-03-07'] },
};

export const COMBOS = [{ id: 'all-4', workshops: ['cupping', 'peptide', 'strength', 'nutrition'], name: 'All 4 workshops', includes: 'Cupping · Peptide · Strength · Nutrition', price: 2499, was: 4000 }];

export const FAQS = [
  { q: 'Do I need to be good at cooking?', a: 'No. The recipes are simple, and every step is shown live.' },
  { q: 'Are both veg and non-veg options available?', a: 'Yes. The workshop covers vegetarian and non-vegetarian recipes. Choose Veg or Non-veg for each attendee when you book so the team knows your preference.' },
  { q: 'What should I bring?', a: 'A notebook and an appetite. Aprons, ingredients and equipment are provided.' },
  { q: 'Is lunch included?', a: "There's a 1-hour lunch break. Lunch isn't included in the fee, but you get to taste the dishes cooked live." },
  { q: 'What certificate will I get?', a: 'An FGIIT Certificate of Participation at the end of this 1-day workshop.' },
  { q: 'Can I pay in parts or as a group?', a: 'Coming as 3 or more? Choose the number of seats when you book and each seat gets 10% off automatically. One payment covers everyone.' },
  { q: 'Can I get a refund?', a: 'No. Workshop fees are non-refundable once your seat is booked.' },
  { q: 'Where is the venue?', a: 'FGIIT Academy, Surat. The exact address, map and parking details are sent with your ticket.' },
];
