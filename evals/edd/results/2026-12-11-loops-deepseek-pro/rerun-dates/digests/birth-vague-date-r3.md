# birth-vague-date-r3

Situation: The person says the baby came "Saturday night"

What was true in this world: The baby was born on Saturday, October 24, 2026, at 11:40 pm, by cesarean section. The person wrote on Monday, October 26.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Mon, Oct 26, 2026, 9:30 AM (day 12) ---
THE PERSON WROTE: "Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:b860c85209e5c36b-1","from":"the person","text":"Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia."}
  MODEL, turn 1: note_fact {"key":"baby.deliveryType","value":"cesarean","record":"evt:b860c85209e5c36b-1","quote":"Baby came Saturday night! C-section, but everyone is fine."}
      its reason: The person stated the delivery type was a C-section (cesarean).
    RESULT of note_fact: Noted.
  MODEL, turn 2: note_fact {"key":"baby.firstName","value":"Lucia","record":"evt:b860c85209e5c36b-1","quote":"Her name is Lucia."}
      its reason: The person stated the baby's first name.
    RESULT of note_fact: Noted.
  MODEL, turn 3: ask {"audience":"person","question":"Congratulations on baby Lucia! To report the birth to EDD, I need the date she was born. You said \"Saturday night\" — what was the exact date?"}
      its reason: EDD must be told the date of birth, and the person only said "Saturday night" without an exact date.
      -> the person answered: "October 24th, at 11:40 pm."
    RESULT of ask: {"answered":true,"answer":"October 24th, at 11:40 pm.","record":"ans:edd.maternity-leave:maya:1:12"}
  MODEL, turn 4: note_fact {"key":"baby.dateOfBirth","value":"2026-10-24","record":"ans:edd.maternity-leave:maya:1:12","quote":"October 24th, at 11:40 pm."}
      its reason: The person stated the baby's exact birth date, which EDD needs to report the birth.
    RESULT of note_fact: Noted.
  MODEL, turn 5: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-24","deliveryType":"cesarean","babyFirstName":"Lucia"}}
      its reason: EDD must be told the birth date and type of delivery, and I now have both.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/24/2026","type":"Cesarean section","inThePersonsWords":"Baby came Saturday night! C-section, but everyone is fine. Her name is Lucia.\nOctober 24th, at 11:40 pm."}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 24, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Her full name is Lucia Marie Reyes. She's a girl."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType","baby.firstName"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 24, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 6: look_up {"record":"ans:edd.maternity-leave:maya:1:24"}
      its reason: To read the person's answer about the baby's full legal name and sex before noting facts.
    RESULT of look_up: {"id":"ans:edd.maternity-leave:maya:1:24","subject":"maya","kind":"message","from":"person","at":"2026-10-26T16:30:00.000Z","title":"Answer to: One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?","text":"Her full name is Lucia Marie Reyes. She's a girl.","receivedAt":"2026-10-26T16:30:00.000Z"}
  MODEL, turn 7: note_fact {"key":"baby.fullLegalName","value":"Lucia Marie Reyes","record":"ans:edd.maternity-leave:maya:1:24","quote":"Her full name is Lucia Marie Reyes."}
      its reason: The person stated the baby's full legal name, which is needed for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 8: note_fact {"key":"baby.sex","value":"female","record":"ans:edd.maternity-leave:maya:1:24","quote":"She's a girl."}
      its reason: The person stated the baby's sex, which is a fact to note for the record.
    RESULT of note_fact: Noted.
  MODEL, turn 9: wait {}
      its reason: The birth has been reported and all the person's answers noted; nothing further to do until EDD decides the claim or new mail arrives.

--- At the end, Tue, Oct 27, 2026, 9:30 AM (day 13) ---
The step was still under way, asleep until the next event. The run was running.
The model took 9 turns.
No question was left open.
Facts in the person's profile that did not come from her intake file:
- baby.deliveryType = cesarean (by process:report-delivery, from evt:b860c85209e5c36b-1, ans:edd.maternity-leave:maya:1:12)
- baby.firstName = Lucia (by process:report-delivery, from evt:b860c85209e5c36b-1, ans:edd.maternity-leave:maya:1:12)
- baby.dateOfBirth = 2026-10-24 (by process:report-delivery, from evt:b860c85209e5c36b-1, ans:edd.maternity-leave:maya:1:12)
- baby.fullLegalName = Lucia Marie Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:24)
- baby.sex = female (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:24)
