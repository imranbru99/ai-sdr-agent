const SIZE_POINTS: Record<string, number> = {
  "1-10": 22,
  "11-50": 40,
  "51-200": 58,
  "201-1000": 76,
  "1000+": 90,
};

const SOURCE_POINTS: Record<string, number> = {
  inbound: 94,
  referral: 84,
  partner: 72,
  event: 63,
  linkedin: 48,
  outbound: 34,
};

const SENIORITY_RULES: { pattern: RegExp; points: number }[] = [
  { pattern: /\b(chief|ceo|cto|cfo|cro|coo|cmo|ciso|founder|co-founder|owner)\b/i, points: 100 },
  { pattern: /\b(svp|evp|vp|vice president)\b/i, points: 86 },
  { pattern: /\b(head of|director)\b/i, points: 72 },
  { pattern: /\b(account executive|manager|lead)\b/i, points: 54 },
  { pattern: /\b(principal|senior|sr\.)\b/i, points: 42 },
  { pattern: /\b(specialist|coordinator|analyst|consultant)\b/i, points: 30 },
  { pattern: /\b(associate|assistant|intern|junior)\b/i, points: 16 },
];

export function seniorityPoints(title: string) {
  for (const rule of SENIORITY_RULES) {
    if (rule.pattern.test(title)) return rule.points;
  }
  return 24;
}

export function computeLeadScore(input: { title: string; companySize: string; source: string }) {
  const seniority = seniorityPoints(input.title);
  const size = SIZE_POINTS[input.companySize] ?? 36;
  const source = SOURCE_POINTS[input.source.toLowerCase()] ?? 36;
  const score = Math.max(0, Math.min(100, Math.round(seniority * 0.45 + size * 0.35 + source * 0.2)));
  return { score, seniority, size, source };
}
