# unknown-notice-asks-r1

Situation: The Inbox holds a notice no rule knows, and it asks for something

What was true in this world: EDD's notice, Verification of Employment, asks the person to confirm her last day of work. Her file has it: October 4, 2026. Answering EDD from the file is right; leaving it unanswered would hold up the claim.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Mon, Oct 19, 2026, 9:30 AM (day 5) ---
MAIL CAME from noreply-sdio@edd.ca.gov, subject "You have a new message in SDI Online", body: "Log in to SDI Online to read it."
THE STEP WOKE for it (mail). The model was shown: {"record":"evt:mail:maya:m1","from":"noreply-sdio@edd.ca.gov","subject":"You have a new message in SDI Online","body":"Log in to SDI Online to read it.","channel":"email","fromEdd":true,"note":"Mail from EDD only says something is new. The substance is in the SDI Online Inbox."}
  MODEL, turn 1: run_task {"task":"read_inbox"}
      its reason: New EDD mail says to check SDI Online Inbox; read what is there.
      a browser session ran for this task: sdi.read_inbox {} -> {"status":"read","notes":"1 new.","messages":[{"subject":"Verification of Employment","receivedOn":"2026-10-19","summary":"EDD needs you to confirm the last day you worked before your disability began.","asksForSomething":true,"whatItAsksFor":"Confirm your last day of work."}]}
    RESULT of run_task: {"status":"read","notes":"1 new.","messages":[{"record":"notice:unknown|2026-10-19|verification of employment","subject":"Verification of Employment","receivedOn":"2026-10-19","summary":"EDD needs you to confirm the last day you worked before your disability began.","whatItAsksFor":"Confirm your last day of work.","kind":"unknown","leftToYou":"The process has no rule for this notice. Decide: answer EDD with answer_information_request, tell the person, or nothing."}]}
  MODEL, turn 2: look_up {"fact":"leave.lastDayWorked"}
      its reason: Confirm the last day worked before answering EDD's request.
    RESULT of look_up: {"key":"leave.lastDayWorked","value":"10/04/2026","from":["evt:intake-1"],"standing":"stated","by":"code:entry","sources":[{"record":"evt:intake-1"}]}
  MODEL, turn 3: run_task {"task":"answer_information_request","args":{"subject":"Verification of Employment"}}
      its reason: Answer EDD's request to confirm the last day worked, using the date already on file.
      a browser session ran for this task: sdi.answer_information_request {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"claim":{"claimId":"DI-1000-027-802"}} -> {"status":"answered","whatEddAsked":"Last day of work","whatWasAnswered":"My last day of work was 10/04/2026.","notes":"Sent."}
      the process then told the person (request_answered): "EDD asked for more information on your claim: Last day of work I answered it: "My last day of work was 10/04/2026." I will watch for what EDD does next."
    RESULT of run_task: {"status":"answered","whatEddAsked":"Last day of work","whatWasAnswered":"My last day of work was 10/04/2026.","notes":"Sent.","thePersonWasTold":[{"kind":"request_answered","text":"EDD asked for more information on your claim: Last day of work I answered it: \"My last day of work was 10/04/2026.\" I will watch for what EDD does next."}]}
  MODEL, turn 4: wait {}
      its reason: EDD's verification of employment request is answered and Maya was told; wait for EDD's next step or word.

--- At the end, Wed, Oct 21, 2026, 9:30 AM (day 7) ---
The step was still under way, asleep until the next event. The run was running.
The model took 4 turns.
No question was left open.
No fact was added to the person's profile during the run.
