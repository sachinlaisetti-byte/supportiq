/**
 * ai/summarizer.js - Extractive one-line summarizer using TF-IDF sentence scoring.
 * Talks to: ai/tfidf.js and ai/tokenizer.js.
 */

const { tokenize } = require('./tokenizer');
const { computeIDF, computeTFIDFVector } = require('./tfidf');

/**
 * Splits text into sentences, scores each sentence by summed TF-IDF weight
 * (plus a small boost for the first sentence), and returns the best one
 * truncated to 150 characters.
 * For a one-sentence message, returns "subject: sentence" truncated to 150 chars.
 * @param {string} subject
 * @param {string} message
 * @returns {string}
 */
function summarizeTicket(subject, message) {
  const cleanMsg = (message || '').trim();
  const cleanSubj = (subject || '').trim();

  if (!cleanMsg) {
    return cleanSubj.slice(0, 150);
  }

  const sentences = cleanMsg
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 1) {
    const combined = cleanSubj ? `${cleanSubj}: ${cleanMsg}` : cleanMsg;
    return combined.length > 150 ? `${combined.slice(0, 147)}...` : combined;
  }

  const corpusTokens = sentences.map((s) => tokenize(s));
  const idf = computeIDF(corpusTokens);

  let bestSentence = sentences[0];
  let bestScore = -1;

  sentences.forEach((sentence, index) => {
    const vec = computeTFIDFVector(sentence, idf);
    let score = Object.values(vec).reduce((sum, val) => sum + val, 0);
    // Slight position boost for the opening sentence
    if (index === 0) score *= 1.15;

    if (score > bestScore) {
      bestScore = score;
      bestSentence = sentence;
    }
  });

  return bestSentence.length > 150 ? `${bestSentence.slice(0, 147)}...` : bestSentence;
}

module.exports = { summarizeTicket };
