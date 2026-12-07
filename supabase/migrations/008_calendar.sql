-- ============================================================================
-- 008_calendar.sql — parent calendar support
-- 1. messages.end_date: optional end date for multi-day school notices
--    (e.g. holidays) on the parent calendar.
-- 2. consent_forms.due_date: when the consent form must be answered by,
--    shown as the form's date on the calendar.
-- Idempotent. REVIEW ONLY — do not run without the team's OK.
-- ============================================================================

alter table public.messages
  add column if not exists end_date date;

alter table public.consent_forms
  add column if not exists due_date date;
