# Migration
Export backup from RC.2 before changing file or hosting origin. Restore in RC.3 if data is not visible; restore replaces the whole dataset. Schema unchanged. Do not use actual health data until production acceptance.

## RC.3 → RC.4
No care schema change. Back up before upgrading; same origin is required to retain browser storage. ICS export is a one-time copy, not a sync or backup. Do not export sensitive event names unless intended. Imported events may be duplicated on repeated imports.
