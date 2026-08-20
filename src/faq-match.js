export function normalizeForMatch(value) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toBigrams(value) {
  const compact = value.replace(/\s/g, "");
  const grams = new Set();
  for (let index = 0; index < compact.length - 1; index += 1) {
    grams.add(compact.slice(index, index + 2));
  }
  return grams;
}

export function findClosestFaq(query, faqs) {
  const normalizedQuery = normalizeForMatch(query);
  if (!normalizedQuery) return null;

  const queryTokens = normalizedQuery.split(" ").filter((token) => token.length >= 2);
  const queryBigrams = toBigrams(normalizedQuery);

  const matches = faqs.map((faq) => {
    const normalizedQuestion = normalizeForMatch(faq.question);
    if (normalizedQuestion.includes(normalizedQuery) || normalizedQuery.includes(normalizedQuestion)) {
      return { faq, score: 1 };
    }

    const tokenScore = queryTokens.length
      ? queryTokens.filter((token) => normalizedQuestion.includes(token)).length / queryTokens.length
      : 0;
    const questionBigrams = toBigrams(normalizedQuestion);
    const sharedBigrams = [...queryBigrams].filter((gram) => questionBigrams.has(gram)).length;
    const bigramScore = queryBigrams.size ? sharedBigrams / queryBigrams.size : 0;

    return { faq, score: Math.max(tokenScore, bigramScore * 0.8) };
  });

  matches.sort((left, right) => right.score - left.score);
  return matches[0]?.score >= 0.34 ? matches[0].faq : null;
}
