/**
 * ai/aiEngine.js - Main offline AI orchestrator for SupportIQ.
 * Talks to: naiveBayes.js, sentiment.js, priority.js, summarizer.js, replyEngine.js, tfidf.js, train.js.
 * Guarantees: 100% offline, never throws to caller (falls back to category "other", confidence 0).
 */

const fs = require('fs');
const path = require('path');
const NaiveBayesClassifier = require('./naiveBayes');
const { analyzeSentiment } = require('./sentiment');
const { detectPriority } = require('./priority');
const { summarizeTicket } = require('./summarizer');
const { suggestReply } = require('./replyEngine');
const { tokenize } = require('./tokenizer');
const { computeIDF, computeTFIDFVector, cosineSimilarity } = require('./tfidf');
const { trainModel } = require('./train');
const logger = require('../core/logger');

const MODEL_PATH = path.join(__dirname, 'model.json');
const classifier = new NaiveBayesClassifier();

/**
 * Ensures model.json is loaded into memory. If missing, auto-trains it first.
 */
function ensureModelLoaded() {
  if (classifier.categories.length > 0) return;

  if (!fs.existsSync(MODEL_PATH)) {
    logger.warn('ai/model.json not found. Auto-training local ML model...');
    trainModel(true);
  }

  classifier.load(MODEL_PATH);
}

/**
 * Reloads model.json from disk (used after POST /api/v1/ai/retrain).
 */
function reloadModel() {
  classifier.load(MODEL_PATH);
}

/**
 * Runs the full local ML pipeline on a ticket's subject and message.
 * @param {string} subject
 * @param {string} message
 * @param {string} [customerName='Customer']
 * @returns {{ category: string, confidence: number, priority: string, sentiment: string, summary: string, suggestedReply: string, source: string }}
 */
function analyzeTicket(subject, message, customerName = 'Customer') {
  try {
    ensureModelLoaded();
    const combinedText = `${subject || ''} ${message || ''}`.trim();

    const { category, confidence } = classifier.predict(combinedText);
    const { sentiment } = analyzeSentiment(combinedText);
    const priority = detectPriority(combinedText, sentiment, category);
    const summary = summarizeTicket(subject, message);
    const suggestedReply = suggestReply(combinedText, category, customerName);

    return {
      category,
      confidence,
      priority,
      sentiment,
      summary,
      suggestedReply,
      source: 'local-ml',
    };
  } catch (err) {
    logger.error(`AI Engine analyzeTicket failed: ${err.message}`);
    return {
      category: 'other',
      confidence: 0,
      priority: 'medium',
      sentiment: 'neutral',
      summary: (subject || message || 'Support ticket').slice(0, 150),
      suggestedReply: `Hi ${customerName || 'Customer'}, thank you for contacting SupportIQ. An agent will review your ticket shortly.`,
      source: 'local-ml',
    };
  }
}

/**
 * Finds the top 3 most similar past tickets using TF-IDF cosine similarity (> 0.3).
 * @param {string} text - Subject + message of the target ticket
 * @param {Array<Object>} pastTickets - Array of existing Ticket documents
 * @returns {Array<{ _id: string, subject: string, category: string, status: string, similarity: number }>}
 */
function findSimilarTickets(text, pastTickets = []) {
  try {
    if (!text || !Array.isArray(pastTickets) || pastTickets.length === 0) {
      return [];
    }

    const docs = [text, ...pastTickets.map((t) => `${t.subject || ''} ${t.message || ''}`)];
    const idf = computeIDF(docs.map((d) => tokenize(d)));
    const targetVec = computeTFIDFVector(text, idf);

    const scored = [];
    for (const ticket of pastTickets) {
      const pastText = `${ticket.subject || ''} ${ticket.message || ''}`;
      const pastVec = computeTFIDFVector(pastText, idf);
      const similarity = cosineSimilarity(targetVec, pastVec);

      if (similarity > 0.3) {
        scored.push({
          _id: ticket._id,
          subject: ticket.subject,
          category: ticket.category,
          status: ticket.status,
          similarity,
        });
      }
    }

    scored.sort((a, b) => b.similarity - a.similarity);
    return scored.slice(0, 3);
  } catch (err) {
    logger.error(`AI Engine findSimilarTickets failed: ${err.message}`);
    return [];
  }
}

/**
 * Returns metadata about the currently loaded ML model.
 */
function getModelInfo() {
  ensureModelLoaded();
  return {
    accuracy: classifier.accuracy,
    trainedAt: classifier.trainedAt,
    trainingExampleCount: classifier.totalDocs,
    categories: classifier.categories,
    vocabSize: classifier.vocab.size,
    source: 'local-ml',
  };
}

module.exports = {
  ensureModelLoaded,
  reloadModel,
  analyzeTicket,
  findSimilarTickets,
  getModelInfo,
};
