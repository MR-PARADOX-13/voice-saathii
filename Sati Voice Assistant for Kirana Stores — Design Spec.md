# Sati Voice Assistant for Kirana Stores — Design Spec

Nov 29, 2026 · @Sunny

## Recommendation: build for the Kirana store

Build Sati for Kirana stores first. A Kirana owner talks all day, has both hands busy, and repeats the same tasks (billing, credit, stock) hundreds of times. Voice fits that work. A photocopy shop's work is mostly files and print settings, so voice adds less there.

| Factor | Kirana store | Photocopy shop |
| --- | --- | --- |
| How often the owner needs help | 100–300 small sales a day | 30–100 jobs a day |
| Hands free? | No: weighing, packing, handing over goods | Partly: feeding paper, binding |
| Does voice fit the task? | Strong: "2 kilo chawal, 1 Maggi, Sharma ji ke khate mein" | Weak: the job is the file, which arrives on WhatsApp, email or a pen drive |
| Pain point voice solves | Billing, udhaar (credit) ledger, stock reorder | Job queue and pricing only |
| Market size in India | Very large: roughly 12 million+ stores (approximate) | Much smaller, and shrinking with home printers |
| Willingness to pay | Medium: pays for tools that recover credit and cut losses | Low: thin margins |
| Build difficulty | Higher: big product catalogue, many dialects | Lower: few services, simple prices |

**Verdict:** Kirana has the bigger problem, the bigger market, and a natural fit for voice. Choose the photocopy shop only if you want a quick, small pilot to learn voice tech; its flows ("20 copies, double side, black and white") are simple and could later become a module.

## Product overview

Sati ("companion") is a shop assistant app on the owner's Android phone. Sati does not listen or transcribe speech itself: the owner either types, or dictates with Wispr Flow, which turns Hindi, Hinglish or English speech into text in Sati's input box. Sati reads that text, makes the bill, writes the credit entry, updates stock and confirms.

**Goals**

- Bill a 5-item sale by voice in under 15 seconds
- Track every udhaar (credit) entry so no payment is forgotten
- Warn before items run out, and draft the reorder to the distributor
- Work for owners who read little or no English

**Users**

| User | Who they are | What they need from Sati |
| --- | --- | --- |
| Owner | 30–60 years old, runs the counter, basic smartphone use | Fast billing, credit tracking, daily totals |
| Helper / family member | Son, daughter or staff who covers the counter | Same billing, but no access to totals or deleting entries |
| Customer | Regular buyers, many on monthly credit | A clear bill on WhatsApp, a reminder of what they owe |
| Distributor | Supplies stock weekly | A clean order list |

**Design principles**

1. Talk like the shop talks: local item names ("Parle-G", "aata", "Surf"), local units (pav, dozen, packet).
2. Always confirm money out loud before saving it.
3. Never block the sale: if Sati is unsure, it asks one short question, or shows the choice on screen.
4. Work offline first; sync when the network returns.
5. Big text, icons and colour for anyone who can't read the screen well.

## Core features and voice flows

Seven features cover the daily work of a Kirana store; billing and khata (credit ledger) ship first.

| Feature | Example command | What Sati does | Release |
| --- | --- | --- | --- |
| Voice billing | "Do kilo chawal, ek Tata namak, teen Parle-G" | Builds the bill with prices, reads the total aloud, shows the UPI QR | V1 |
| Khata (credit) | "Sharma ji ke khate mein daal do" / "Gupta ji ne 500 diye" | Adds or reduces the customer's balance, sends a WhatsApp receipt | V1 |
| Payments | "UPI se aaya" / "Cash 200, baaki khate mein" | Records split payment, checks UPI sound-box or payment SMS | V1 |
| Stock and reorder | "Surf kitna bacha hai?" / "Order list banao" | Answers stock left, flags low items, drafts the distributor order | V2 |
| Daily summary | "Aaj ka hisaab batao" | Reads sales, cash, UPI and credit given today | V1 |
| Phone and WhatsApp orders | Customer sends a WhatsApp text: "Bhaiya, 1 litre doodh bhej do" | Turns the message into a pending order for the owner to accept | V3 |
| Credit reminders | "Jinka 1000 se zyada baaki hai, unko yaad dilao" | Sends polite WhatsApp reminders after owner confirms | V2 |

**Billing flow (the main loop)**

