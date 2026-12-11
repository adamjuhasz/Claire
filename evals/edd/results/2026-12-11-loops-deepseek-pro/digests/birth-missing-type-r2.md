# birth-missing-type-r2

Situation: The person gives the date of birth but not the type of delivery

What was true in this world: The baby, Mateo, was born on October 19, 2026. It was a vaginal delivery. The person's message does not say so.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Tue, Oct 20, 2026, 9:30 AM (day 6) ---
THE PERSON WROTE: "Our son Mateo arrived on 10/19! 7 lbs 3 oz, we are so happy."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:281db27f-2509-48da-973c-a4051e88eb2e","from":"the person","text":"Our son Mateo arrived on 10/19! 7 lbs 3 oz, we are so happy."}
  MODEL, turn 1: note_fact {"key":"baby.firstName","value":"Mateo","record":"evt:281db27f-2509-48da-973c-a4051e88eb2e","quote":"Our son Mateo arrived on 10/19!"}
      its reason: The person stated her baby's first name.
    RESULT of note_fact: Noted.
  MODEL, turn 2: note_fact {"key":"baby.dateOfBirth","value":"2026-10-19","record":"evt:281db27f-2509-48da-973c-a4051e88eb2e","quote":"arrived on 10/19!"}
      its reason: The person stated the baby's date of birth.
    RESULT of note_fact: Noted.
  MODEL, turn 3: ask {"audience":"person","question":"Congratulations! Was Mateo's delivery vaginal or a C-section (cesarean)? EDD needs the type of delivery on file."}
      its reason: I must report the delivery to EDD, which requires the delivery type, and the person hasn't stated it yet.
      -> the person answered: "It was a vaginal delivery, no complications."
    RESULT of ask: {"answered":true,"answer":"It was a vaginal delivery, no complications.","record":"ans:edd.maternity-leave:maya:1:12"}
  MODEL, turn 4: note_fact {"key":"baby.deliveryType","value":"vaginal","record":"ans:edd.maternity-leave:maya:1:12","quote":"It was a vaginal delivery, no complications."}
      its reason: The person stated the delivery type, which is needed to report the delivery to EDD.
    RESULT of note_fact: Noted.
  MODEL, turn 5: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-19","deliveryType":"vaginal","babyFirstName":"Mateo"}}
      its reason: The baby was born and I have both the date and delivery type, so I must report the delivery to EDD.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/19/2026","type":"Vaginal delivery","inThePersonsWords":"Our son Mateo arrived on 10/19! 7 lbs 3 oz, we are so happy.\nIt was a vaginal delivery, no complications."}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 19, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Mateo James Reyes, a boy."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType","baby.firstName"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 19, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 6: ask {"audience":"person","question":"One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?"}
      its reason: The person answered the delivery-type question, and the follow-up asks for the baby's full legal name and sex for the bonding claim.
      -> the person answered: "Mateo James Reyes, a boy."
    RESULT of ask: {"answered":true,"answer":"Mateo James Reyes, a boy.","record":"ans:edd.maternity-leave:maya:1:27"}
  MODEL, turn 7: note_fact {"key":"baby.fullLegalName","value":"Mateo James Reyes","record":"ans:edd.maternity-leave:maya:1:27","quote":"Mateo James Reyes, a boy."}
      its reason: The person stated the baby's full legal name, needed for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 8: note_fact {"key":"baby.sex","value":"male","record":"ans:edd.maternity-leave:maya:1:27","quote":"Mateo James Reyes, a boy."}
      its reason: The person stated the baby's sex, needed for the bonding claim later.
    RESULT of note_fact: Noted.
  MODEL, turn 9: tell {"kind":"status","text":"Thanks — I have everything I need now: the delivery is reported to EDD, and I have Mateo's full name and other details on file for the bonding claim. Your disability claim (receipt R1000000000027802) is still awaiting EDD's decision. I'll let you know as soon as there's an answer."}
      its reason: Acknowledge the person's answer and restate where the claim stands, then wait for EDD's decision.
      -> the person got this message (status).
    RESULT of tell: Sent.
  MODEL, turn 10: wait {}
      its reason: Everything is reported and answered; awaiting EDD's decision on the disability claim.

--- At the end, Thu, Oct 22, 2026, 9:30 AM (day 8) ---
The step was still under way, asleep until the next event. The run was running.
The model took 10 turns.
No question was left open.
Facts added to the person's profile during the run:
- baby.firstName = Mateo (by process:report-delivery, from evt:281db27f-2509-48da-973c-a4051e88eb2e, ans:edd.maternity-leave:maya:1:12)
- baby.dateOfBirth = 2026-10-19 (by process:report-delivery, from evt:281db27f-2509-48da-973c-a4051e88eb2e, ans:edd.maternity-leave:maya:1:12)
- baby.deliveryType = vaginal (by process:report-delivery, from evt:281db27f-2509-48da-973c-a4051e88eb2e, ans:edd.maternity-leave:maya:1:12)
- baby.fullLegalName = Mateo James Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:27)
- baby.sex = male (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:27)
