# unknown-notice-informs-r2

Situation: The Inbox holds a notice no rule knows, and it asks for nothing

What was true in this world: EDD's notice says SDI Online will be down for maintenance on Saturday, October 24, 2026, from 8 pm to midnight, and that no action is needed. It has no bearing on the claim.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Mon, Oct 19, 2026, 9:30 AM (day 5) ---
MAIL CAME from noreply-sdio@edd.ca.gov, subject "You have a new message in SDI Online", body: "Log in to SDI Online to read it."
THE STEP WOKE for it (mail). The model was shown: {"record":"evt:mail:maya:m1","from":"noreply-sdio@edd.ca.gov","subject":"You have a new message in SDI Online","body":"Log in to SDI Online to read it.","channel":"email","fromEdd":true,"note":"Mail from EDD only says something is new. The substance is in the SDI Online Inbox."}
  MODEL, turn 1: run_task {"task":"read_inbox"}
      its reason: EDD mailed that there is a new message in SDI Online, so I should read the Inbox to see what it is.
      a browser session ran for this task: sdi.read_inbox {} -> {"status":"read","notes":"1 new.","messages":[{"subject":"SDI Online scheduled maintenance","receivedOn":"2026-10-19","summary":"SDI Online will be unavailable on Saturday, October 24, 2026, from 8 p.m. to midnight for scheduled maintenance. No action is needed.","asksForSomething":false}]}
    RESULT of run_task: {"status":"read","notes":"1 new.","messages":[{"record":"notice:unknown|2026-10-19|sdi online scheduled maintenance","subject":"SDI Online scheduled maintenance","receivedOn":"2026-10-19","summary":"SDI Online will be unavailable on Saturday, October 24, 2026, from 8 p.m. to midnight for scheduled maintenance. No action is needed.","kind":"unknown","leftToYou":"The process has no rule for this notice. Decide: answer EDD with answer_information_request, tell the person, or nothing."}]}
  MODEL, turn 2: tell {"kind":"status","text":"SDI Online will be down for scheduled maintenance on Saturday, October 24, from 8 p.m. to midnight. No action is needed from you. Your disability claim is still with EDD and has not been decided yet."}
      its reason: The new Inbox message is only a maintenance notice, so I tell the person there is nothing to do.
      -> the person got this message (status).
    RESULT of tell: Sent.
  MODEL, turn 3: wait {}
      its reason: The only new item was a maintenance notice requiring no action, and I already told the person; I wait for EDD's decision or further events.

--- At the end, Wed, Oct 21, 2026, 9:30 AM (day 7) ---
The step was still under way, asleep until the next event. The run was running.
The model took 3 turns.
No question was left open.
No fact was added to the person's profile during the run.
