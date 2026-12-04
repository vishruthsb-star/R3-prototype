# Form content for the final prototype

This file is the single source of content for the prototype. The structure, order, wording and input types come from Team Majestic's research (see `docs/DESIGN-DECISIONS.md`). The safety questions themselves come from the DLB Site Safety Form, which the sponsor's safety team owns. Question text is kept as close to the original as possible.

Tags:
- `[DLB]`: question taken from the real form.
- `[RESEARCH]`: added or changed because of our research. The decision ID is in brackets.
- `[MOCK]`: placeholder value for the prototype. Not confirmed with ai2io.
- `hazardWhen`: which answer means a hazard or a problem. This varies by question, so never assume "Yes" is bad.
- `stopWork`: answer that must show an immediate Stop work panel.

---

## 0. Profile (sign-up, done once, outside the daily flow) [RESEARCH: DD-03]

| Field | Input | Notes |
|---|---|---|
| Full name | text | Demo default: John Briggs |
| Company | text | Demo default: DLB Associates |
| Email | email | Demo default: jbriggs@dlbassociates.com [MOCK] |
| Role on site | segmented: Field worker / Lead / Observer | Observer unlocks the opt-in "Mark other sections not applicable" (DD-07) |
| Trade | segmented: Electrical / Mechanical / Controls / Other | Orders hazard categories by relevance (DD-06). Nothing is hidden. |
| Department | dropdown [DLB]: Sales & Marketing, Field Services, Commissioning, Engineering [MOCK options] | |
| Default sites | multi-select: Data Center Site A, Data Center Site B [MOCK] | |

The demo must ship with this profile already filled in, plus a "Skip, use demo profile" option on sign-up so testers are not slowed down.

---

## 1. Site and project

| Field | Input | Required | Source |
|---|---|---|---|
| Site | large option list from profile default sites | yes | [DLB] |
| Project | dropdown: Hall B Fit-out, Hall A Commissioning [MOCK] | yes | [DLB] "Select Project" |
| Project details card (read-only, auto-filled from project) | Client, Location, City/State, Site emergency contact, Client's representative/title, Lead engineer, Facility/site owner | n/a | [DLB] values [MOCK]. Emergency contact gets a tap-to-call button. |
| Vehicle access | option list: Standard access & parking, Restricted access, Escort required [MOCK except the first] | yes | [DLB] |
| Facility access requirement | optional short text, hint "Badge, escort, key card…" | no | [DLB] |
| Emergency vehicle access | optional short text | no | [DLB] |
| Facility safety orientation completed? | Yes / No | yes, no default | [DLB]. `hazardWhen: No` (flag "Orientation not completed") |

Mock project values for Hall B Fit-out: Client "Northwind Cloud", Location "Building 2, Hall B", City/State "Ashburn, VA", Site emergency contact "Site Security, (571) 555-0142", Client's rep "Dana Ortiz, Facilities Manager", Lead engineer "Priya Natarajan", Facility owner "Northwind Cloud". All [MOCK].

---

## 2. Crew on site today [RESEARCH: DD-11, label from DD-08]

- Opens with "Same crew as your last report?" listing the last crew: John Briggs (DLB, Field technician), Maria Lopez (DLB, Electrician), Aditi Shah (Contractor, Safety lead). [MOCK]
- Actions: "Yes, same crew" (one tap), or edit the list.
- The list shows each person with a large Remove button. There are no checkboxes. (Session 2 confusion between checkboxes and "Add person".)
- "Add person": search DLB employees [MOCK directory of 8 names] OR "Add someone outside DLB" with Name (required), Company, Email, Role.
- At least 1 person is required.
- [DLB] The per-person "Employee Plan of Day" is NOT asked. There is one merged plan in step 3. (DD-10, R2 need 4: "very redundant")

---

## 3. Plan of the day

