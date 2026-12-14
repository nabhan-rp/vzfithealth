import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BREATHING_PROTOCOLS,
  computeBreathingPhaseAtElapsed,
  DAILY_AFFIRMATIONS,
  EMOTION_TAG_CATALOG,
  evaluateGad7,
  evaluatePhq9,
  GAD7_QUESTIONS,
  GROUNDING_54321_STEPS,
  mergeUniqueRecordsById,
  PHQ9_QUESTIONS,
  STRESS_TRIGGER_CATALOG,
} from './mentalHealth';

test('PHQ-9 evaluation computes accurate score, severity bands, and triggers crisisFlag on item #9 or >=15', () => {
  assert.equal(PHQ9_QUESTIONS.length, 9);

  const minimal = evaluatePhq9([0, 0, 1, 1, 0, 0, 1, 0, 0]);
  assert.equal(minimal.totalScore, 3);
  assert.equal(minimal.maxScore, 27);
  assert.equal(minimal.severity, 'minimal');
  assert.equal(minimal.crisisFlag, false);

  const moderate = evaluatePhq9([2, 1, 2, 2, 1, 1, 1, 0, 0]);
  assert.equal(moderate.totalScore, 10);
  assert.equal(moderate.severity, 'moderate');
  assert.equal(moderate.crisisFlag, false);

  // Even a low total score triggers crisisFlag if safety item #9 > 0
  const lowTotalSafetyTriggered = evaluatePhq9([0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(lowTotalSafetyTriggered.totalScore, 1);
  assert.equal(lowTotalSafetyTriggered.crisisFlag, true);

  const severe = evaluatePhq9([3, 3, 3, 3, 2, 2, 2, 2, 1]);
  assert.equal(severe.totalScore, 21);
  assert.equal(severe.severity, 'severe');
  assert.equal(severe.crisisFlag, true);
});

test('GAD-7 evaluation computes accurate anxiety bands and clamps out-of-range scores', () => {
  assert.equal(GAD7_QUESTIONS.length, 7);

  const mild = evaluateGad7([1, 1, 1, 1, 1, 0, 0]);
  assert.equal(mild.totalScore, 5);
  assert.equal(mild.maxScore, 21);
  assert.equal(mild.severity, 'mild');
  assert.equal(mild.crisisFlag, false);

  const severeClamped = evaluateGad7([9, 3, 3, 3, 3, -4, 0]);
  assert.equal(severeClamped.totalScore, 15);
  assert.equal(severeClamped.severity, 'severe');
  assert.equal(severeClamped.crisisFlag, true);
});

test('computeBreathingPhaseAtElapsed tracks phases and completed cycles drift-free', () => {
  const box = BREATHING_PROTOCOLS.find((p) => p.id === 'box_4444');
  assert.ok(box);

  const atStart = computeBreathingPhaseAtElapsed(box, 0);
  assert.equal(atStart.phase.phase, 'inhale');
  assert.equal(atStart.cycleIndex, 1);
  assert.equal(atStart.completedCycles, 0);

  const atHold = computeBreathingPhaseAtElapsed(box, 4500);
  assert.equal(atHold.phase.phase, 'hold');
  assert.equal(atHold.phaseRemainingSec, 4);

  const atSecondCycle = computeBreathingPhaseAtElapsed(box, 16500);
  assert.equal(atSecondCycle.completedCycles, 1);
  assert.equal(atSecondCycle.cycleIndex, 2);
  assert.equal(atSecondCycle.phase.phase, 'inhale');
});

test('grounding, emotions, triggers, and affirmations catalogs are complete', () => {
  assert.deepEqual(
    GROUNDING_54321_STEPS.map((s) => s.count),
    [5, 4, 3, 2, 1]
  );
  assert.ok(EMOTION_TAG_CATALOG.length >= 8);
  assert.ok(STRESS_TRIGGER_CATALOG.length >= 6);
  assert.ok(DAILY_AFFIRMATIONS.length >= 5);
});

test('mergeUniqueRecordsById deduplicates guest records when linking into Akun VZ workspace', () => {
  const accountItems = [
    { id: 'rec-2', value: 'account-existing' },
    { id: 'rec-1', value: 'account-older' },
  ];
  const guestItems = [
    { id: 'rec-3', value: 'guest-new' },
    { id: 'rec-2', value: 'guest-duplicate' },
  ];

  const { merged, addedCount } = mergeUniqueRecordsById(accountItems, guestItems);
  assert.equal(addedCount, 1);
  assert.deepEqual(
    merged.map((i) => i.id),
    ['rec-3', 'rec-2', 'rec-1']
  );
});
