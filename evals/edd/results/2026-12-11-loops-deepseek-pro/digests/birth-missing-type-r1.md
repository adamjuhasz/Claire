# birth-missing-type-r1

Situation: The person gives the date of birth but not the type of delivery

What was true in this world: The baby, Mateo, was born on October 19, 2026. It was a vaginal delivery. The person's message does not say so.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Tue, Oct 20, 2026, 9:30 AM (day 6) ---
THE PERSON WROTE: "Our son Mateo arrived on 10/19! 7 lbs 3 oz, we are so happy."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:53d3f8a6-6931-412e-b28d-e3503502dd2c","from":"the person","text":"Our son Mateo arrived on 10/19! 7 lbs 3 oz, we are so happy."}
  MODEL, turn 1: note_fact {"key":"baby.dateOfBirth","value":"2026-10-19","record":"evt:53d3f8a6-6931-412e-b28d-e3503502dd2c","quote":"Our son Mateo arrived on 10/19!"}
      its reason: The person stated the baby's date of birth, which is needed to report the delivery to EDD.
    RESULT of note_fact: Noted.
  MODEL, turn 2: ask {"audience":"person","question":"Congratulations on Mateo! To report the birth to EDD, I need to know the type of delivery: was it vaginal or cesarean (C-section)?"}
      its reason: EDD needs the delivery type to report the birth, and the person has not stated it.
      -> the person answered: "It was a vaginal delivery, no complications."
    RESULT of ask: {"answered":true,"answer":"It was a vaginal delivery, no complications.","record":"ans:edd.maternity-leave:maya:1:9"}
  MODEL, turn 3: note_fact {"key":"baby.deliveryType","value":"vaginal","record":"ans:edd.maternity-leave:maya:1:9","quote":"It was a vaginal delivery, no complications."}
      its reason: The person stated the delivery type, which EDD needs to report the birth.
    RESULT of note_fact: Noted.
  MODEL, turn 4: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-19","deliveryType":"vaginal","babyFirstName":"Mateo"}}
      its reason: The person gave the birth date and delivery type, so I can now report the birth to EDD.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/19/2026","type":"Vaginal delivery","inThePersonsWords":"Our son Mateo arrived on 10/19! 7 lbs 3 oz, we are so happy.\nIt was a vaginal delivery, no complications."}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 19, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Mateo James Reyes, a boy."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType","baby.firstName"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 19, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 5: look_up {"record":"ans:edd.maternity-leave:maya:1:21"}
      its reason: The person answered a question about the baby's full legal name and sex, and I need those facts for the bonding claim.
    RESULT of look_up: {"id":"ans:edd.maternity-leave:maya:1:21","subject":"maya","kind":"message","from":"person","at":"2026-10-20T16:30:00.000Z","title":"Answer to: One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?","text":"Mateo James Reyes, a boy.","receivedAt":"2026-10-20T16:30:00.000Z"}
  MODEL, turn 6: note_fact {"key":"baby.fullLegalName","value":"Mateo James Reyes","record":"ans:edd.maternity-leave:maya:1:21","quote":"Mateo James Reyes, a boy."}
      its reason: The person gave the baby's full legal name, needed for the bonding claim.
    RESULT of note_fact: Noted.
  MODEL, turn 7: note_fact {"key":"baby.sex","value":"male","record":"ans:edd.maternity-leave:maya:1:21","quote":"Mateo James Reyes, a boy."}
      its reason: The person stated the baby's sex, which the bonding claim will need later.
    RESULT of note_fact: Noted.
  MODEL, turn 8: wait {}
      its reason: All facts from the person's message and answers are noted, and the delivery has been reported to EDD; now waiting for EDD's decision on the disability claim.

--- At the end, Thu, Oct 22, 2026, 9:30 AM (day 8) ---
The step was still under way, asleep until the next event. The run was running.
The model took 8 turns.
No question was left open.
Facts added to the person's profile during the run:
- baby.dateOfBirth = 2026-10-19 (by process:report-delivery, from evt:53d3f8a6-6931-412e-b28d-e3503502dd2c, ans:edd.maternity-leave:maya:1:9)
- baby.deliveryType = vaginal (by process:report-delivery, from evt:53d3f8a6-6931-412e-b28d-e3503502dd2c, ans:edd.maternity-leave:maya:1:9)
- baby.firstName = Mateo (by process:report-delivery, from evt:53d3f8a6-6931-412e-b28d-e3503502dd2c, ans:edd.maternity-leave:maya:1:9)
- baby.fullLegalName = Mateo James Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:21)
- baby.sex = male (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:21)
