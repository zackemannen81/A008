# Baseline regression fixtures observed during A008-0229

Status: Proposed — not active implementation
Source task: A008-0229

Broad core and GUI checks exposed existing fixture/contract failures outside the
state-driven replacement scope. A detached a417712 baseline reproduced them;
the task's [regression report](../evidence/A008-0229/regression-comparison.json)
records exact names and counts rather than assuming every old failure is harmless.

A future bounded task should reconcile these fixtures with their owning product
contracts and distinguish genuine old behavior defects from stale expectations.
Examples include protocol route inventory, semantic model configuration, project
template labels, GUI graph/project assertions and sidebar tool-approval fixtures.
Do not suppress failures or weaken assertions merely to produce a green suite.
Existing narrower backlog items remain valid; allocate only necessary work after
the usual Necessity Gate and charter review. No task ID or new runtime authority
is allocated by this proposal.
