/**
 * ai/replyEngine.js - Picks the best reply template using TF-IDF cosine similarity.
 * Talks to: ai/data/replyKnowledgeBase.json, ai/tfidf.js, ai/tokenizer.js.
 */

const knowledgeBase = require('./data/replyKnowledgeBase.json');
const { tokenize } = require('./tokenizer');
const { computeIDF, computeTFIDFVector, cosineSimilarity } = require('./tfidf');

/**
 * Selects the most relevant reply template for the predicted category
 * using cosine similarity against template keywords, and fills in {name}.
 * @param {string} text - Ticket subject + message
 * @param {string} category - Predicted category
 * @param {string} [customerName='Customer'] - Customer's name
 * @returns {string}
 */
function suggestReply(text, category, customerName = 'Customer') {
  const templates = knowledgeBase[category] || knowledgeBase.other;
  const safeName = customerName && customerName.trim() ? customerName.trim() : 'Customer';

  const docs = [text, ...templates.map((t) => t.keywords)];
  const idf = computeIDF(docs.map((d) => tokenize(d)));
  const ticketVec = computeTFIDFVector(text, idf);

  let bestTemplate = templates[0].template;
  let bestSim = -1;

  for (const item of templates) {
    const tmplVec = computeTFIDFVector(item.keywords, idf);
    const sim = cosineSimilarity(ticketVec, tmplVec);
    if (sim > bestSim) {
      bestSim = sim;
      bestTemplate = item.template;
    }
  }

  return bestTemplate.replace(/\{name\}/g, safeName);
}

module.exports = { suggestReply };
