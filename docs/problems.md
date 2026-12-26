# Problems and how they were solved

Problems hit while building v1, in plain language. Newest last. Task numbers refer to the [build plan](./build-plan.md).

## 1. The build plan was overwritten

**What happened:** two sessions wrote `build-plan.md` at the same time, and the second save replaced the first. The surviving version contained a height rule that folds the garment at deep armholes, a bug the first version had already fixed.

**Fix:** both versions are in git history. The current file is the first version plus the second one's best ideas: an early picture test, a security check in CI, and a third-party notices file.

**Watch for:** only one session should edit this folder at a time. Commit documents early so a lost version can be recovered.
