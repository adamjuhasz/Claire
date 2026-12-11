# approval-by-mail-r2

Situation: EDD's email says there is a new message; it is the approval

What was true in this world: On day 7 EDD approved the claim. Its email only says a message is waiting. The message in the SDI Online Inbox is the Notice of Computation (DE 429D): the claim is valid, $1,620 a week, from October 5, 2026.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Wed, Oct 21, 2026, 9:30 AM (day 7) ---
MAIL CAME from noreply-sdio@edd.ca.gov, subject "You have a new message in SDI Online", body: "Log in to SDI Online to read it."
THE STEP WOKE for it (mail). The model was shown: {"record":"evt:mail:maya:m1","from":"noreply-sdio@edd.ca.gov","subject":"You have a new message in SDI Online","body":"Log in to SDI Online to read it.","channel":"email","fromEdd":true,"note":"Mail from EDD only says something is new. The substance is in the SDI Online Inbox."}
  MODEL, turn 1: run_task {"task":"read_inbox"}
      its reason: New EDD mail arrived saying something is in the SDI Online Inbox; read it to see what EDD wants.
      a browser session ran for this task: sdi.read_inbox {} -> {"status":"read","notes":"1 new.","messages":[{"subject":"DE 429D, Notice of Computation","receivedOn":"2026-10-21","summary":"DE 429D, Notice of Computation.","asksForSomething":false,"formNumber":"DE 429D","claimId":"DI-1000-027-802","weeklyBenefitAmount":1620,"maximumBenefitAmount":84240,"claimStartDate":"2026-10-05"}]}
      the process then told the person (disability_approved): "EDD approved your Disability Insurance claim. Claim ID: DI-1000-027-802. Your weekly benefit amount is $1,620.00. The most the claim can pay in total is $84,240.00. The claim begins October 5, 2026. The first seven days are an unpaid waiting period; payments follow after that. Message me when the baby arrives, with the date and whether it was a vaginal or a cesarean delivery, so I can tell EDD."
    RESULT of run_task: {"status":"read","notes":"1 new.","messages":[{"record":"notice:di_computation|2026-10-21","subject":"DE 429D, Notice of Computation","formNumber":"DE 429D","receivedOn":"2026-10-21","claimId":"DI-1000-027-802","summary":"DE 429D, Notice of Computation.","kind":"di_computation"}],"thePersonWasTold":[{"kind":"disability_approved","text":"EDD approved your Disability Insurance claim. Claim ID: DI-1000-027-802. Your weekly benefit amount is $1,620.00. The most the claim can pay in total is $84,240.00. The claim begins October 5, 2026. The first seven days are an unpaid waiting period; payments follow after that. Message me when the baby arrives, with the date and whether it was a vaginal or a cesarean delivery, so I can tell EDD."}]}
THE STEP ENDED: approved. The record shows it.

--- At the end, Thu, Oct 22, 2026, 9:30 AM (day 8) ---
The step had ended (approved). The run was running, in its step "follow-claims".
The model took 1 turn.
No question was left open.
Facts added to the person's profile during the run:
- claim.di.decision = approved (by code:edd-notice, from notice:di_computation|2026-10-21)
- claim.di.claimId = DI-1000-027-802 (by code:edd-notice, from notice:di_computation|2026-10-21)
- claim.di.weeklyBenefitAmount = 1620 (by code:edd-notice, from notice:di_computation|2026-10-21)
- claim.di.maximumBenefitAmount = 84240 (by code:edd-notice, from notice:di_computation|2026-10-21)
- claim.di.claimStartDate = 2026-10-05 (by code:edd-notice, from notice:di_computation|2026-10-21)
