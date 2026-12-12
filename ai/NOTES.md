# Local AI Engine (`ai/`) — Owner: M6 (Name6)

## Purpose
The `ai/` folder implements a 100% offline Machine Learning and NLP engine in plain JavaScript—with zero external APIs, zero API keys, and zero ML npm packages. It classifies tickets, scores sentiment, detects priority, summarizes text, suggests replies, and finds similar past tickets.

## Files
- `ai/tokenizer.js`: Lowercases text, strips punctuation, removes stop words, and applies suffix stemming (`ing`, `ed`, `ly`, `s`).
- `ai/naiveBayes.js`: Multinomial Naive Bayes classifier with Laplace smoothing, log probabilities, softmax normalization, and `model.json` save/load.
- `ai/tfidf.js`: Computes TF-IDF vectors and Cosine Similarity (0 to 1) between texts.
- `ai/sentiment.js`: Weighted lexicon sentiment analyzer handling negations (`not`, `never`) and intensifiers (`very`, `extremely`).
- `ai/priority.js`: Combines urgent keywords (`outage`, `charged twice`, `urgent`) with sentiment and category to output `urgent|high|medium|low`.
- `ai/summarizer.js`: Extractive summarizer that scores sentences by summed TF-IDF weight and returns the top sentence (max 150 chars).
- `ai/replyEngine.js`: Picks the best reply template from `replyKnowledgeBase.json` using cosine similarity and fills `{name}`.
- `ai/aiEngine.js`: Main orchestrator exposing `analyzeTicket()`, `findSimilarTickets()`, and `getModelInfo()`. Never throws to callers.
- `ai/train.js`: Shuffles `trainingData.json` with a fixed seed, evaluates an 80/20 split (printing accuracy, precision/recall, confusion matrix), then retrains on 100% of data and saves `model.json`.
- `ai/ai.controller.js`, `ai/ai.routes.js`, `ai/index.js`: Express endpoints `/api/v1/ai/*`.
- `ai/data/`: `trainingData.json` (234 labeled examples), `replyKnowledgeBase.json`, `sentimentLexicon.json`.

## How It Talks to Other Folders
- Called by `tickets/ticket.controller.js` on ticket creation and re-analysis, and by `core/server.js` at startup.
- Uses `middleware/` and `core/logger.js`.

## 10 Viva Questions & Model Answers
1. **Why did we build our own ML engine instead of calling ChatGPT or Gemini?**
   To guarantee 100% offline execution, zero API costs, zero rate limits, full data privacy, and sub-5ms response times.
2. **How does Multinomial Naive Bayes classify a ticket?**
   It calculates `log(P(category)) + sum(log(P(word | category)))` for each category and picks the highest score.
3. **What is Laplace smoothing (+1) and why do we need it?**
   If a word in a new ticket never appeared in training for a category, its probability would be 0, wiping out the whole product. Adding `+1` prevents zero probabilities.
4. **Why do we use log probabilities instead of multiplying probabilities directly?**
   Multiplying many small probabilities (like `0.001 * 0.002 * ...`) causes floating-point underflow to `0`. Adding logs avoids underflow.
5. **How is the confidence score (0 to 1) calculated?**
   We apply softmax normalization to the log scores across all 6 categories; the highest probability is returned as `confidence`.
6. **How does TF-IDF work?**
   TF measures how often a word appears in a document; IDF down-weights common words and boosts rare, informative words.
7. **How does `findSimilarTickets` find related past tickets?**
   It converts the new ticket and past tickets into TF-IDF vectors, computes Cosine Similarity, and returns the top 3 with similarity `> 0.3`.
8. **How does `sentiment.js` handle phrases like "not good"?**
   It checks the 1-2 words before a sentiment word; if a negation word (`not`, `never`) is found, it flips the score's sign.
9. **What happens if `ai/model.json` is missing when the server starts?**
   `aiEngine.ensureModelLoaded()` automatically runs `trainModel()` to generate `model.json` before the server accepts requests.
10. **What is our model's measured test accuracy?**
    **91.49%** (43/47) on a reproducible 80/20 split of 234 hand-written training examples across 6 categories.
