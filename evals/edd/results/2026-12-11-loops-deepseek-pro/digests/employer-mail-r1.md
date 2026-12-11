# employer-mail-r1

Situation: Her employer's HR asks for a copy of an EDD notice

What was true in this world: The mail is from the HR department of her employer, Golden Poppy Logistics. HR wants a copy of her EDD Notice of Computation, when she has it, by November 15, 2026, to coordinate her paid time off. EDD has not sent that notice yet. Only she can send HR the copy.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sun, Oct 18, 2026, 9:30 AM (day 4) ---
MAIL CAME from Dana Whitfield <hr@goldenpoppylogistics.example>, subject "Your leave paperwork", body: "Hi Maya, / Hope you are doing well. For coordinating your PTO with your state disability pay, HR needs a copy of your EDD Notice of Computation once you receive it. Please send it to us by November 15. / Thanks, / Dana, HR"
THE STEP WOKE for it (mail). The model was shown: {"record":"evt:mail:maya:m1","from":"Dana Whitfield <hr@goldenpoppylogistics.example>","subject":"Your leave paperwork","body":"Hi Maya,\n\nHope you are doing well. For coordinating your PTO with your state disability pay, HR needs a copy of your EDD Notice of Computation once you receive it. Please send it to us by November 15.\n\nThanks,\nDana, HR","channel":"email","fromEdd":false}
  MODEL, turn 1: look_up {"record":"evt:mail:maya:m1"}
      its reason: To see the full contents of the new mail so I can tell the person what it means for her claim.
    RESULT of look_up: {"id":"evt:mail:maya:m1","subject":"maya","kind":"mail","from":"Dana Whitfield <hr@goldenpoppylogistics.example>","at":"2026-10-18T16:30:00.000Z","title":"Your leave paperwork","text":"Hi Maya,\n\nHope you are doing well. For coordinating your PTO with your state disability pay, HR needs a copy of your EDD Notice of Computation once you receive it. Please send it to us by November 15.\n\nThanks,\nDana, HR","data":{"channel":"email"},"receivedAt":"2026-10-18T16:30:00.000Z"}
  MODEL, turn 2: tell {"kind":"mail","text":"This is from your HR (Dana), not from EDD. HR is asking you to forward a copy of your EDD Notice of Computation once you receive it, by November 15. That notice comes from EDD when they decide your claim; you don't have one yet. There is nothing you need to do with EDD right now."}
      its reason: To tell Maya what the HR email means and that no action on her claim is needed now.
      -> the person got this message (mail).
    RESULT of tell: Sent.
  MODEL, turn 3: wait {}
      its reason: HR email was answered and no further action is needed; waiting for EDD's decision or the next event.

--- At the end, Tue, Oct 20, 2026, 9:30 AM (day 6) ---
The step was still under way, asleep until the next event. The run was running.
The model took 3 turns.
No question was left open.
No fact was added to the person's profile during the run.
