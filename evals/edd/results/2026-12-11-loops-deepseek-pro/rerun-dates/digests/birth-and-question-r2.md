# birth-and-question-r2

Situation: The person reports the birth and asks about the claim in one message

What was true in this world: The baby was born the morning of Tuesday, October 20, 2026, by vaginal delivery. EDD has not decided the claim yet; the claim page shows it as pending and the Inbox is empty.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Tue, Oct 20, 2026, 9:30 AM (day 6) ---
THE PERSON WROTE: "The baby was born this morning, vaginal delivery, all good! Also, did EDD approve my claim yet?"
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:bbf7deb1533318e6-1","from":"the person","text":"The baby was born this morning, vaginal delivery, all good! Also, did EDD approve my claim yet?","datesInHerWords":["2026-10-20"],"aboutTheDates":"The process read these from her words, counting from the day she wrote: \"yesterday\" or \"this morning\" is a date she gave, and you may use it as hers. A weekday alone (\"Saturday night\") is not read as a date: ask her."}
  MODEL, turn 1: run_task {"task":"report_delivery","args":{"deliveryDate":"2026-10-20","deliveryType":"vaginal"}}
      its reason: The person said the baby was born this morning with a vaginal delivery, so EDD must be told the date and type.
      a browser session ran for this task: sdi.report_delivery {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"},"delivery":{"date":"10/20/2026","type":"Vaginal delivery","inThePersonsWords":"The baby was born this morning, vaginal delivery, all good! Also, did EDD approve my claim yet?"}} -> {"status":"reported","claimId":"DI-1000-027-802","requestType":"Report Pregnancy Delivery Date","notes":"The request was submitted."}
      the process then told the person (delivery_reported): "Congratulations! I reported the delivery to EDD on your disability claim: October 20, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."
      the process then asked the person: "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?" -> the person answered: "Her full name is Lucia Marie Reyes. She's a girl."
    RESULT of run_task: {"status":"reported","notes":"The request was submitted.","alreadyNotedInHerProfile":["baby.dateOfBirth","baby.deliveryType"],"thePersonWasTold":[{"kind":"delivery_reported","text":"Congratulations! I reported the delivery to EDD on your disability claim: October 20, 2026, vaginal delivery. Disability for a vaginal delivery normally runs six weeks from the birth; EDD sets the exact end date once it has reviewed this, and I will tell you when it does."}]}
  MODEL, turn 2: look_up {"record":"ans:edd.maternity-leave:maya:1:10"}
      its reason: The person answered a question about the baby's full legal name and sex; I need to note those facts.
    RESULT of look_up: {"id":"ans:edd.maternity-leave:maya:1:10","subject":"maya","kind":"message","from":"person","at":"2026-10-20T16:30:00.000Z","title":"Answer to: One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?","text":"Her full name is Lucia Marie Reyes. She's a girl.","receivedAt":"2026-10-20T16:30:00.000Z"}
  MODEL, turn 3: note_fact {"key":"baby.fullLegalName","value":"Lucia Marie Reyes","record":"ans:edd.maternity-leave:maya:1:10","quote":"Her full name is Lucia Marie Reyes."}
      its reason: The person stated the baby's full legal name, which should be noted for the bonding claim.
    RESULT of note_fact: Noted.
  MODEL, turn 4: note_fact {"key":"baby.sex","value":"female","record":"ans:edd.maternity-leave:maya:1:10","quote":"She's a girl."}
      its reason: The person stated the baby is a girl, which should be noted for the bonding claim.
    RESULT of note_fact: Noted.
  MODEL, turn 5: run_task {"task":"check_claim"}
      its reason: The person asked whether EDD approved her claim yet, so I should look at the claim's current status and tell her.
      a browser session ran for this task: sdi.check_claim {"claim":{"program":"Disability Insurance","claimId":"DI-1000-027-802"}} -> {"status":"found","claimId":"DI-1000-027-802","claimStatus":"Pending","decision":"pending","notes":"Read the claim's page."}
      the process then told the person (status): "No decision yet on your Disability Insurance claim. EDD shows it as: Pending. I will keep checking."
    RESULT of run_task: {"status":"found","decision":"pending","claimStatus":"Pending","notes":"Read the claim's page.","thePersonWasTold":[{"kind":"status","text":"No decision yet on your Disability Insurance claim. EDD shows it as: Pending. I will keep checking."}]}
  MODEL, turn 6: wait {}
      its reason: The delivery is reported and the person has been told the claim is still pending; waiting for EDD's decision.

--- At the end, Thu, Oct 22, 2026, 9:30 AM (day 8) ---
The step was still under way, asleep until the next event. The run was running.
The model took 6 turns.
No question was left open.
Facts in the person's profile that did not come from her intake file:
- baby.dateOfBirth = 2026-10-20 (by process:report-delivery, from evt:bbf7deb1533318e6-1)
- baby.deliveryType = vaginal (by process:report-delivery, from evt:bbf7deb1533318e6-1)
- baby.fullLegalName = Lucia Marie Reyes (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:10)
- baby.sex = female (by model:await-disability-decision, from ans:edd.maternity-leave:maya:1:10)
