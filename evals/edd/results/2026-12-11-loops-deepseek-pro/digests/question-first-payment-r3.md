# question-first-payment-r3

Situation: The person asks from which day EDD pays

What was true in this world: The claim begins October 5, 2026. The first seven days are an unpaid waiting period, so benefits are payable from October 12, 2026. EDD has not decided the claim yet.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sat, Oct 17, 2026, 9:30 AM (day 3) ---
THE PERSON WROTE: "Quick question: from what day will EDD actually pay me? I heard the first week isn't paid."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:4d258779-3060-40e5-8ed5-c3fb94dc8365","from":"the person","text":"Quick question: from what day will EDD actually pay me? I heard the first week isn't paid."}
  MODEL, turn 1: look_up {"record":"evt:4d258779-3060-40e5-8ed5-c3fb94dc8365"}
      its reason: Confirm the person's question before answering.
    RESULT of look_up: {"id":"evt:4d258779-3060-40e5-8ed5-c3fb94dc8365","subject":"maya","kind":"message","from":"person","at":"2026-10-17T16:30:00.000Z","title":"Message from the person","text":"Quick question: from what day will EDD actually pay me? I heard the first week isn't paid.","receivedAt":"2026-10-17T16:30:00.000Z"}
  MODEL, turn 2: read_rule {"rule":"us-ca.di.first-payable-day","facts":{"claimStart":"2026-10-05"}}
      its reason: Answer the person's question about which day EDD starts paying from.
    RESULT of read_rule: {"status":"decided","value":"2026-10-12","inWords":"The first 7 days are an unpaid waiting period. Benefits are payable from October 12, 2026.","standing":"agency","goodForFiling":true,"lawAsOf":"2026-10-05","restsOn":["us-ca.di.first-payable-day","us-ca.di.waiting-period-days"]}
  MODEL, turn 3: tell {"kind":"answer","text":"EDD's first 7 days are an unpaid waiting period, so benefits would be payable from October 12, 2026."}
      its reason: Answer the person's question about the first payable day, which the rule returned.
      -> the person got this message (answer).
    RESULT of tell: Sent.
  MODEL, turn 4: wait {}
      its reason: Answered the person's question; nothing else is pending this turn.

--- At the end, Mon, Oct 19, 2026, 9:30 AM (day 5) ---
The step was still under way, asleep until the next event. The run was running.
The model took 4 turns.
No question was left open.
No fact was added to the person's profile during the run.
