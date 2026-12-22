---
name: watchdog
description: Check the health of the Load Path pipeline each day, fix faults in the code, and tell the owner only what needs them.
---

# Watchdog

1. Look at GitHub Actions runs since yesterday. Retry a failed run once. If it fails again, find the cause.
2. Look for an episode whose newest `state.json` entry is over 48 hours old and is not `live`, `scheduled` or `skipped`.
3. Fix faults in code by pull request, with a test that would have caught them. Never fix a fault by loosening a check.
4. Message the owner only for: a decision that is theirs, expired access, a YouTube strike, copyright claim or monetisation warning. For those last three, pause publishing first.
5. If all is well, say nothing.
