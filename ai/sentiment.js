/**
 * ai/sentiment.js - Lexicon-based sentiment analyzer with negation and intensifiers.
 * Talks to: ai/data/sentimentLexicon.json and ai/tokenizer.js.
 */

const lexicon = require('./data/sentimentLexicon.json');
const { tokenizeRaw } = require('./tokenizer');

const negations = new Set(lexicon.negations);

/**
 * Analyzes sentiment of text using weighted lexicon, negation ("not good"),
 * and intensifiers ("very bad", "extremely helpful").
 * @param {string} text
 * @returns {{ sentiment: 'positive'|'neutral'|'negative', score: number }}
 */
function analyzeSentiment(text) {
  const words = tokenizeRaw(text);
  let score = 0;

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    let wordScore = 0;

    if (lexicon.positive[word] !== undefined) {
      wordScore = lexicon.positive[word];
    } else if (lexicon.negative[word] !== undefined) {
      wordScore = lexicon.negative[word];
    }

    if (wordScore !== 0) {
      // Check previous 1-2 words for intensifiers or negations
      const prev1 = i >= 1 ? words[i - 1] : null;
      const prev2 = i >= 2 ? words[i - 2] : null;

      if (prev1 && lexicon.intensifiers[prev1]) {
        wordScore *= lexicon.intensifiers[prev1];
      }

      if ((prev1 && negations.has(prev1)) || (prev2 && negations.has(prev2))) {
        wordScore *= -1;
      }

      score += wordScore;
    }
  }

  const roundedScore = Number(score.toFixed(2));
  let sentiment = 'neutral';
  if (roundedScore >= 1) sentiment = 'positive';
  else if (roundedScore <= -1) sentiment = 'negative';

  return { sentiment, score: roundedScore };
}

module.exports = { analyzeSentiment };