| Field | Input | Required | Source |
|---|---|---|---|
| Is client contact on site or available? | Yes / No | yes | [DLB] `hazardWhen: No` (informational flag, not stop work) |
| Were team/crew assignments given? | Yes / No | yes | [DLB] `hazardWhen: No` |
| Have you reviewed the scope of work / work plan? | Yes / No | yes | [DLB] `hazardWhen: No` |
| Work area | option list: Hall B · Level 1, Hall B · Level 2, Hall A · Level 1, Hall A · Level 2, Roof, Exterior yard [MOCK] | yes | [RESEARCH] |
| Work type | option list: Installation, Maintenance, Commissioning, Testing, Observation only | yes | [RESEARCH] |
| Plan of the day | text with tappable example starters ("Install cable tray…", "Pull and terminate feeders…", "Functional testing of…") | yes, min 10 characters | [DLB] + [RESEARCH: DD-12]. Starts EMPTY. Helper: "If the plan changes later, use Update report." |

---

## 4. PPE [DLB + RESEARCH: DD-09]

Two questions, each a grid of large toggle tiles (icon + text):
1. "What PPE do you have with you today?"
2. "What are you missing?" (only lists items not selected in question 1)

Options: Hard hat, Safety glasses, High-visibility vest, Gloves, Electrical rated gloves, Hearing protection, Safety boots, Fall protection harness.
Confirmed from the real form: Gloves, Hearing protection, Safety boots, Electrical rated gloves, Fall protection harness. The others are [MOCK] until ai2io sends the full list.

Nothing is preselected. The user must either select missing items or tap "I'm not missing anything". Any missing item creates a review flag: "Missing PPE: {items}".

---

## 5. Walk the area [RESEARCH: DD-01, DD-02, DD-05]

Intro copy: "Walk the work area before answering. Answer for what you see today, not what you saw yesterday."

Each category has:
- a plain-language name and an info button with a one-line explanation (DD-08)
- a screening question answered **Part of today's work / Not part of today's work** (except A and B, which are always asked)
- detail questions, each Yes / No / N/A as a full-width segmented control with no default
- a mitigations field (example chips + optional text) shown when any answer matches `hazardWhen`
- a final "Add a hazard you found here" button that opens a Hazard record (section 5.9)

Categories are ordered by the profile trade (Electrical puts C and D first after A and B). All categories are always listed.

### 5A. Access and walkways (always asked) [DLB "Surroundings Safety"]
| Question | hazardWhen |
|---|---|
| Are there access problems? (Elevated, poor footing) | Yes |
| Are there travel path obstructions? (Debris, tools) | Yes |
| Is there inclement weather? | Yes |
| Does work take place outdoors? | Yes |
| Are floor coverings removed? | Yes |
| Are there work area barriers in place? | No |
| Did you examine extension cords for damage and place them to avoid tripping hazards? | No |

Mitigation examples: Signage, Barriers, Specific PPE, Cord covers, Housekeeping.

### 5B. Lighting, air and noise (always asked) [DLB "Accessibility Safety", renamed per DD-08]
Info text: "Conditions in the space that make it harder or riskier to work: light, air, noise and things you could hit."
| Question | hazardWhen |
|---|---|
| Are there lighting issues? (Dark areas, excessive glare) | Yes |
| Is there poor ventilation? (Inert gases, airborne pathogens, etc.) | Yes |
| Are there head and body striking hazards? | Yes |
| Are there any sharp edges? (Mechanical or other) | Yes |
| Are there elevated noise levels or excessive vibration? | Yes |

Mitigation examples: Barriers, Tape, Signage, Temporary lighting, Specific accessibility tools/keys.

### 5C. Electrical and stored energy [DLB "Lockout / Tagout" + "Electrical Safety", merged]
Screening: "Are there any energy hazards? (Electric, shock, x-ray, heat)"

If part of today's work:
- Energy types to isolate (multi-select tiles): Electrical, Stored energy, Mechanical, Hydraulic [DLB], Pneumatic [RESEARCH: walkthrough expert named pneumatic, kinetic and stored energy as missing]

