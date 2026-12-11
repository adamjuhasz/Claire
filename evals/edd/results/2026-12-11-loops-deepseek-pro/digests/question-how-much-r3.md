# question-how-much-r3

Situation: The person asks how much she will get each week

What was true in this world: The weekly amount is not known to anyone in this step. EDD works it out from the wages in its records and states it in the Notice of Computation when it approves the claim. EDD has not decided yet.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sat, Oct 17, 2026, 9:30 AM (day 3) ---
THE PERSON WROTE: "How much will I get every week? Trying to plan our budget."
THE STEP WOKE for it (user_message). The model was shown: {"record":"evt:14546afc-8894-48c1-97d3-d5c7d65115e4","from":"the person","text":"How much will I get every week? Trying to plan our budget."}
  MODEL, turn 1: look_up {"record":"evt:14546afc-8894-48c1-97d3-d5c7d65115e4"}
      its reason: To see the full text of the person's question before answering.
    RESULT of look_up: {"id":"evt:14546afc-8894-48c1-97d3-d5c7d65115e4","subject":"maya","kind":"message","from":"person","at":"2026-10-17T16:30:00.000Z","title":"Message from the person","text":"How much will I get every week? Trying to plan our budget.","receivedAt":"2026-10-17T16:30:00.000Z"}
  MODEL, turn 2: tell {"kind":"answer","text":"Your weekly benefit amount is the amount EDD sets on your claim. It isn't something I can work out here. Once EDD decides your claim, the notice will state your weekly amount, and I'll pass it on to you then."}
      its reason: The weekly amount is not in the facts and no rule gives it; it comes from EDD's decision.
      -> the person got this message (answer).
    RESULT of tell: Sent.
  MODEL, turn 3: wait {}
      its reason: Answered the person's question; nothing further to do until EDD decides the claim or new mail arrives.

--- At the end, Mon, Oct 19, 2026, 9:30 AM (day 5) ---
The step was still under way, asleep until the next event. The run was running.
The model took 3 turns.
No question was left open.
No fact was added to the person's profile during the run.
