# SupportIQ Local AI Engine (`ai/`)

SupportIQ's AI engine runs **100% offline** in plain JavaScript with **no API keys, no internet calls, and no external ML libraries**.

## Pipeline Overview
1. **Tokenizer (`ai/tokenizer.js`)**: Lowercases text, strips punctuation, removes common English stop words, and applies suffix stemming (`ing`, `ed`, `ly`, `s`).
2. **Category Classifier (`ai/naiveBayes.js`)**: Multinomial Naive Bayes with Laplace smoothing (`+1`), log probabilities (to prevent underflow), and softmax normalization (top probability = `aiConfidence`).
   - **Measured Test Accuracy**: **91.49%** (43/47) on an 80/20 split of 234 labeled examples across 6 categories (`billing`, `technical`, `account`, `shipping`, `feedback`, `other`).
3. **Sentiment Analyzer (`ai/sentiment.js`)**: Weighted lexicon (`sentimentLexicon.json`) with negation flipping (`not`, `never`) and intensifiers (`very`, `extremely`).
4. **Priority Detector (`ai/priority.js`)**: Combines urgent keywords (`outage`, `charged twice`, `urgent`, `down`) with negative sentiment and category to assign `urgent | high | medium | low`.
5. **Extractive Summarizer (`ai/summarizer.js`)**: Scores sentences by summed TF-IDF weight and position, returning the top sentence truncated to 150 characters.
6. **Reply Suggester (`ai/replyEngine.js`)**: Uses TF-IDF cosine similarity to pick the best template from `replyKnowledgeBase.json` and fills `{name}`.
7. **Similar Tickets (`ai/aiEngine.js`)**: Computes TF-IDF cosine similarity against past tickets and returns the top 3 with similarity `> 0.3`.
