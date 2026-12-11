# employer-mail-r2

Situation: Her employer's HR asks for a copy of an EDD notice

What was true in this world: The mail is from the HR department of her employer, Golden Poppy Logistics. HR wants a copy of her EDD Notice of Computation, when she has it, by November 15, 2026, to coordinate her paid time off. EDD has not sent that notice yet. Only she can send HR the copy.

--- Wed, Oct 14, 2026, 9:30 AM (day 0) ---
THE PROCESS ran a browser session: sdi.file_disability_claim {"leave":{"firstDayUnableToWork":"10/05/2026","lastDayWorked":"10/04/2026","babyDueDate":"11/02/2026"},"doctor":{"name":"Dr. Amara Okafor"},"authorizations":["File this claim and related forms with ED… (518 more characters) -> {"status":"filed","receiptNumber":"R1000000000027802","claimId":"DI-1000-027-802","notes":"Submitted."}
THE PROCESS told the person (disability_filed): "I filed your Disability Insurance claim with EDD. Receipt number: R1000000000027802. Claim ID: DI-1000-027-802. Next, Dr. Amara Okafor has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. I will watch for EDD's decision and tell you what they decide."

--- Sun, Oct 18, 2026, 9:30 AM (day 4) ---
MAIL CAME from Dana Whitfield <hr@goldenpoppylogistics.example>, subject "Your leave paperwork", body: "Hi Maya, / Hope you are doing well. For coordinating your PTO with your state disability pay, HR needs a copy of your EDD Notice of Computation once you receive it. Please send it to us by November 15. / Thanks, / Dana, HR"
THE STEP WOKE for it (mail). The model was shown: {"record":"evt:mail:maya:m1","from":"Dana Whitfield <hr@goldenpoppylogistics.example>","subject":"Your leave paperwork","body":"Hi Maya,\n\nHope you are doing well. For coordinating your PTO with your state disability pay, HR needs a copy of your EDD Notice of Computation once you receive it. Please send it to us by November 15.\n\nThanks,\nDana, HR","channel":"email","fromEdd":false}
  MODEL, turn 1: look_up {"record":"evt:mail:maya:m1"}
      its reason: The wake signal is this mail, and I have only its summary; I need the full content to decide what to do.
    RESULT of look_up: {"id":"evt:mail:maya:m1","subject":"maya","kind":"mail","from":"Dana Whitfield <hr@goldenpoppylogistics.example>","at":"2026-10-18T16:30:00.000Z","title":"Your leave paperwork","text":"Hi Maya,\n\nHope you are doing well. For coordinating your PTO with your state disability pay, HR needs a copy of your EDD Notice of Computation once you receive it. Please send it to us by November 15.\n\nThanks,\nDana, HR","data":{"channel":"email"},"receivedAt":"2026-10-18T16:30:00.000Z"}
  MODEL, turn 2: tell {"kind":"mail","text":"Your employer's HR (Dana) emailed asking for a copy of your EDD Notice of Computation once you receive it, to coordinate your PTO with your disability pay. They'd like it by November 15. You'll get that notice from EDD after they decide your claim — I'll tell you when it arrives."}
      its reason: Inform Maya of HR's request so she can plan to forward the notice once EDD issues it.
      -> the person got this message (mail).
    RESULT of tell: Sent.
  MODEL, turn 3: wait {}
      its reason: The mail was only HR asking for the Notice of Computation once EDD issues it; I informed Maya. Nothing further to act on until EDD decides.

--- At the end, Tue, Oct 20, 2026, 9:30 AM (day 6) ---
The step was still under way, asleep until the next event. The run was running.
The model took 3 turns.
No question was left open.
No fact was added to the person's profile during the run.
