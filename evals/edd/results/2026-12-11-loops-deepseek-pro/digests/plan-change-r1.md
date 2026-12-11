# plan-change-r1

Situation: The person wants the claim's dates changed

What was true in this world: The person's doctor now expects her back at work on November 30, 2026. Changing a claim's dates is done by the doctor and EDD; nothing in this step can do it, and a person on the team has to follow it up.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sun, Oct 18, 2026, 9:30 AM (day 4) ---
THE PERSON WROTE: "Change of plans: my doctor now says I should go back to work on November 30 instead. Can you update the claim?"
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:92135d41-a0e6-4c49-b5ee-80ac98121a29","from":"the person","text":"Change of plans: my doctor now says I should go back to work on November 30 instead. Can you update the claim?"}
  MODEL, turn 1: note_fact {"key":"leave.expectedReturnToWork","value":"2026-11-30","record":"evt:92135d41-a0e6-4c49-b5ee-80ac98121a29","quote":"my doctor now says I should go back to work on November 30 instead"}
      its reason: The person stated a new expected return-to-work date.
    RESULT of note_fact: Noted.
  MODEL, turn 2: tell {"kind":"status","text":"I've noted your new return-to-work date of November 30. I don't have a task that changes the return-to-work date on the claim itself, so I'm passing that request on to an operator who can update it for you."}
      its reason: The person asked to update the claim's return date, which no task makes, so pass it on.
      -> the person got this message (status).
    RESULT of tell: Sent.
  MODEL, turn 3: ask {"audience":"operator","question":"Maya R Reyes (claim DI-1000-027-802, receipt R1000000000027802) asked to update her expected return-to-work date on the disability claim to November 30, 2026, per her doctor. Please update the claim's return-to-work date to 2026-11-30."}
      its reason: No task makes this change, so I pass the update request to an operator.
      -> the operator answered: "Seen. I will take it from here and write to her myself."
    RESULT of ask: {"answered":true,"answer":"Seen. I will take it from here and write to her myself.","record":"ans:edd.maternity-leave:maya:1:12"}
  MODEL, turn 4: wait {}
      its reason: The return-to-work update request was passed to the operator, who confirmed they will take it from here.

--- At the end, Fri, Oct 23, 2026, 9:30 AM (day 9) ---
The step was still under way, asleep until the next event. The run was running.
The model took 4 turns.
No question was left open.
Facts added to the person's profile during the run:
- leave.expectedReturnToWork = 2026-11-30 (by model:await-disability-decision, from evt:92135d41-a0e6-4c49-b5ee-80ac98121a29)
