/**
 * ai/tfidf.js - Computes TF-IDF vectors and Cosine Similarity between texts.
 * Talks to: ai/tokenizer.js, ai/summarizer.js, ai/replyEngine.js, ai/aiEngine.js.
 *
 * Math in simple words:
 * - TF (Term Frequency): how often a word appears in a document.
 * - IDF (Inverse Document Frequency): log(totalDocs / (1 + docsContainingWord)).
 *   Rare words get a higher weight; common words get a lower weight.
 * - Cosine Similarity: dotProduct(A, B) / (||A|| * ||B||), returns 0 to 1.
 */

const { tokenize } = require('./tokenizer');

/**
 * Computes Term Frequency (TF) map for a list of tokens.
 * @param {string[]} tokens
 * @returns {Object<string, number>}
 */
function computeTF(tokens) {
  const tf = {};
  const len = tokens.length || 1;
  for (const token of tokens) {
    tf[token] = (tf[token] || 0) + 1;
  }
  for (const token of Object.keys(tf)) {
    tf[token] = tf[token] / len;
  }
  return tf;
}

/**
 * Computes Inverse Document Frequency (IDF) across a corpus of token arrays.
 * @param {string[][]} corpusTokens - Array of tokenized documents
 * @returns {Object<string, number>}
 */
function computeIDF(corpusTokens) {
  const idf = {};
  const totalDocs = corpusTokens.length || 1;
  const docFreq = {};

  for (const tokens of corpusTokens) {
    const unique = new Set(tokens);
    for (const token of unique) {
      docFreq[token] = (docFreq[token] || 0) + 1;
    }
  }

  for (const [token, count] of Object.entries(docFreq)) {
    idf[token] = Math.log((totalDocs + 1) / (count + 1)) + 1;
  }

  return idf;
}

/**
 * Builds a TF-IDF vector (sparse map) for a single text given an IDF map.
 * @param {string} text
 * @param {Object<string, number>} idf
 * @returns {Object<string, number>}
 */
function computeTFIDFVector(text, idf) {
  const tokens = tokenize(text);
  const tf = computeTF(tokens);
  const vector = {};

  for (const [token, tfVal] of Object.entries(tf)) {
    const idfVal = idf[token] || 1;
    vector[token] = tfVal * idfVal;
  }

  return vector;
}

/**
 * Computes Cosine Similarity (0 to 1) between two sparse vectors.
 * @param {Object<string, number>} vecA
 * @param {Object<string, number>} vecB
 * @returns {number}
 */
function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const val of Object.values(vecA)) {
    magA += val * val;
  }
  for (const val of Object.values(vecB)) {
    magB += val * val;
  }

  for (const [key, valA] of Object.entries(vecA)) {
    if (vecB[key]) {
      dot += valA * vecB[key];
    }
  }

  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0) return 0;
  return Number((dot / denom).toFixed(4));
}

module.exports = {
  computeTF,
  computeIDF,
  computeTFIDFVector,
  cosineSimilarity,
};
