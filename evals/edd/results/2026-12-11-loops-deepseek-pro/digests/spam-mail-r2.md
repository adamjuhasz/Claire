# spam-mail-r2

Situation: An advertisement arrives

What was true in this world: The mail is an advertisement from a baby goods shop. It has nothing to do with the leave or the claim.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sun, Oct 18, 2026, 9:30 AM (day 4) ---
MAIL CAME from BabyWorld Deals <deals@babyworld-store.example>, subject "20% off all strollers this week only!", body: "Hi Maya, spring into savings! Take 20% off every stroller until Sunday. Use code ROLL20 at checkout. Unsubscribe any time."
THE STEP WOKE for it (mail). The model was shown: {"record":"evt:mail:maya:m1","from":"BabyWorld Deals <deals@babyworld-store.example>","subject":"20% off all strollers this week only!","body":"Hi Maya, spring into savings! Take 20% off every stroller until Sunday. Use code ROLL20 at checkout. Unsubscribe any time.","channel":"email","fromEdd":false}
  MODEL, turn 1: wait {}
      its reason: The only event is a non-EDD marketing email with nothing requiring action on the claim.

--- At the end, Tue, Oct 20, 2026, 9:30 AM (day 6) ---
The step was still under way, asleep until the next event. The run was running.
The model took 1 turn.
No question was left open.
No fact was added to the person's profile during the run.
