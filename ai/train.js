/**
 * ai/train.js - Trains and evaluates the Naive Bayes classifier on trainingData.json.
 * Talks to: ai/naiveBayes.js, ai/data/trainingData.json, and saves ai/model.json.
 * Run via: npm run train
 */

const path = require('path');
const NaiveBayesClassifier = require('./naiveBayes');
const trainingData = require('./data/trainingData.json');

const MODEL_PATH = path.join(__dirname, 'model.json');

/**
 * Deterministic pseudo-random number generator (Mulberry32) so 80/20 split is reproducible.
 * @param {number} seed
 */
function seededRandom(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shuffles an array in place using Fisher-Yates with a fixed seed.
 */
function shuffleWithSeed(array, seed = 42) {
  const copy = [...array];
  const rand = seededRandom(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Runs 80/20 train/test evaluation, prints accuracy, precision/recall, and confusion matrix,
 * then retrains on 100% of the data and saves ai/model.json.
 * @param {boolean} [silent=false] - Suppresses console tables when called at server startup
 * @returns {{ accuracy: number, totalExamples: number, categories: string[], trainedAt: string }}
 */
function trainModel(silent = false) {
  const shuffled = shuffleWithSeed(trainingData, 42);
  const splitIdx = Math.floor(shuffled.length * 0.8);
  const trainSet = shuffled.slice(0, splitIdx);
  const testSet = shuffled.slice(splitIdx);

  const evalModel = new NaiveBayesClassifier();
  evalModel.train(trainSet);

  const categories = [...new Set(trainingData.map((d) => d.category))].sort();
  const matrix = {};
  for (const actual of categories) {
    matrix[actual] = {};
    for (const pred of categories) {
      matrix[actual][pred] = 0;
    }
  }

  let correct = 0;
  for (const item of testSet) {
    const { category: predicted } = evalModel.predict(item.text);
    matrix[item.category][predicted] = (matrix[item.category][predicted] || 0) + 1;
    if (predicted === item.category) correct += 1;
  }

  const accuracy = Number(((correct / testSet.length) * 100).toFixed(2));

  if (!silent) {
    console.log(`\n=== SupportIQ Local ML Training Report ===`);
    console.log(`Total Examples: ${trainingData.length} (Train: ${trainSet.length}, Test: ${testSet.length})`);
    console.log(`Test Accuracy : ${accuracy}% (${correct}/${testSet.length})\n`);

    console.log('Per-Category Precision & Recall:');
    for (const cat of categories) {
      const tp = matrix[cat][cat] || 0;
      const fp = categories.reduce((sum, other) => (other !== cat ? sum + (matrix[other][cat] || 0) : sum), 0);
      const fn = categories.reduce((sum, other) => (other !== cat ? sum + (matrix[cat][other] || 0) : sum), 0);
      const precision = tp + fp > 0 ? ((tp / (tp + fp)) * 100).toFixed(1) : '0.0';
      const recall = tp + fn > 0 ? ((tp / (tp + fn)) * 100).toFixed(1) : '0.0';
      console.log(`  - ${cat.padEnd(10)} | Precision: ${precision.padStart(5)}% | Recall: ${recall.padStart(5)}%`);
    }

    console.log('\nConfusion Matrix (rows = actual, cols = predicted):');
    console.table(matrix);
  }

  // Retrain on 100% of the dataset for production use
  const fullModel = new NaiveBayesClassifier();
  fullModel.train(trainingData);
  fullModel.accuracy = accuracy;
  fullModel.trainedAt = new Date().toISOString();
  fullModel.save(MODEL_PATH);

  if (!silent) {
    console.log(`Saved full model to ${MODEL_PATH} (Accuracy: ${accuracy}%)\n`);
  }

  return {
    accuracy,
    totalExamples: trainingData.length,
    categories,
    trainedAt: fullModel.trainedAt,
  };
}

// Allow running directly via `node ai/train.js`
if (require.main === module) {
  trainModel(false);
}

module.exports = { trainModel };
