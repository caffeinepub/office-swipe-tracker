# Specification

## Summary
**Goal:** Fix attendance data persistence and ensure submitted records are correctly reflected in the weekly and monthly summary views.

**Planned changes:**
- Update the backend `recordAttendance` function to store daily attendance records in stable variables so data persists across queries and canister upgrades.
- Fix the weekly summary query to read from persisted records and correctly aggregate daily hours, breakfast bonuses, leave deductions, and core hours compliance.
- Fix the monthly records query to read from persisted records and return all stored entries for the requested month, including date, daily hours, leave type, and breakfast bonus.
- Fix the frontend React Query hooks in `useQueries.ts` to invalidate and refetch weekly and monthly summary data automatically after a successful attendance submission.

**User-visible outcome:** After submitting a daily attendance entry, the weekly and monthly summary views immediately update to reflect the new record without requiring a manual page reload, and stored records are retained across sessions.
