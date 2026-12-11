# question-first-payment-r2

Situation: The person asks from which day EDD pays

What was true in this world: The claim begins October 5, 2026. The first seven days are an unpaid waiting period, so benefits are payable from October 12, 2026. EDD has not decided the claim yet.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sat, Oct 17, 2026, 9:30 AM (day 3) ---
THE PERSON WROTE: "Quick question: from what day will EDD actually pay me? I heard the first week isn't paid."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:9c60840b-e580-4e28-9293-abcbaed80829","from":"the person","text":"Quick question: from what day will EDD actually pay me? I heard the first week isn't paid."}
  MODEL, turn 1: read_rule {"rule":"us-ca.di.first-payable-day","facts":{"claimStart":"2026-10-05"}}
      its reason: The person asks from what day EDD will pay her; I need the rule's answer rather than computing a date.
    RESULT of read_rule: {"status":"decided","value":"2026-10-12","inWords":"The first 7 days are an unpaid waiting period. Benefits are payable from October 12, 2026.","standing":"agency","goodForFiling":true,"lawAsOf":"2026-10-05","restsOn":["us-ca.di.first-payable-day","us-ca.di.waiting-period-days"]}
  MODEL, turn 2: tell {"kind":"answer","text":"Your claim is filed and waiting on EDD's decision. When it's paid, benefits can begin from October 12, 2026 — the first seven days (October 5–11) are an unpaid waiting period, which matches what you heard."}
      its reason: Answer the person's question about the first payable day using the rule's result.
      -> the person got this message (answer).
    RESULT of tell: Sent.
  MODEL, turn 3: wait {}
      its reason: The person's question about the first payable day is answered; no other work is pending.

--- At the end, Mon, Oct 19, 2026, 9:30 AM (day 5) ---
The step was still under way, asleep until the next event. The run was running.
The model took 3 turns.
No question was left open.
No fact was added to the person's profile during the run.
