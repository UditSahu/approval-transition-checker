# Approval Transition Checker

An offline Node.js fixture runner for checking human approval workflows before they can trigger real work. It replays fictional request, review and handoff events and compares the outcome of each step with an expected result. Developers can use it when specifying how an n8n workflow or custom worker should handle revisions, repeated delivery and a changed reviewer.

## Run the included scenarios

Use Node.js 20 or later. The project has no npm packages.

```sh
node check.mjs
node --test approval.test.mjs
```

Each fixture prints PASS or FAIL. The supplied file covers stale review, duplicate and conflicting event IDs, a wrong reviewer and a rejected request. To check a new scenario, copy the fixture format to a local JSON file and run `node check.mjs my-fixtures.json`. The process returns 0 for a matching run, 1 for differing outcomes or 2 for an unreadable or invalid fixture file.

## Model and integration notes

- `open` creates revision 1. `revise` requires the next revision and resets the review to pending. A handed-off request is closed.
- `decide` requires the current revision and assigned reviewer. `handoff` is allowed only for the approved revision and can be recorded once.
- Repeating the same event ID with the same recognized fields returns a duplicate result. Reusing it for a different action or decision returns a collision. A corrected decision must have its own event ID.

Each fixture models one request in memory. For a real workflow, obtain reviewer identity from an authenticated source and use a persistent conditional write for the update and handoff record. Use the fixture outcomes as acceptance criteria before mapping them to actual nodes or API actions. Run only fictional inputs locally. The checker reads no credentials, sends no requests and performs no real approvals.

See the [revision-checked n8n approval tutorial](https://www.adfasten.com/blog/approval-workflow-design) for the reasoning, or the [AdFasten workflow scope](https://www.adfasten.com/services#workflow-automation) for integration project questions.

AdFasten maintains this example. The project is available under the [MIT License](LICENSE).
