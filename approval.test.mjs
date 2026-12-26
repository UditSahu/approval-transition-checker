import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { replay, checkFixtures } from './approval.mjs';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));
const open = { id: 'x1', action: 'open', revision: 1, reviewer: 'reviewer-a' };
const decide = { id: 'x2', action: 'decide', revision: 1, reviewer: 'reviewer-a', decision: 'approved' };

test('all shipped example timelines match their documented outcomes', () => {
  assert.ok(checkFixtures(fixtures).every(result => result.pass));
});

test('a revision clears an old approval and requires approval of the new version', () => {
  const result = replay([
    open, decide, { id: 'x3', action: 'revise', revision: 2, reviewer: 'reviewer-b' },
    { id: 'x4', action: 'handoff', revision: 1 }, { id: 'x5', action: 'handoff', revision: 2 },
  ]);
  assert.deepEqual(result.outcomes, ['opened', 'approved', 'revised', 'stale_revision', 'approval_required']);
  assert.equal(result.state, 'pending');
});

test('reject missing requests, skipped revisions and malformed input', () => {
  const result = replay([decide, open, { id: 'x3', action: 'revise', revision: 3, reviewer: 'reviewer-a' }]);
  assert.deepEqual(result.outcomes, ['missing_request', 'opened', 'revision_conflict']);
  assert.throws(() => replay([{ ...open, id: '' }]), TypeError);
  assert.throws(() => replay([{ ...open, revision: 1.5 }]), TypeError);
});

test('event equality uses the workflow fields and rejects changed content', () => {
  const result = replay([open, { ...open, unused: 'ignored' }, { ...open, reviewer: 'reviewer-b' }]);
  assert.deepEqual(result.outcomes, ['opened', 'duplicate_event', 'event_id_collision']);
});

test('the same fixtures are isolated and wrong expected outcomes fail', () => {
  const result = checkFixtures([{ ...fixtures[0], expected: [] }, ...fixtures]);
  assert.equal(result[0].pass, false);
  assert.ok(result.slice(1).every(item => item.pass));
});