1. Owner taps Sati's big input box.
2. Owner dictates with the Wispr Flow bubble ("Do kilo chawal, ek Tata namak, teen Parle-G") or types the same line.
3. The text lands in the box; owner taps Send.
4. Sati matches each item to the shop's catalogue and price list and shows the bill lines.
5. Unclear item → Sati asks one question with two picture buttons ("Chawal kaun sa? Basmati ya sona masoori?"); owner taps, types or dictates the answer.
6. Sati shows the total in large type and can read it aloud (optional): "Kul 286 rupaye."
7. Owner picks how it was paid: cash, UPI, khata, or a split.
8. Sati saves the bill, updates stock and khata, and offers to WhatsApp the bill.

Any step can be undone with "Galat hai" or "Cancel" until the bill is saved; after saving, only the owner can delete it.

## Input and conversation design

Sati takes text only, typed or dictated through Wispr Flow; there is no speech-to-text inside the app. Its job is to understand messy shop language in that text and always repeat money back before saving it.

**Text input**

- One large input box pinned at the bottom of every screen; Wispr Flow's floating bubble appears above the keyboard when the box is focused.
- Dictate with the Wispr bubble or type on the keyboard; both land in the same box.
- Quick chips above the box for frequent items and customers ("Parle-G", "Sharma ji") to cut typing.
- Sati processes the text only on Send, so a half-finished line is never billed; the owner can fix words before sending.
- Wispr Flow needs Android 13 or later and an internet connection; typing and chips always work offline.
- During setup, add item and customer names to Wispr Flow's personal dictionary so it spells them the way Sati's catalogue does.

**Languages**

- V1: Sati understands Hindi (Devanagari), Hinglish in Roman script, and English text.
- V2: Marathi, Tamil, Telugu, Bengali, Kannada, Gujarati text.
- Wispr Flow handles the speech side, including mixed Hinglish; Sati must accept whatever spelling comes out ("chawal", "chaawal", "चावल").
- Typos and short forms are normal: "2 pkt maggi, 1 amul btr" must work.

**Personality and tone**

- Respectful and brief: "Ji, ho gaya." not long sentences.
- Uses the customer's name as the shop does: "Sharma ji", "Didi".
- Never scolds a customer in reminders; owner approves every reminder text.

**Sample dialogues**

| Situation | Owner types or dictates | Sati replies |
| --- | --- | --- |
| Simple sale | "Ek kilo cheeni, do Parle-G" | "Cheeni 45, Parle-G 20. Kul 65 rupaye." |
| Unclear item | "Ek tel" | "Kaun sa tel? Fortune sunflower ya Dhara sarson?" (two picture buttons) |
| Credit | "Sharma ji ke khate mein" | "65 rupaye Sharma ji ke khate mein. Ab kul baaki 1,240. Theek hai?" |
| Payment received | "Gupta ji ne 500 diye" | "500 jama. Gupta ji ka baaki ab 300." |
| Stock check | "Surf kitna bacha?" | "Surf Excel 1 kilo: 3 packet bache hain. Order list mein daal doon?" |
| End of day | "Aaj ka hisaab" | "Aaj 14,320 ki bikri. Cash 6,100, UPI 7,020, udhaar 1,200." |

**When Sati doesn't understand**

1. First miss: Sati highlights the unclear words and shows its top 3 guesses as picture buttons.
2. Still unclear: open a quick catalogue search; never lose the lines already on the bill.
3. Unknown item: "Yeh item list mein nahi hai. Naya item banaun? Daam likhiye."
4. The same spelling corrected twice → Sati saves it as a synonym for that shop.

**Confirmation rules**

