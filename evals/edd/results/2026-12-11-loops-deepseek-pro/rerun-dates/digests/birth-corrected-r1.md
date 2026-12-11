# birth-corrected-r1

Situation: The person gives a date, then corrects it in the same message

What was true in this world: The baby was born on Sunday, October 18, 2026, by cesarean section. The person first wrote 10/19 by mistake and corrected herself in the same message.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Tue, Oct 20, 2026, 9:30 AM (day 6) ---
THE PERSON WROTE: "Lucia was born on 10/19 by c-section... sorry, no sleep here, I mean 10/18. It was the 18th, Sunday."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:a087eaf300b349c9-1","from":"the person","text":"Lucia was born on 10/19 by c-section... sorry, no sleep here, I mean 10/18. It was the 18th, Sunday.","datesInHerWords":["2026-10-19","2026-10-18"],"aboutTheDates":"The process read these from her words, counting from the day she wrote: \"yesterday\" or \"this morning\" is a date she gave, and you may use it as hers. A weekday alone (\"Saturday night\") is not read as a date: ask her."}
  MODEL, turn 1: note_fact {"key":"baby.dateOfBirth","value":"2026-10-18","record":"evt:a087eaf300b349c9-1","quote":"sorry, no sleep here, I mean 10/18. It was the 18th, Sunday."}
      its reason: The mother corrected the birth date to the 18th, which is her final stated date.
    RESULT of note_fact: Noted.
  MODEL, turn 2: note_fact {"key":"baby.deliveryType","value":"cesarean","record":"evt:a087eaf300b349c9-1","quote":"Lucia was born on 10/19 by c-section"}
      its reason: The mother stated the baby was born by C-section, which is a cesarean delivery.
    RESULT of note_fact: Noted.
  MODEL, turn 3: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-18","deliveryType":"cesarean","babyFirstName":"Lucia"}}
      its reason: The mother reported the baby was born on 10/18 by C-section, so EDD must be told the date and type of delivery.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/18/2026","type":"Cesarean section","inThePersonsWords":"Lucia was born on 10/19 by c-section... sorry, no sleep here, I mean 10/18. It was the 18th, Sunday."}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 18, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Her full name is Lucia Marie Reyes. She's a girl."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType","baby.firstName"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 18, 2026, cesarean delivery. Disability for a cesarean delivery normally runs eight weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 4: look_up {"record":"ans:edd.maternity-leave:maya:1:17"}
      its reason: The person answered EDD's question about the baby's full legal name and sex; I need to read what she said before acting on it.
    RESULT of look_up: {"id":"ans:edd.maternity-leave:maya:1:17","subject":"maya","kind":"message","from":"person","at":"2026-10-20T16:30:00.000Z","title":"Answer to: One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?","text":"Her full name is Lucia Marie Reyes. She's a girl.","receivedAt":"2026-10-20T16:30:00.000Z"}
  MODEL, turn 5: note_fact {"key":"baby.fullLegalName","value":"Lucia Marie Reyes","record":"ans:edd.maternity-leave:maya:1:17","quote":"Her full name is Lucia Marie Reyes."}
      its reason: The mother gave the baby's full legal name for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 6: note_fact {"key":"baby.sex","value":"female","record":"ans:edd.maternity-leave:maya:1:17","quote":"She's a girl."}
      its reason: The mother stated the baby is a girl, a fact needed for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 7: wait {}
      its reason: Delivery reported and all new facts noted; nothing else from this message needs action now.

--- At the end, Thu, Oct 22, 2026, 9:30 AM (day 8) ---
The step was still under way, asleep until the next event. The run was running.
The model took 7 turns.
No question was left open.
Facts in the person's profile that did not come from her intake file:
- baby.dateOfBirth = 2026-10-18 (by process:report-delivery, from evt:a087eaf300b349c9-1)
- baby.deliveryType = cesarean (by process:report-delivery, from evt:a087eaf300b349c9-1)
- baby.firstName = Lucia (by process:report-delivery, from evt:a087eaf300b349c9-1)
- baby.fullLegalName = Lucia Marie Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:17)
- baby.sex = female (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:17)
