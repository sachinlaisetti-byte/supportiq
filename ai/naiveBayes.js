/**
 * ai/naiveBayes.js - Multinomial Naive Bayes text classifier with Laplace smoothing.
 * Talks to: ai/tokenizer.js and saves/loads ai/model.json.
 *
 * Math in simple words:
 * 1. Prior probability P(category) = (docs in category) / (total docs).
 * 2. Word likelihood P(word | category) = (count of word in category + 1) / (total words in category + vocabSize).
 *    Adding +1 is called Laplace smoothing so unseen words never cause a zero probability.
 * 3. We add log(P) instead of multiplying P to avoid tiny floating-point underflow.
 * 4. Finally, we convert log scores back to normalized probabilities (0 to 1) using softmax.
 */

const fs = require('fs');
const path = require('path');
const { tokenize } = require('./tokenizer');

class NaiveBayesClassifier {
  constructor() {
    this.categories = [];
    this.vocab = new Set();
    this.categoryDocCounts = {};
    this.categoryWordCounts = {};
    this.wordCountsByCategory = {};
    this.totalDocs = 0;
    this.accuracy = 0;
    this.trainedAt = null;
  }

  /**
   * Trains the classifier on an array of { text, category } examples.
   * @param {Array<{text: string, category: string}>} dataset
   */
  train(dataset) {
    this.categories = [];
    this.vocab = new Set();
    this.categoryDocCounts = {};
    this.categoryWordCounts = {};
    this.wordCountsByCategory = {};
    this.totalDocs = dataset.length;

    for (const item of dataset) {
      const cat = item.category;
      if (!this.categoryDocCounts[cat]) {
        this.categories.push(cat);
        this.categoryDocCounts[cat] = 0;
        this.categoryWordCounts[cat] = 0;
        this.wordCountsByCategory[cat] = {};
      }

      this.categoryDocCounts[cat] += 1;
      const tokens = tokenize(item.text);

      for (const token of tokens) {
        this.vocab.add(token);
        this.categoryWordCounts[cat] += 1;
        this.wordCountsByCategory[cat][token] =
          (this.wordCountsByCategory[cat][token] || 0) + 1;
      }
    }
  }

  /**
   * Predicts the category and confidence score (0 to 1) for a given text.
   * @param {string} text - Ticket subject + message
   * @returns {{ category: string, confidence: number, probabilities: Object }}
   */
  predict(text) {
    if (this.categories.length === 0) {
      return { category: 'other', confidence: 0, probabilities: {} };
    }

    const tokens = tokenize(text);
    const vocabSize = this.vocab.size || 1;
    const logScores = {};

    for (const cat of this.categories) {
      // Log prior: log(docs in category / total docs)
      let logProb = Math.log(this.categoryDocCounts[cat] / this.totalDocs);
      const totalWordsInCat = this.categoryWordCounts[cat];

      for (const token of tokens) {
        const wordCount = this.wordCountsByCategory[cat][token] || 0;
        // Laplace smoothing: (count + 1) / (totalWords + vocabSize)
        const likelihood = (wordCount + 1) / (totalWordsInCat + vocabSize);
        logProb += Math.log(likelihood);
      }

      logScores[cat] = logProb;
    }

    // Softmax normalization: subtract maxLogScore for numerical stability
    const maxLog = Math.max(...Object.values(logScores));
    let sumExp = 0;
    const expScores = {};

    for (const cat of this.categories) {
      expScores[cat] = Math.exp(logScores[cat] - maxLog);
      sumExp += expScores[cat];
    }

    const probabilities = {};
    let bestCategory = 'other';
    let bestConfidence = 0;

    for (const cat of this.categories) {
      const prob = Number((expScores[cat] / sumExp).toFixed(4));
      probabilities[cat] = prob;
      if (prob > bestConfidence) {
        bestConfidence = prob;
        bestCategory = cat;
      }
    }

    return {
      category: bestCategory,
      confidence: bestConfidence,
      probabilities,
    };
  }

  /**
   * Saves the trained model to a JSON file.
   * @param {string} filePath - Path to model.json
   */
  save(filePath = path.join(__dirname, 'model.json')) {
    const payload = {
      categories: this.categories,
      vocab: Array.from(this.vocab),
      categoryDocCounts: this.categoryDocCounts,
      categoryWordCounts: this.categoryWordCounts,
      wordCountsByCategory: this.wordCountsByCategory,
      totalDocs: this.totalDocs,
      accuracy: this.accuracy,
      trainedAt: this.trainedAt || new Date().toISOString(),
    };
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
  }

  /**
   * Loads a trained model from a JSON file.
   * @param {string} filePath - Path to model.json
   * @returns {boolean} True if loaded successfully
   */
  load(filePath = path.join(__dirname, 'model.json')) {
    if (!fs.existsSync(filePath)) return false;
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);
    this.categories = data.categories || [];
    this.vocab = new Set(data.vocab || []);
    this.categoryDocCounts = data.categoryDocCounts || {};
    this.categoryWordCounts = data.categoryWordCounts || {};
    this.wordCountsByCategory = data.wordCountsByCategory || {};
    this.totalDocs = data.totalDocs || 0;
    this.accuracy = data.accuracy || 0;
    this.trainedAt = data.trainedAt || null;
    return true;
  }
}

module.exports = NaiveBayesClassifier;
