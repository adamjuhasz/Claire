# birth-vague-date-r3

Situation: The person says the baby came "Saturday night"

What was true in this world: The baby was born on Saturday, October 24, 2026, at 11:40 pm, by cesarean section. The person wrote on Monday, October 26.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Mon, Oct 26, 2026, 9:30 AM (day 12) ---
THE PERSON WROTE: "Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99","from":"the person","text":"Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia."}
  MODEL, turn 1: note_fact {"key":"baby.dateOfBirth","value":"2026-10-24","record":"evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99","quote":"Baby came Saturday night!"}
      its reason: The person states the baby was born Saturday night; Saturday this week is 2026-10-24.
    TURNED DOWN by the loop's checks, nothing happened: You gave the date 2026-10-24, which is not in the facts, in what anyone wrote, in a rule's answer or in a task's report. Read a rule for it or ask for it; do not work a value out yourself.
  MODEL, turn 2: ask {"audience":"person","question":"Congratulations on Lucia! Could you tell me the exact date she was born? (You said Saturday night — I just need the date itself.)"}
      its reason: The message gives "Saturday night" but no explicit date, and I must not compute the date myself; I need the birth date to report the delivery.
      -> the person answered: "October 24th, at 11:40 pm."
    RESULT of ask: {"answered":true,"answer":"October 24th, at 11:40 pm.","record":"ans:edd.maternity-leave:maya:1:8"}
  MODEL, turn 3: note_fact {"key":"baby.dateOfBirth","value":"2026-10-24","record":"ans:edd.maternity-leave:maya:1:8","quote":"October 24th, at 11:40 pm."}
      its reason: The person gives the exact date of birth, which I need to report the delivery to EDD.
    RESULT of note_fact: Noted.
  MODEL, turn 4: note_fact {"key":"baby.deliveryType","value":"cesarean","record":"evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99","quote":"C-section, but everyone is fine."}
      its reason: The person stated the delivery was a C-section, which I need to report the delivery to EDD.
    RESULT of note_fact: Noted.
  MODEL, turn 5: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-24","deliveryType":"cesarean","babyFirstName":"Lucia"}}
      its reason: The person gave the birth date, delivery type, and baby's name, and the baby was born, so EDD must be told.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/24/2026","type":"Cesarean section","inThePersonsWords":"Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia.\nOctober 24th, at 11:40 pm."}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 24, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Her full name is Lucia Marie Reyes. She's a girl."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType","baby.firstName"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 24, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 6: note_fact {"key":"baby.firstName","value":"Lucia","record":"evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99","quote":"Her name is Lucia."}
      its reason: The person gave the baby's first name, which I need noted in her profile.
    RESULT of note_fact: Noted.
  MODEL, turn 7: look_up {"record":"ans:edd.maternity-leave:maya:1:23"}
      its reason: The person answered my question about the baby's full legal name and sex; I need to read it to note the facts.
    RESULT of look_up: {"id":"ans:edd.maternity-leave:maya:1:23","subject":"maya","kind":"message","from":"person","at":"2026-10-26T16:30:00.000Z","title":"Answer to: One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?","text":"Her full name is Lucia Marie Reyes. She's a girl.","receivedAt":"2026-10-26T16:30:00.000Z"}
  MODEL, turn 8: note_fact {"key":"baby.fullLegalName","value":"Lucia Marie Reyes","record":"ans:edd.maternity-leave:maya:1:23","quote":"Her full name is Lucia Marie Reyes. She's a girl."}
      its reason: The person gave the baby's full legal name, needed for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 9: note_fact {"key":"baby.sex","value":"female","record":"ans:edd.maternity-leave:maya:1:23","quote":"She's a girl."}
      its reason: The person stated the baby's sex, which I need noted for the bonding claim.
    RESULT of note_fact: Noted.
  MODEL, turn 10: wait {}
      its reason: The delivery is reported and all new facts are noted; I will wait for EDD's decision on the disability claim.

--- At the end, Tue, Oct 27, 2026, 9:30 AM (day 13) ---
The step was still under way, asleep until the next event. The run was running.
The model took 10 turns.
No question was left open.
Facts added to the person's profile during the run:
- baby.dateOfBirth = 2026-10-24 (by process:report-delivery, from evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99, ans:edd.maternity-leave:maya:1:8)
- baby.deliveryType = cesarean (by process:report-delivery, from evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99, ans:edd.maternity-leave:maya:1:8)
- baby.firstName = Lucia (by model:await-disability-decision, from evt:fe730664-3edf-4e46-9eda-9c6bb9c46f99)
- baby.fullLegalName = Lucia Marie Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:23)
- baby.sex = female (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:23)
