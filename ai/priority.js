/**
 * ai/priority.js - Rule-based priority detector combining urgent keywords, sentiment, and category.
 * Talks to: ai/aiEngine.js.
 */

const URGENT_PHRASES = [
  'urgent',
  'asap',
  'immediately',
  'down',
  'outage',
  'blocked',
  "can't access",
  'cant access',
  'charged twice',
  'double charge',
  'data loss',
  'hacked',
  'production',
  'emergency',
];

const HIGH_PHRASES = [
  'refund',
  'overcharged',
  'error 500',
  '500',
  'crash',
  'locked',
  'damaged',
  'broken',
  'failed',
  'cannot login',
  'cant login',
];

/**
 * Determines ticket priority ('urgent' | 'high' | 'medium' | 'low')
 * based on urgent keywords, negative sentiment, and category.
 * @param {string} text - Combined subject + message
 * @param {string} sentiment - 'positive' | 'neutral' | 'negative'
 * @param {string} category - Predicted ticket category
 * @returns {'urgent'|'high'|'medium'|'low'}
 */
function detectPriority(text, sentiment, category) {
  const lower = (text || '').toLowerCase();

  const hasUrgentWord = URGENT_PHRASES.some((phrase) => lower.includes(phrase));
  if (hasUrgentWord) {
    return 'urgent';
  }

  const hasHighWord = HIGH_PHRASES.some((phrase) => lower.includes(phrase));
  if (hasHighWord || (sentiment === 'negative' && (category === 'billing' || category === 'technical'))) {
    return 'high';
  }

  if (sentiment === 'negative' || category === 'account' || category === 'shipping') {
    return 'medium';
  }

  return 'low';
}

module.exports = { detectPriority };