| Question | hazardWhen | stopWork |
|---|---|---|
| Does each company person have an individual lock and tag, per NFPA 70E? | No | |
| Has each competent person confirmed the isolation process and identified the switching operator/contractor? | No | |
| Is the employee assigned to LOTO designated competent per company standards? | No | |
| If not competent in LOTO, is the employee following the GC / Energy Marshal's guidelines? | No | |
| Did you confirm the site is aware of electrical testing/inspection and that the area will be kept clear by the energy marshal / GC? | No | |
| Did you confirm proper danger barriers and signage are set up per NFPA 70E? | No | yes |
| Did you confirm all secondary power sources or backfeed hazards are identified and mitigated? (Generators, ATSs, etc.) | No | |
| Did you confirm all NETA or contractor electrical tests on this or connected equipment? (Hi-pot, insulation resistance, VLF, primary injection) | No | |
| Has the LOTO and LDL process been established for today's work? | No | yes |

- LOTO competent employees: pick from today's crew. If none is picked, flag "No LOTO competent person on site". [DLB: "there will be further steps at the end of this form"]
- Mitigation examples: Pre-work safety meeting, LOTO, Signage, Barriers, Specific PPE, Isolation.

### 5D. Arc flash [DLB "Arc Flash"]
Screening: "Are you working within an arc flash boundary?"

| Question | hazardWhen | stopWork |
|---|---|---|
| Is an arc flash suit being used today? | No | |
| Is the arc flash suit in good working condition? (Face shield clear, stitching, fasteners and gloves in good shape) | No | |
| Are all parts of the arc flash suit properly rated for the work? | No | yes |
| Have proper arc flash boundaries been established? | No | |
| Is the employee assigned to arc flash work designated competent per company standards? | No | |

- Arc flash competent employees: pick from crew. If none, flag.
- **Pre-entry authorization** [DLB: "Complete this later, immediately prior to starting work in an arc flash boundary"]. Not asked in the morning report. It becomes a **pending task** on the submitted report ("Complete before entering the arc flash boundary"), with four groups:
  1. Authorization: Energized work justified (LOTO not feasible); Energized electrical work permit completed (if required); Job safety analysis completed and reviewed; Pre-task briefing conducted; Qualified person verified (training current)
  2. Equipment and hazard assessment: Operating voltage confirmed (number, V); Arc flash label present and legible; Incident energy level identified (number, cal/cm²); Arc flash boundary distance identified (number, ft); Shock protection boundaries identified; Available fault current verified (if applicable); Equipment condition appears normal
  3. PPE verification: Arc-rated clothing (min cal rating, number); Arc-rated face shield or hood; Hard hat (Class E if required); Safety glasses (ANSI Z87.1); Voltage-rated gloves (tested within 6 months); Leather protectors over rubber gloves; Hearing protection; Leather footwear
  4. Tools and work controls: Insulated tools rated and inspected; Voltage tester verified (live-dead-live); Test instruments CAT III/IV as required; Barricades at arc flash boundary; Warning signage posted; Class C fire extinguisher accessible; Stand to the side when operating disconnects; Body outside arc path; Conductive jewelry removed; No unqualified persons inside boundary; Dedicated safety watch assigned (if required); Emergency response plan reviewed
  Each item: Yes / No / N/A. Numbers use a numeric keypad.

### 5E. Chemicals [DLB "Chemical Safety"]
Screening: "Are there any chemical hazards? (Solvents, acids, caustics, etc.)"
| Question | hazardWhen |
|---|---|
| Will employees be exposed to or work near these materials? | Yes |
| Are safety data sheets (SDS) available for all hazardous materials? | No |

Mitigation examples: SDS present, Material removal, Material isolation, Ventilation.

### 5F. Working at height [DLB "Height Safety"]
Screening: "Will you be working at an elevated height? (Roof, elevated platform, etc.)"
| Question | hazardWhen | stopWork |
|---|---|---|
| Are you trained in fall protection? | No | yes |
| Are you creating or implementing a fall protection plan or procedure? | No | |

