/**
 * ai/tokenizer.js - Cleans and splits text into normalized word tokens.
 * Talks to: ai/naiveBayes.js, ai/tfidf.js, ai/sentiment.js, ai/summarizer.js.
 */

// Common English stop words that carry little meaning for classification
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when',
  'at', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'to', 'with',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may',
  'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'me',
  'my', 'we', 'our', 'you', 'your', 'he', 'she', 'it', 'they', 'them',
  'their', 'what', 'which', 'who', 'whom', 'how', 'why', 'where', 'all',
  'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
  'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'about',
]);

/**
 * Simple suffix stemmer that strips common endings (ing, ed, ly, s)
 * so words like "charging" and "charged" map closer together.
 * @param {string} word - Lowercase word
 * @returns {string} Stemmed word
 */
function stemWord(word) {
  if (word.length <= 3) return word;
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('ly') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
  return word;
}

/**
 * Tokenizes text: lowercase -> strip punctuation -> split -> remove stop words -> stem.
 * @param {string} text - Input text
 * @returns {string[]} Array of cleaned, stemmed tokens
 */
function tokenize(text) {
  if (!text || typeof text !== 'string') return [];

  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const words = cleaned.split(' ');
  const tokens = [];

  for (const word of words) {
    if (word.length > 1 && !STOP_WORDS.has(word)) {
      tokens.push(stemWord(word));
    }
  }

  return tokens;
}

/**
 * Tokenizes text WITHOUT removing stop words or stemming (used by sentiment.js
 * so negation words like "not" and "never" are preserved).
 * @param {string} text - Input text
 * @returns {string[]} Array of lowercase words
 */
function tokenizeRaw(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

module.exports = { tokenize, tokenizeRaw, stemWord };
