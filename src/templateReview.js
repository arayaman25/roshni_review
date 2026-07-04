// ─────────────────────────────────────────────────────────────
// Free, offline review generator.
// Builds a natural-sounding review using ONLY the customer's
// answers. No AI call, no API key, zero running cost.
// Every phrase pool is written to sound like a person typing a
// quick Google review, and regenerating re-rolls the choices.
// ─────────────────────────────────────────────────────────────

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const maybe = (p) => Math.random() < p;

// Openers keyed by rating band. {p} = product.
const OPENERS = {
  high: [
    "Got {p} from Roshni Electronics and I'm happy with it.",
    "Bought {p} from here recently. Good decision.",
    "Picked up {p} from this shop and it's been great so far.",
    "Went in for {p} and came out satisfied.",
    "{P} from Roshni Electronics, no complaints so far.",
  ],
  mid: [
    "Bought {p} from Roshni Electronics. Decent experience overall, with a few things to note.",
    "Got {p} here. It was okay, some good and some not so good.",
    "Went for {p}. The visit was fine but not perfect.",
    "Picked up {p} from this shop. Mixed feelings honestly.",
  ],
  low: [
    "Bought {p} from Roshni Electronics and honestly I expected better.",
    "Got {p} here and the experience left me disappointed.",
    "Went in for {p} but the visit didn't go well.",
    "Not a great experience buying {p} from this shop.",
  ],
};

const STAFF = {
  "Very friendly & helpful": [
    "The staff were really friendly and helped me properly.",
    "Staff was very helpful, answered all my questions without rushing me.",
    "The people there were genuinely helpful and patient.",
  ],
  "Polite and professional": [
    "Staff was polite and professional.",
    "The staff behaved well and knew their stuff.",
  ],
  "Just okay": [
    "Staff was okay, nothing special.",
    "The staff were fine but not very engaging.",
  ],
  "Could be better": [
    "The staff behavior could be better though.",
    "Staff wasn't very helpful, which was a letdown.",
    "The staff seemed uninterested, that needs improvement.",
  ],
};

const QUALITY = {
  Excellent: [
    "Product quality is excellent.",
    "The quality is really good, feels solid.",
    "Quality wise, top quality stuff.",
  ],
  Good: ["Quality is good for what I paid.", "The product quality is good."],
  Average: [
    "Product quality is average, does the job.",
    "Quality is just about okay.",
  ],
  "Below expectations": [
    "The product quality was below what I expected.",
    "Quality is disappointing for the price.",
  ],
};

const PRICE = {
  "Great value": [
    "Pricing was great, better than what I saw elsewhere.",
    "Got a really good price too.",
  ],
  "Fair price": ["Price was fair.", "Pricing is reasonable."],
  "Slightly expensive": [
    "Prices are a bit on the higher side.",
    "Felt slightly expensive compared to other shops.",
  ],
  Overpriced: [
    "The prices are too high in my opinion.",
    "Felt overpriced for what you get.",
  ],
};

const EXPERIENCE = {
  "Very smooth": [
    "The whole process was quick and smooth.",
    "Billing and everything was quick, in and out fast.",
  ],
  "Mostly smooth": ["Everything went mostly smoothly."],
  "A few hiccups": [
    "There were a few hiccups during the purchase but nothing major.",
    "Billing took longer than it should have.",
  ],
  Frustrating: [
    "The buying process itself was frustrating and slow.",
    "Too much waiting and confusion during the purchase.",
  ],
};

const RECOMMEND = {
  Definitely: [
    "Would recommend this shop.",
    "I'd tell friends and family to shop here.",
    "Will be coming back for sure.",
  ],
  Probably: [
    "Would probably recommend it.",
    "I'd likely suggest this place to others.",
  ],
  "Not sure": ["Not sure yet if I'd recommend it."],
  No: [
    "Can't really recommend it based on my visit.",
    "I wouldn't recommend it unless things improve.",
  ],
};

function cleanFragment(text, prefixPool) {
  const t = text.trim().replace(/\s+/g, " ");
  if (!t) return null;
  const body = t.replace(/[.?!]+$/, "");
  const sentence = pick(prefixPool).replace("{x}", body);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export function generateTemplateReview(answers) {
  const rating = Number(answers.rating) || 3;
  const band = rating >= 4 ? "high" : rating === 3 ? "mid" : "low";
  const product = (answers.product || "a product").trim().replace(/[.?!]+$/, "");

  const opener = pick(OPENERS[band])
    .replace("{p}", product)
    .replace("{P}", product.charAt(0).toUpperCase() + product.slice(1));

  // Middle fragments — collect what the customer actually said,
  // then keep a natural-feeling subset instead of listing everything.
  const middles = [];
  if (answers.quality && QUALITY[answers.quality]) middles.push(pick(QUALITY[answers.quality]));
  if (answers.staff && STAFF[answers.staff]) middles.push(pick(STAFF[answers.staff]));
  if (answers.price && PRICE[answers.price]) middles.push(pick(PRICE[answers.price]));
  if (answers.experience && EXPERIENCE[answers.experience]) middles.push(pick(EXPERIENCE[answers.experience]));

  // Shuffle and keep 2-3 so it doesn't read like a checklist.
  middles.sort(() => Math.random() - 0.5);
  let kept = middles.slice(0, middles.length > 2 && maybe(0.6) ? 3 : Math.min(2, middles.length));

  // Things they liked / want improved, in their own words.
  const liked = answers.liked && answers.liked.trim()
    ? cleanFragment(answers.liked, [
        "What I liked most was {x}.",
        "Best part for me was {x}.",
        "{x} really stood out.",
      ])
    : null;

  const improve = answers.improve && answers.improve.trim()
    ? cleanFragment(answers.improve, [
        "One thing they should improve is {x}.",
        "Only issue was {x}.",
        "If I had to point out something, {x} could be better.",
      ])
    : null;

  const closer = answers.recommend && RECOMMEND[answers.recommend]
    ? pick(RECOMMEND[answers.recommend])
    : null;

  let parts = [opener, ...kept];
  if (liked) parts.splice(1 + Math.floor(Math.random() * kept.length), 0, liked);
  if (improve) parts.push(improve);
  if (closer) parts.push(closer);

  let review = parts.join(" ");

  // Keep within 40-120 words. Add remaining fragments if short,
  // trim optional ones if long.
  const words = () => review.trim().split(/\s+/).filter(Boolean).length;
  let spareIdx = kept.length;
  while (words() < 40 && spareIdx < middles.length) {
    const extra = middles[spareIdx++];
    if (!review.includes(extra)) review = review.replace(closer || /$/, extra + " " + (closer || "")).trim();
  }
  if (words() < 40) {
    const pad = band === "high"
      ? "For anyone nearby looking for electronics, this shop is worth checking out based on my visit."
      : band === "mid"
      ? "It wasn't a bad visit, just a few things that could be handled better next time."
      : "Sharing this honestly so the shop knows where things went wrong and others know what to expect.";
    review = review + " " + pad;
  }
  while (words() > 120 && parts.length > 3) {
    parts.splice(parts.length - 2, 1);
    review = parts.join(" ");
  }

  return review.replace(/\s+/g, " ").trim();
}
