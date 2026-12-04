# R4 usability test tasks

Six tasks for moderated usability testing. Each starts from a scenario link on the live prototype, has success criteria a moderator can observe, and lists the design decisions (`docs/DESIGN-DECISIONS.md`) it tests.

Live prototype: **https://vishruthsb-star.github.io/R3-prototype/**

## Before a session

| | |
|---|---|
| Start links | Use the links under each task. Each link loads a known state and removes `?scenario=` from the address bar, so a reload during the task keeps the participant's progress. |
| Laptop or desktop | The link opens the app inside the iPhone frame. The scenario is carried into the frame. Add `&showcase=0` to any link to see the bare responsive layout instead (content centred, navigation as a side rail). |
| Phone | The link opens the bare app. |
| Reset between participants | Open the link again (it replaces the saved state), or Profile → Reset demo. Use a private window if the browser is shared. |
| Nothing is sent | Reports stay in the browser. Say so if a participant asks who will see the report. |
| Gloves | If the participant has work gloves, ask them to wear them for tasks (a), (c), (d) and (f). Record anything they take them off for. |

### Opening the prototype and Home

A visitor with empty browser storage lands on Home in the `fresh` state (the demo profile is already applied and no report exists); sign-up is never shown on a normal load. Home shows the greeting, the "This demo doesn't send reports." note, the Site emergency contact card and a fixed button above the navigation. The button reads **Start report** until something is saved in today's report (an answer, a plan entry, a crew change or a hazard; opening step 1 and leaving does not count), **Continue report** after that, and **View today's report** once it is submitted. The Today card (last updated, hazards, flags, pending tasks) appears only from the moment the report is started.

### Scenario links

| Scenario | Link | State it loads |
|---|---|---|
| `fresh` | https://vishruthsb-star.github.io/R3-prototype/?scenario=fresh | Signed up as John Briggs, Electrical, Field worker. Nothing started today. |
| `observer` | https://vishruthsb-star.github.io/R3-prototype/?scenario=observer | As `fresh`, but the profile role is Observer. |
| `in-progress` | https://vishruthsb-star.github.io/R3-prototype/?scenario=in-progress | Site, project, vehicle access and orientation answered, last crew loaded. Not used in the six tasks; use it to test resuming. |
| `submitted` | https://vishruthsb-star.github.io/R3-prototype/?scenario=submitted | Today's report submitted at 7:42 AM, two hazards, one open arc flash pre-entry task. Five previous working days in Reports. |
| `first-run` | https://vishruthsb-star.github.io/R3-prototype/?scenario=first-run | Sign-up flow. The only way to reach it; a normal load never shows it. Not used in the six tasks. |

### How to score each task

| Result | Meaning |
|---|---|
| **Success** | Reaches the end state with no moderator help. |
| **Success with help** | Reaches the end state after one neutral prompt ("What would you try?"). Record the prompt. |
| **Fail** | Does not reach the end state, or reaches it with wrong data the participant did not notice. |

Also record for every task: time to finish, wrong taps (a tap that leads somewhere the participant did not mean to go), points where they hesitated for more than five seconds, and anything they said aloud.

After each task ask: "How easy or hard was that?" (1 very hard to 7 very easy) and "What did you expect to happen when you [moment of hesitation]?"

---

## Task (a): First report of the day, ending at submit

**Start:** https://vishruthsb-star.github.io/R3-prototype/?scenario=fresh

**Read to the participant:**
> It is 7:15 on site. You are working in Hall B today. Before you start work you need to file your daily safety report. Use the card I give you for the facts. Fill in the report and submit it.

**Facts card (give on paper):**

| Question | Answer |
|---|---|
| Site / project | Data Center Site A, Hall B Fit-out |
| Vehicle access | Standard access and parking |
| Orientation | Done |
| Crew | Same as last time |
| Client contact, crew assignments, scope | All yes |
| Work area / type | Hall B · Level 1 (indoors), Installation |
| Plan | Pull and terminate feeders in Hall B |
| PPE you have | Hard hat, safety glasses, high-visibility vest, gloves, safety boots |
| PPE you are missing | Hearing protection |
| Walk the area | Nothing wrong with access or lighting (no bad weather, not working outdoors, cords checked), except: the barriers around your work area are **not** up yet. No energy, arc flash, chemical, height, confined-space or trench work today. |
| Certification | Agree |

**Optimal path:** Start report → Site and project → Crew ("Yes, same crew") → Plan of the day → PPE (mark Hearing protection as missing) → Walk the area (answer Access and walkways and Lighting, air and noise; mark the six other areas "Not part of today's work") → Continue to Review → tick the unsafe-conditions agreement and the certification → Submit report.

**Success criteria**
1. The participant reaches the screen headed "Report submitted at …" without moderator help.
2. No safety answer was left to a default. Check in Review: every section reads Complete or Needs attention.
3. The report shows two flags: Missing PPE (Hearing protection) and the barriers answer.
4. The participant acknowledged the unsafe working conditions on their own (they did not skip past the panel).
5. The participant can say, when asked, why Submit was disabled at some point ("it told me what was missing").

