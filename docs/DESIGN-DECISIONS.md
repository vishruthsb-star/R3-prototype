# Design decisions for the final prototype

Every screen and behavior in the prototype should trace to one of these IDs. Evidence codes refer to:
- F1–F10, D1–D6, S1: design implications (Reworked Design Implications)
- R2-T1…T7: R2 final research themes; R2-N1…N10: R2 user needs; CW-T1…T7: cognitive walkthrough themes
- S1-session: sketch feedback session (safety expert, 6 Nov)
- S2-session: wireframe feedback session (5 ai2io staff, 10 Nov)

The real DLB form supplies the safety question content only. Structure, order, wording and inputs come from the research.

| ID | Decision | Evidence | Where |
|---|---|---|---|
| DD-01 | Replace free "Add hazard" with a guided **Walk the area** step. Every hazard category is asked, so nothing can be skipped by omission. | R2-N6, survey (37.5% don't check the area), F6, S2-session (blind spots from free adding; 5/5 struggled with the hazard step), S1-session (hazard categories) | Step 5 |
| DD-02 | Scenario categories open with one screening question: Part of today's work / Not part of today's work. | F9, R2-T5, S2-session (height, confined space, trench depend on the day) | Step 5 |
| DD-03 | Identity, company, role, trade and default sites are collected once at sign-up and never asked in the daily report. | F3, R2-N4, R2 persona pain points | Sign-up, Profile |
| DD-04 | Safety condition answers are never prefilled. Context (profile, last crew, project details) may be suggested and confirmed. | S2-session (lead engineer: prefills defeat daily assessment), team IA note, F3 vs F6 | All steps |
| DD-05 | Glove-ready inputs: Yes/No/N/A as full-width segmented controls ≥56px with no default; toggle tiles instead of checkboxes; primary actions in a fixed bottom bar; no swipe-only or drag. Strictest in Update and Walk the area. | F2, S1-session (GLOVES, TIMING), S2-session (small checkboxes), survey (87.5% start in trailer), CW-T5 | Components |
| DD-06 | Hazard categories are ordered by the user's trade. All stay visible. | F9, R2-T5. Filtering needs safety-team sign-off (S2-session) | Step 5 |
| DD-07 | Observers get an opt-in "Mark other sections not applicable" button. | S2-session (observers answer 4 sections; the existing opt-in button) | Step 5 |
| DD-08 | Plain-language section names with an info explanation ("Lighting, air and noise", "Access and walkways", "Crew on site today"). | F8, CW-T3 (one label read two ways) | All steps |
| DD-09 | PPE comes early and asks what you have and what you're missing. Missing items are flagged. | S1 (PPE-first valued), CW-T1 (does the worker actually have the gear), S2-session (PPE duplication removed from hazards) | Step 4 |
| DD-10 | One merged plan of the day. No per-person plan. | R2-N4 ("very redundant"), F3 | Step 3 |
| DD-11 | Crew is confirmed with "Same crew as last time?" and edited as a list with Remove. No checkboxes. | CW-T5 (would skip adding people one by one), S1-session (add-person not found), S2-session (checkbox vs Add person confusion) | Step 2 |
| DD-12 | Example starters and pick-lists for plans and mitigations, with optional free text. | F4, R2-T4 (vague, copy-pasted entries), S2-session (set options plus open follow-up) | Steps 3, 5 |
| DD-13 | Each hazard is one record: what and where, how it's handled, can it be mitigated, who was told, urgency, photo. | F5, R2-N5, D5. Urgency from one CW expert: to validate. | Hazard record |
| DD-14 | Equipment (harness) inspection is out of the prototype's scope and shown as a linked placeholder. | Not raised by any participant. Content design out of scope (R2). | Step 5F |
| DD-15 | Optional lead review before submit. Lead review is a status label only: "Ask my lead to review first" on Review sets the status to "Waiting for lead review", shown as small text in the status line. There is no approval screen or button. | F10, R2-N2. Survey shows who fills it varies daily, so it is optional. | Review |
| DD-16 | The report stays open: updates start from "What changed?" and save as dated versions on a timeline. Deferred checks become pending tasks. A submitted report is shown on Home, under the emergency contact, with "Update report" fixed above the navigation; there is no separate Submitted screen. | F1, R2-T3 ("not a living document"), R2-N1, S1-session (paper trail, trends) | Update, Submitted |
| DD-17 | Progress is always visible: progress bar plus "Step X of 6", a next-step preview, and a section checklist. Required questions carry a red asterisk (with a hidden "required" in the name) and a "* Required" legend. Continue is faded and aria-disabled until they are answered; pressing it scrolls to the first unanswered required question, focuses it and shows "Answer this question to continue" with an icon. The asterisks and the jump replace the "Still needed" reason line. | F7, CW-T4, S1-session (preview 5/5, gating asked twice), S2-session (2 asked for progress) | All steps |
| DD-18 | Every entry confirms itself in words ("Added to your report") and section status shows as text plus an icon. | F7, CW-T2 | All steps |
| DD-19 | Flags (missing PPE, stop-work answers, no competent person, immediate danger) appear inline right away and are collected at review with an acknowledgment. | F5, F7, D5 | Steps 4–6 |
| DD-20 | Bottom navigation is Home / Reports / Profile. No hamburger menu. Reports opens history only. One primary action on Home. No bottom navigation inside a report (steps, Add person, the walk, the hazard record, Update report): the top-left link is "‹ Back to home" on steps 1-6 and the Walk overview (progress stays in memory, so Home offers "Continue report") and "‹ Back" on deeper screens; the bottom bar is Back (a third) plus the primary button, with Back omitted on step 1. | S2-session (duplicate controls, Reports tab started a form, unclear immediate action), team IA | Shell |
| DD-21 | Previous reports are listed by date and open read-only with their version timeline. | S1, R2-N1 (digging for past forms), F1 | Reports |
| DD-22 | Responsive web app: fluid from 320px phones to desktop, keyboard and screen-reader usable, never color alone, high contrast for sunlight, body text ≥17px. | S2-session (must be a web app; color-blindness; keyboard and VoiceOver), F2 | Global |
| DD-23 | State lives in memory (the prototype stores nothing in the browser): every answer is kept while the page stays open, and a reload starts fresh by design, so each usability test begins from a known state. ?scenario links load a state once and then leave the address bar. | F2 (weak signal, interruptions) | Global |