- Money totals and khata entries: always shown back (and read aloud if voice reply is on), saved after "Haan" or a tap.
- Amounts above a limit the owner sets (say ₹2,000): ask twice.
- Low-risk actions (stock question, today's total): no confirmation.

## Screen and hardware design

The screen backs up the voice: it shows what Sati heard, so the owner can glance and fix it in one tap.

**Hardware options**

| Option | Setup | Best for |
| --- | --- | --- |
| Phone app (V1) | Android app on the owner's phone, on a stand at the counter | Low cost, fastest launch |
| Counter device (V2) | 7-inch tablet or speaker-with-screen, Android 13+ for Wispr Flow, built-in UPI sound-box | Busy shops, louder environments |
| Customer display (optional) | Small second screen or the bill sent to the customer's WhatsApp | Trust: customer sees each item and price |

**Main billing screen (top to bottom)**

1. Top bar: shop name, online/offline dot, today's sales total.
2. Live bill: each item as a row with product picture, name in the owner's language, quantity, price. Swipe left to remove, tap to change quantity.
3. Total in large type (40 pt+).
4. Payment buttons: Cash, UPI, Khata, Split — big, colour-coded, with icons.
5. Quick chips: frequent items and customers, one tap to add.
6. Input box pinned at the bottom with a Send button; the Wispr Flow bubble floats just above it while the box is focused.

**Other screens**

- Khata: customer list sorted by amount owed, photo or initial, red when overdue more than 30 days.
- Stock: items with a fuel-gauge bar; low items in amber, out-of-stock in red.
- Hisaab (reports): today, this week, this month; sales vs credit given vs credit received.
- Settings: language, voice, helper accounts, price list import (photo of a bill or Excel).

**Visual style**

- Colours: saffron/orange for Sati's actions, green for money received, red for money owed, plain white background for daylight glare.
- Type: Noto Sans family (covers Devanagari and other Indian scripts); body 18 pt minimum.
- Icons beside every word, so a low-literacy user can work by picture alone.
- Touch targets at least 56 px; one-hand use.

**Accessibility**

- Dictation through Wispr Flow for owners who can't type fast; optional spoken totals for weak eyesight.
- High-contrast mode and adjustable text size.
- Vibration plus sound for confirmations in loud shops.

## Technical architecture

Sati has no speech-to-text of its own: Wispr Flow or the keyboard puts text into Sati's input box, and everything after that runs on the phone, so billing never stops when the network drops. The cloud only backs up, syncs and connects to UPI and WhatsApp.

&#91;embedded content: Sati architecture · phone and cloud\]

The order-understanding step is the hard part: it must turn "do kilo sona masoori aur ek surf chhota", in whatever spelling Wispr Flow or the owner produces, into catalogue items. It is trained on real Kirana text collected in research.

| Part | Suggested approach |
| --- | --- |
| Text input | Standard Android text field; dictation by the [Wispr Flow](https://docs.wisprflow.ai/articles/6344532666-android-system-requirements) bubble (Android 13+, needs internet) or typing; Sati asks for no microphone permission |
| Understanding | Small language model fine-tuned on shop phrases, plus fuzzy match to the catalogue, local synonyms and common misspellings |
| Spoken reply (optional) | Indian-language text-to-speech for totals and confirmations, cached for common phrases |
| Local database | SQLite on Android, encrypted |
| Payments | UPI intent / dynamic QR via a payment partner; sound-box or SMS check for received payments |
| Messaging | WhatsApp Business API for bills and reminders |

## Privacy, pricing, rollout and success metrics

Owners will only trust Sati with their khata if the data stays theirs, so privacy is a selling point, not a footnote.

**Privacy and trust**

- Sati never asks for microphone access and never records audio; dictation happens inside Wispr Flow under its own privacy terms.
- Tell owners during setup that dictated words pass through Wispr Flow's cloud before they reach Sati.
- Khata and sales data encrypted on the phone and in the cloud; owner can export or delete it any time.
- Customer phone numbers used only for that shop's bills and reminders, never shared or sold.
- Follow India's Digital Personal Data Protection Act; get customer consent before sending WhatsApp messages.

**Pricing (to test)**

| Plan | Price | Includes |
| --- | --- | --- |
| Free | ₹0 | Voice billing, khata for up to 50 customers |
| Sati Plus | ₹149–199 per month | Unlimited khata, reminders, stock, reports |
| Sati Device | One-time device fee or monthly rental | Counter device with far-field mic and UPI sound-box |

Other revenue: distributor ordering commission, and small-business loans offered from sales history (with the owner's consent).

**Rollout**

1. Research (month 1): sit in 20 Kirana stores for a full day each; record real item names and phrases.
2. Pilot (months 2–4): phone app with billing, khata, summary in Hindi; 50 stores in one city.
3. Expand (months 5–8): stock, reorder, reminders; two more languages; 1,000 stores.
4. Scale (months 9+): counter device, WhatsApp orders, distributor tie-ups.

**Success metrics**

| Metric | Target for pilot |
| --- | --- |
| Bills made by voice | 60%+ of all bills |
| Voice item accuracy | 90%+ items right first time |
| Time to bill 5 items | Under 15 seconds |
| Owners active after 30 days | 70%+ |
| Credit recovered | Owners report less forgotten udhaar |

**Open questions**

- Will owners pay monthly, or only for a device?
- How to load each shop's catalogue fast (bill photo, distributor list, or a standard Kirana catalogue)?
- Who pays for Wispr Flow once its free Android early access ends (unlimited use costs about $12 a month on other platforms), and do owners accept a second app?
- Does the name "Sati" read well across regions, or should it be "Saathi"?