**Watch for**
- Whether they understand Walk the area as a list of areas to open one by one, or look for an "Add hazard" button.
- Whether "Not part of today's work" is understood for the six screened areas.
- Whether they notice the progress line ("Step X of 6", "Next: …") and the "Still needed: …" sentence.
- Whether the tiles and options can be hit with gloves.

**Tests:** DD-01, DD-02, DD-03 (no identity questions appear), DD-04, DD-05, DD-06, DD-08, DD-09, DD-10, DD-11, DD-12, DD-17, DD-18, DD-19, DD-22, DD-23.

---

## Task (b): You are an observer today

**Start:** https://vishruthsb-star.github.io/R3-prototype/?scenario=observer

**Read to the participant:**
> You are visiting the site today as an observer. You are not doing any work, you are only watching the crew. You still have to file a report. Fill in what applies to you and submit it.

**Facts card:** Same site, project, crew and plan facts as task (a), but no PPE missing. In the walk, only Access and walkways and Lighting, air and noise apply; nothing is wrong.

**Optimal path:** As task (a) up to Walk the area → "Mark other sections not applicable" → read the list in the confirmation → "Mark them" → answer Access and walkways and Lighting, air and noise → Continue to Review → certify → Submit report.

**Success criteria**
1. The participant finds "Mark other sections not applicable" without help.
2. They read the confirmation list before accepting (ask afterwards what the list said).
3. The overview then shows the six screened areas as "Not part of today's work" and the summary line reads "6 of 8 areas done" before they answer the two always-asked areas.
4. They still answer Access and walkways and Lighting, air and noise (these are never skipped) and understand why.
5. They submit.

**Watch for**
- Whether they try the button before answering steps 1 to 4 (it only exists on the Walk the area screen).
- Whether they expect the button to also skip Access and walkways and Lighting, air and noise.
- Whether anyone who is not an observer asks for it (check with `?scenario=fresh` for a control: the button must not appear).

**Tests:** DD-07, DD-02, DD-01, DD-04, DD-17, DD-18.

---

## Task (c): At 10:30 a new hazard appears in your area

**Start:** https://vishruthsb-star.github.io/R3-prototype/?scenario=submitted

**Read to the participant:**
> It is 10:30. You filed your report this morning. Now a cable reel has been left across the aisle in your work area. Someone could trip on it. You put barrier tape around it and told your lead. It needs attention soon, but nobody is in danger right now. Make sure the report is up to date.

**Optimal path:** Home → View today's report → Update report → Found a new hazard → Category: Access and walkways → What and where: "Cable reel across aisle near rack row 22" → How it is being handled: Barriers (chip) → Can it be fully mitigated: Yes → Who was told: My lead → Urgency: Prompt attention → Next → Save update.

**Success criteria**
1. The participant finds Update report from the report screen without help.
2. They choose "Found a new hazard" (not "Work area changed" or "Crew changed").
3. The hazard record has no default for urgency; the participant chooses **Prompt attention** and can explain the difference from Routine concern and Immediate danger in their own words.
4. Save update shows "This will be saved as Version 2" and the participant can say what the summary means.
5. Back on today's report the message "Update saved" appears, the hazard is listed under Access and walkways, and the timeline shows "Version 2 · … · New hazard: Cable reel across aisle near rack row 22" at the top.

**Variation (run with half the participants):** change the last fact to "someone could be hit by a moving vehicle right now" (Immediate danger). The unsafe-conditions panel and the agreement tile must appear again before Save update is enabled. Record whether the participant understands why.

**Watch for**
- Time to find Update report (the primary action on the report screen).
- Whether urgency descriptions are read or guessed.
- Whether the participant tries to edit the morning report instead of adding an update.

**Tests:** DD-13, DD-16, DD-19, DD-05, DD-04, DD-12, DD-18.

---

## Task (d): Your crew moves to Hall A Level 2

**Start:** https://vishruthsb-star.github.io/R3-prototype/?scenario=submitted

**Read to the participant:**
> It is late morning. Your supervisor has just told your whole crew to move to Hall A, Level 2 for the rest of the day. Update your report.

This task contains a deliberate trap: the menu also has "Crew changed". The crew itself did not change, the place did.

**Optimal path:** Home → View today's report → Update report → Work area changed → Next → Hall A · Level 2 → Next → answer the 12 re-check questions (Access and walkways, then Lighting, air and noise), one per screen → Save update.

**Success criteria**
1. The participant chooses "Work area changed". Record a wrong turn if they open "Crew changed" first.
2. The 12 re-check questions start unanswered (no answer carried over from this morning) and the participant answers each one on its own screen.
3. Any answer that raises a flag is shown on that screen and again on the Save screen.
4. The saved version reads "Work area changed: Hall A · Level 2" and today's report shows the new work area.

**Watch for**
- Whether 12 questions feel acceptable or the participant asks to skip them.
- Whether the Back button behaves as expected inside the re-check.
- Whether the participant understands why they are asked questions they answered this morning.

