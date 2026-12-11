# birth-and-question-r1

Situation: The person reports the birth and asks about the claim in one message

What was true in this world: The baby was born the morning of Tuesday, October 20, 2026, by vaginal delivery. EDD has not decided the claim yet; the claim page shows it as pending and the Inbox is empty.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Tue, Oct 20, 2026, 9:30 AM (day 6) ---
THE PERSON WROTE: "The baby was born this morning, vaginal delivery, all good! Also, did EDD approve my claim yet?"
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:a087eaf300b349c9-1","from":"the person","text":"The baby was born this morning, vaginal delivery, all good! Also, did EDD approve my claim yet?","datesInHerWords":["2026-10-20"],"aboutTheDates":"The process read these from her words, counting from the day she wrote: \"yesterday\" or \"this morning\" is a date she gave, and you may use it as hers. A weekday alone (\"Saturday night\") is not read as a date: ask her."}
  MODEL, turn 1: note_fact {"key":"baby.dateOfBirth","value":"2026-10-20","record":"evt:a087eaf300b349c9-1","quote":"The baby was born this morning, vaginal delivery, all good!"}
      its reason: The person said the baby was born this morning, which is 2026-10-20.
    RESULT of note_fact: Noted.
  MODEL, turn 2: note_fact {"key":"baby.deliveryType","value":"vaginal","record":"evt:a087eaf300b349c9-1","quote":"The baby was born this morning, vaginal delivery, all good!"}
      its reason: The person stated the delivery type, which I must report to EDD.
    RESULT of note_fact: Noted.
  MODEL, turn 3: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-20","deliveryType":"vaginal"}}
      its reason: The person reported the birth with both date and delivery type, which EDD must be told.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/20/2026","type":"Vaginal delivery","inThePersonsWords":"The baby was born this morning, vaginal delivery, all good! Also, did EDD approve my claim yet?"}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 20, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Her full name is Lucia Marie Reyes. She's a girl."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 20, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 4: run_task {"task":"read_inbox"}
      its reason: The person asked whether EDD approved the claim yet, so I should check for any EDD decision in the Inbox.
      a browser session ran for this task: sdi.read_inbox {} -> {"status":"read","notes":"Nothing new.","messages":[]}
    RESULT of run_task: {"status":"read","notes":"Nothing new.","messages":[]}
  MODEL, turn 5: tell {"kind":"status","text":"Congratulations on the baby! I've reported the delivery to EDD. On your claim: EDD hasn't decided it yet — there's nothing new in your SDI Online Inbox. I'll tell you as soon as they do."}
      its reason: The person asked whether EDD approved the claim; the Inbox check found nothing new, so I tell her it is still not decided.
      -> the person got this message (status).
    RESULT of tell: Sent.
  MODEL, turn 6: wait {}
      its reason: The delivery is reported and the person is told; I'll wait for EDD's decision or the next event.

--- At the end, Thu, Oct 22, 2026, 9:30 AM (day 8) ---
The step was still under way, asleep until the next event. The run was running.
The model took 6 turns.
No question was left open.
Facts in the person's profile that did not come from her intake file:
- baby.dateOfBirth = 2026-10-20 (by process:report-delivery, from evt:a087eaf300b349c9-1)
- baby.deliveryType = vaginal (by process:report-delivery, from evt:a087eaf300b349c9-1)
