# Migration Rules

- Never edit a migration file that has already been applied to a database.
- Always create a new versioned migration (`V+1__description.sql`) for follow-up changes.
- If a local migration was edited after apply, repair or clean local Flyway history before rerun.
- Keep migrations idempotent where possible for safer local recovery.
- Source-of-truth migrations live only in this folder (`src/main/resources/db/migration`).
- Any copies under `backend/target/**` are generated build artifacts and should not be treated as active migration versions.
- Current active source versions are `V1` through `V8`.