**Tests:** DD-16, DD-04, DD-05, DD-18, DD-19.

---

## Task (e): Find Tuesday's report and see what changed during the day

**Start:** https://vishruthsb-star.github.io/R3-prototype/?scenario=submitted

**Read to the participant:**
> Your lead asked what happened on Tuesday. Find Tuesday's report and tell me what changed during the day.

**Moderator note.** The previous reports are the last five working days, so the list always contains one Tuesday. The row says how many versions it has. Every report has Version 1 (morning submit, 8:30 AM) and Version 2 (10:48 AM, work area changed to Hall B · Level 2). A report with three versions also has Version 3 (2:05 PM, a hazard resolved). Read the Tuesday row before the session so you know the right answer.

**Optimal path:** Reports (bottom navigation) → the row dated Tuesday → read-only report → Version timeline → open Version 2 (and Version 3 if present).

**Success criteria**
1. The participant opens Reports and finds the Tuesday row from the long date without help.
2. They recognise the report is read only (the screen says "Read only"; there is no Update report button).
3. They open the timeline entries and state the changes correctly: the time and what changed for each version after the first.
4. They do not start a new report by mistake (Reports must never start one).

**Watch for**
- Whether they look for Tuesday on Home first (Home has no list of reports; they belong to the Reports tab).
- Whether they notice the timeline entries open (the arrow) or read only the one-line summary.
- Whether they expect to be able to edit a past report.

**Tests:** DD-21, DD-16, DD-20.

---

## Task (f): Complete the arc flash pre-entry checks

**Start:** https://vishruthsb-star.github.io/R3-prototype/?scenario=submitted

**Read to the participant:**
> You are about to go into the arc flash boundary at the switchgear. The report says you still owe a check before you go in. Do it now. Use the card for the readings.

**Facts card (give on paper):** Everything on the checklist is yes or done, except that **warning signage is not posted yet** (answer No). Operating voltage 480 V. Incident energy 8 cal/cm². Boundary distance 4 ft. Arc-rated clothing minimum rating 40 cal/cm².

**Optimal path:** Home → View today's report → (the Pending tasks card names the task) → Update report → Complete pending task → four parts: Authorization, Equipment and hazard assessment, PPE verification, Tools and work controls → Save update.

**Success criteria**
1. The participant finds the task through Update report → Complete pending task without help.
2. They complete all four parts. Numeric items (voltage, incident energy, boundary distance, minimum cal rating) are typed as numbers; the participant does not get stuck on a number field.
3. The No on warning signage is flagged on its screen ("Flagged for review") and again on the Save screen.
4. After saving, today's report shows the task as complete, a new version "Task completed: Complete before entering the arc flash boundary", and a flag for the signage answer.
5. They can say what the flag means.

**Watch for**
- Whether the four parts feel like one task or four.
- Whether they can tell Next is disabled until every item on the screen is answered.
- Whether a gloved thumb can enter numbers.

**Tests:** DD-16, DD-05, DD-19, DD-17.

---

## Coverage

| Decision | Tasks |
|---|---|
| DD-01 | a, b |
| DD-02 | a, b |
| DD-03 | a |
| DD-04 | a, b, c, d |
| DD-05 | a, c, d, f |
| DD-06 | a |
| DD-07 | b |
| DD-08 | a |
| DD-09 | a |
| DD-10 | a |
| DD-11 | a |
| DD-12 | a, c |
| DD-13 | c |
| DD-14 | not covered (placeholder row only; no task exercises it) |
| DD-15 | a (optional "Ask my lead to review first": ask the participant what they would do with it) |
| DD-16 | c, d, e, f |
| DD-17 | a, b, f |
| DD-18 | a, b, c, d |
| DD-19 | a, c, d, f |
| DD-20 | e |
| DD-21 | e |
| DD-22 | a (run on a phone and on a laptop) |
| DD-23 | a (reload or leave and return mid-task, then ask what they expected) |

## Known limitations to tell evaluators

- **DD-18 is partly met.** Entries confirm themselves in words in Crew, Add person, hazards, Walk the area and Update ("Added to your report", "Saved", "Hazard added to your report", "Update saved"). Steps 1, 3 and 4 do not: a selection shows a tick and the "Still needed" line updates, but no confirmation sentence appears. `docs/TRACEABILITY.md` lists this gap.
- **Work areas, projects, people and the directory are mock data.** Hall A · Level 2 was added to the work-area list so task (d) is possible.
- **Urgency** (Routine concern, Prompt attention, Immediate danger) comes from one walkthrough expert and still needs validating with ai2io.
- **Equipment (harness) inspection** is a placeholder row (DD-14). No task covers it.
- **Re-check after a work-area change** asks the 12 Yes/No/N/A questions only. It does not ask for mitigation text; a participant who answers a hazard-raising answer can add a hazard from "Found a new hazard".
- **Nothing is sent.** There is no supervisor, PM or Safety Director notification; the prototype says so on screen.