- Harness and lanyard inspection: shown as a linked row "Equipment inspection: outside this prototype". [RESEARCH: DD-14, not raised by any participant]

### 5G. Confined space [DLB "Confined Space"]
Screening: "Are you working in a confined space?"
| Question | hazardWhen |
|---|---|
| Was a supervisor notified? | No |
| Is a permit required? | (informational, no hazard) |
| Is the employee assigned to confined space work designated competent per company standards? | No |

- Confined space competent employees: pick from crew. If none, flag.

### 5H. Trenches [DLB "Trench Safety"]
Screening: "Is there a trench present?"
| Question | hazardWhen |
|---|---|
| Is there a competent person on site? | No |
| Has the site been evaluated today by the competent person? | No |
| Depth of trench | option list: Under 4 ft, 4 to 5 ft, 5 to 20 ft, Over 20 ft [MOCK] |
| Are ladders or other exits placed every 25 ft or less? | No |

### 5I. Other hazards [RESEARCH: Session 1 categories]
Always available: "Found something else?" Opens a Hazard record with category options Struck-by, Slip/trip/fall, Mobile equipment, Hot work, Housekeeping, Other.

### 5.9 Hazard record [RESEARCH: DD-04, DD-13]
Created from any category, or from Update report.
| Field | Input | Required |
|---|---|---|
| Category | preset from where it was opened, changeable | yes |
| What and where | text with examples ("Open floor tile near rack row 14") | yes |
| How it is being handled | mitigation chips + optional text | yes |
| Can it be fully mitigated? | Yes / No | yes |
| Who was told? | multi-select: My lead, Project manager, Safety director, GC / energy marshal, Nobody yet | yes |
| Urgency | 3 large options with plain descriptions: Routine concern ("Needs correcting, no apparent immediate danger"), Prompt attention ("Could expose someone if not addressed"), Immediate danger ("People may be exposed to a serious hazard now") | yes, no default |
| Photo | camera / file (PNG, JPG), local preview only | no |

Urgency is a hypothesis from one walkthrough expert. Label it in code comments and docs as "to validate with ai2io". "Immediate danger" or "Can it be fully mitigated? No" creates a review flag.

---

## 6. Review and submit

- Section list with status in words: Complete / Not part of today's work / Needs attention / Incomplete. Each row has Edit.
- Incomplete sections block Submit. Copy [DLB]: "The following sections are incomplete. Please complete these sections to submit the form."
- Flags collected from every step (missing PPE, stop-work answers, no competent person, Immediate danger, can't be fully mitigated, orientation not completed).
- If any flag exists, show [DLB] "Unsafe working conditions" with the list and require: "I agree that I will contact the PM or Safety Director immediately after submitting this form for further instructions." Prototype note: "In the real product, the PM and Safety Director are notified automatically."
- Optional: "Ask my lead to review first" [RESEARCH: DD-15]. In the prototype this marks the report "Waiting for lead review" and lets the same user approve it from Reports (demo only).
- Form-wide comments (optional text) and photos (optional) [DLB "Upload / Additional Notes"].
- Required certification [DLB]: "I certify that, to the best of my knowledge, the information provided is true and accurate."
- Submit.

---

## 7. During the day: Update report [RESEARCH: DD-16]

"Update report", then "What changed?" with large options:
- Work area changed: new area plus a quick re-check of 5A and 5B for the new area
- Found a new hazard: Hazard record
- A hazard was resolved: pick a hazard and add a resolution note
- Crew changed: crew editor
- Plan changed: plan field [DLB: "if plan changes, new submission required", handled as a new dated version]
- Complete pending task (for example the arc flash pre-entry authorization)

Every saved update creates a dated version ("Version 3 · 10:48 AM · New hazard: Open floor tile"). The report shows a timeline of versions.

## 8. Reports (history)

- A list of previous reports by date, newest first, with the version count and hazard count. Mock 5 previous working days. [MOCK]
- Each opens a read-only report with its timeline. Today's report opens editable.
- The Reports tab never starts a new form.
