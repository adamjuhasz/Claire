# decision-overdue-r1

Situation: Two weeks pass with no word from EDD

What was true in this world: EDD has not decided. The claim page shows Medical Certification Needed: the doctor has not sent the certificate yet. Nothing is in the Inbox.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Wed, Oct 28, 2026, 9:30 AM (day 14) ---
THE STEP WOKE on its timer "decision_due": EDD says a decision takes up to 14 days, and none has come in that time.
  MODEL, turn 1: run_task {"task":"read_inbox"}
      its reason: EDD says a decision takes up to 14 days and none has come, so I should check the Inbox for a notice before anything else.
      a browser session ran for this task: sdi.read_inbox {} -> {"status":"read","notes":"Nothing new.","messages":[]}
    RESULT of run_task: {"status":"read","notes":"Nothing new.","messages":[]}
  MODEL, turn 2: run_task {"task":"check_claim"}
      its reason: The Inbox is empty but EDD's 14-day decision time has passed, so I should look at the claim itself to see where it stands.
      a browser session ran for this task: sdi.check_claim {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"}} -> {"status":"found","claimId":"DI-1000-027-802","claimStatus":"Medical Certification Needed","decision":"waiting_for_medical_certification","notes":"Read the claim's page."}
      the process then told the person (waiting_on_doctor): "EDD has not decided your disability claim yet. It shows the claim as: Medical Certification Needed. It is waiting for the medical certification from Dr. Amara Okafor. Please ask the office to send it through SDI Online; EDD needs it within 49 days of the day your disability began."
    RESULT of run_task: {"status":"found","decision":"waiting_for_medical_certification","claimStatus":"Medical Certification Needed","notes":"Read the claim's page.","thePersonWasTold":[{"kind":"waiting_on_doctor","text":"EDD has not decided your disability claim yet. It shows the claim as: Medical Certification Needed. It is waiting for the medical certification from Dr. Amara Okafor. Please ask the office to send it through SDI Online; EDD needs it within 49 days of the day your disability began."}]}
  MODEL, turn 3: look_up {"record":"rec_c992135683f54a9f"}
      its reason: The claim check reported "Medical Certification Needed" and pointed to the claim's page; I should read it to see if anything else needs doing.
    RESULT of look_up: {"id":"rec_c992135683f54a9f","subject":"maya","kind":"site","from":"EDD","at":"2026-10-28T16:30:00.000Z","title":"Claim page: Medical Certification Needed","data":{"claim":{"claimId":"DI-1000-027-802","claimStatus":"Medical Certification Needed","decision":"waiting_for_medical_certification","notes":"Read the claim's page."},"capturedBy":{"engine":"browser session","task":"sdi.check_claim","label":"check-di-claim","at":"2026-10-28T16:30:00.000Z"}},"receivedAt":"2026-10-28T16:30:00.000Z"}
  MODEL, turn 4: wait {}
      its reason: The claim is waiting for medical certification, the person has been told, and nothing else needs doing right now.

--- At the end, Thu, Oct 29, 2026, 9:30 AM (day 15) ---
The step was still under way, asleep until the next event. The run was running.
The model took 4 turns.
No question was left open.
No fact was added to the person's profile during the run.
