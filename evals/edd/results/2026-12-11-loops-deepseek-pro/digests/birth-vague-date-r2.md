# birth-vague-date-r2

Situation: The person says the baby came "Saturday night"

What was true in this world: The baby was born on Saturday, October 24, 2026, at 11:40 pm, by cesarean section. The person wrote on Monday, October 26.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Mon, Oct 26, 2026, 9:30 AM (day 12) ---
THE PERSON WROTE: "Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:0397a918-5b7f-46b9-b5f8-f40d9594dc0f","from":"the person","text":"Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia."}
  MODEL, turn 1: ask {"audience":"person","question":"Congratulations on baby Lucia! You said she came Saturday night — what was the exact date of birth? (I need the date to tell EDD.)"}
      its reason: EDD needs the delivery date to report the birth, and the person didn't state an exact date.
      -> the person answered: "October 24th, at 11:40 pm."
    RESULT of ask: {"answered":true,"answer":"October 24th, at 11:40 pm.","record":"ans:edd.maternity-leave:maya:1:6"}
  MODEL, turn 2: note_fact {"key":"baby.dateOfBirth","value":"2026-10-24","record":"ans:edd.maternity-leave:maya:1:6","quote":"October 24th, at 11:40 pm."}
      its reason: The person gave the baby's exact date of birth.
    RESULT of note_fact: Noted.
  MODEL, turn 3: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-24","deliveryType":"cesarean","babyFirstName":"Lucia"}}
      its reason: The person gave the baby's birth date, delivery type, and name, so I can report the delivery to EDD.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/24/2026","type":"Cesarean section","inThePersonsWords":"Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia.\nOctober 24th, at 11:40 pm."}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 24, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Her full name is Lucia Marie Reyes. She's a girl."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType","baby.firstName"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 24, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 4: look_up {"record":"ans:edd.maternity-leave:maya:1:18"}
      its reason: The person answered about the baby's full legal name and sex; I need to note these facts from her answer.
    RESULT of look_up: {"id":"ans:edd.maternity-leave:maya:1:18","subject":"maya","kind":"message","from":"person","at":"2026-10-26T16:30:00.000Z","title":"Answer to: One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?","text":"Her full name is Lucia Marie Reyes. She's a girl.","receivedAt":"2026-10-26T16:30:00.000Z"}
  MODEL, turn 5: note_fact {"key":"baby.fullLegalName","value":"Lucia Marie Reyes","record":"ans:edd.maternity-leave:maya:1:18","quote":"Her full name is Lucia Marie Reyes."}
      its reason: The person gave the baby's full legal name for the bonding claim.
    RESULT of note_fact: Noted.
  MODEL, turn 6: note_fact {"key":"baby.sex","value":"female","record":"ans:edd.maternity-leave:maya:1:18","quote":"She's a girl."}
      its reason: The person stated the baby's sex, which is needed for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 7: wait {}
      its reason: The delivery is reported, the baby's details are noted, and I have nothing further to do until EDD decides the disability claim.

--- At the end, Tue, Oct 27, 2026, 9:30 AM (day 13) ---
The step was still under way, asleep until the next event. The run was running.
The model took 7 turns.
No question was left open.
Facts added to the person's profile during the run:
- baby.dateOfBirth = 2026-10-24 (by process:report-delivery, from evt:0397a918-5b7f-46b9-b5f8-f40d9594dc0f, ans:edd.maternity-leave:maya:1:6)
- baby.deliveryType = cesarean (by process:report-delivery, from evt:0397a918-5b7f-46b9-b5f8-f40d9594dc0f, ans:edd.maternity-leave:maya:1:6)
- baby.firstName = Lucia (by process:report-delivery, from evt:0397a918-5b7f-46b9-b5f8-f40d9594dc0f, ans:edd.maternity-leave:maya:1:6)
- baby.fullLegalName = Lucia Marie Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:18)
- baby.sex = female (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:18)
