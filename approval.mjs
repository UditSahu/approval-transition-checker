const reference = /^[A-Za-z0-9_-]{1,64}$/;
const validReference = value => typeof value === 'string' && reference.test(value);

function readEvent(event) {
  if (!event || typeof event !== 'object' || !validReference(event.id) ||
      !Number.isSafeInteger(event.revision) || event.revision < 1) {
    throw new TypeError('Invalid event reference or revision');
  }
  const { id, action, revision, reviewer, decision } = event;
  if (action === 'open' || action === 'revise') {
    if (!validReference(reviewer)) throw new TypeError('Invalid reviewer reference');
    return { id, action, revision, reviewer };
  }
  if (action === 'decide') {
    if (!validReference(reviewer) || !['approved', 'rejected'].includes(decision)) {
      throw new TypeError('Invalid review decision');
    }
    return { id, action, revision, reviewer, decision };
  }
  if (action === 'handoff') return { id, action, revision };
  throw new TypeError('Unknown workflow action');
}

function apply(current, event) {
  if (event.action === 'open') {
    if (current.state !== 'missing') return 'already_open';
    if (event.revision !== 1) return 'revision_conflict';
    Object.assign(current, { state: 'pending', revision: event.revision, reviewer: event.reviewer });
    return 'opened';
  }
  if (current.state === 'missing') return 'missing_request';
  if (current.state === 'handed_off') return 'closed';
  if (event.action === 'revise') {
    if (event.revision !== current.revision + 1) return 'revision_conflict';
    Object.assign(current, { state: 'pending', revision: event.revision, reviewer: event.reviewer });
    return 'revised';
  }
  if (event.revision !== current.revision) return 'stale_revision';
  if (event.action === 'decide') {
    if (event.reviewer !== current.reviewer) return 'wrong_reviewer';
    if (current.state !== 'pending') return 'already_decided';
    current.state = event.decision;
    return current.state;
  }
  if (current.state !== 'approved') return 'approval_required';
  current.state = 'handed_off';
  return 'handoff_recorded';
}

export function replay(events) {
  if (!Array.isArray(events)) throw new TypeError('Expected an array of events');
  const current = { state: 'missing', revision: 0, reviewer: null };
  const seen = new Map();
  const outcomes = events.map(raw => {
    const event = readEvent(raw);
    const normalized = JSON.stringify(event);
    if (seen.has(event.id)) {
      return seen.get(event.id) === normalized ? 'duplicate_event' : 'event_id_collision';
    }
    seen.set(event.id, normalized);
    return apply(current, event);
  });
  return { outcomes, state: current.state, revision: current.revision };
}

export function checkFixtures(fixtures) {
  if (!Array.isArray(fixtures) || fixtures.length === 0) throw new TypeError('Expected fixture cases');
  return fixtures.map(fixture => {
    if (!fixture || !validReference(fixture.name) || !Array.isArray(fixture.expected) ||
        !fixture.expected.every(item => typeof item === 'string')) {
      throw new TypeError('Invalid fixture');
    }
    const { outcomes, state, revision } = replay(fixture.events);
    const pass = outcomes.length === fixture.expected.length &&
      outcomes.every((outcome, index) => outcome === fixture.expected[index]);
    return { name: fixture.name, outcomes, state, revision, pass };
  });
}
