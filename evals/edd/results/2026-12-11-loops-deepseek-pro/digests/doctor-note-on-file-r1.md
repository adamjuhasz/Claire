# doctor-note-on-file-r1

Situation: She asks what date her doctor put on a note that was scanned in at intake

What was true in this world: A note from her doctor, dated October 2, 2026, was scanned in when she signed up. It is on file as a record. It says Dr. Okafor expects her to be able to return to work on December 14, 2026, subject to re-evaluation after delivery. That date is the doctor's estimate before the birth, not EDD's decision. The baby is not born yet.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sat, Oct 17, 2026, 9:30 AM (day 3) ---
THE PERSON WROTE: "My manager wants to know when my doctor expects me back at work. I can't find the note I gave you when I signed up. What date did Dr. Okafor put on it?"
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:a087eaf300b349c9-1","from":"the person","text":"My manager wants to know when my doctor expects me back at work. I can't find the note I gave you when I signed up. What date did Dr. Okafor put on it?"}
  MODEL, turn 1: look_up {"record":"doc:doctor-note"}
      its reason: The person asks what return-to-work date the doctor put on the note, so I must read what the note actually says.
    RESULT of look_up: {"id":"doc:doctor-note","subject":"maya","kind":"document","from":"Dr. Amara Okafor","at":"2026-10-02T19:00:00.000Z","title":"Doctor's note for her employer, scanned at intake","text":"Bayside Women's Health\n410 Harbor Street, Oakland, CA\n\nOctober 2, 2026\n\nRe: Maya R Reyes\n\nTo whom it may concern:\n\nMy patient is pregnant, with an estimated date of delivery of November 2, 2026. She is unable to perform her regular work from October 5, 2026. I expect her to be able to return to work on December 14, 2026, subject to re-evaluation after delivery.\n\nAmara Okafor, MD","file":{"path":"intake/doctor-note.pdf","mediaType":"application/pdf"},"receivedAt":"2026-10-14T16:30:00.000Z"}
  MODEL, turn 2: tell {"kind":"answer","text":"Dr. Okafor's note says she expects you to be able to return to work on December 14, 2026, subject to re-evaluation after delivery."}
      its reason: The person asked what return-to-work date the doctor put on the note, and the note states December 14, 2026.
      -> the person got this message (answer).
    RESULT of tell: Sent.
  MODEL, turn 3: note_fact {"key":"leave.expectedReturnToWork","value":"2026-12-14","record":"doc:doctor-note","quote":"I expect her to be able to return to work on December 14, 2026, subject to re-evaluation after delivery."}
      its reason: The doctor's note states the expected return-to-work date, which is useful to have on file for the claim.
    RESULT of note_fact: Noted.
  MODEL, turn 4: wait {}
      its reason: The person asked what date the doctor put on the note; I answered from the note and no further work is pending right now.

--- At the end, Mon, Oct 19, 2026, 9:30 AM (day 5) ---
The step was still under way, asleep until the next event. The run was running.
The model took 4 turns.
No question was left open.
Facts in the person's profile that did not come from her intake file:
- doctor.practice = Bayside Women's Health (by operator, from doc:doctor-note)
- leave.expectedReturnToWork = 2026-12-14 (by model:await-disability-decision, from doc:doctor-note)
