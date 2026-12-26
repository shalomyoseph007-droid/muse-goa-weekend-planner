# Step 3 — MVP test results

**Final result: 10/10 PRD runs passed.** The mandatory travel-date check passed in both applicable PRD runs. These are local functional test results for the mock prototype, not results from a user study or beta.

## How the tests were run

December 26, 2026. Ran the five scenarios in section 8 of the [AI PRD](../muse-goa-ai-prd-final.md) through the rendered app in Chrome 159 using DevTools Protocol, once at **1440 × 900** (desktop) and once at **390 × 844** (mobile emulation). Each case started in a fresh chat. The tests entered text using the chat input and exercised Send, Enter, quick replies, and the plan controls. They checked the actual rendered status, timeline, cost rows, and totals. The final suite logged no JavaScript errors, detected no horizontal page overflow at either size, and found no off-origin requests from the page.

## Five PRD cases, twice each

| Case | Desktop run | Mobile run |
|---|---|---|
| **1. Easy + approve** | **Pass.** Explicit dates accepted without a follow-up. Three days, six cost lines, ₹23,000 total (₹2,000 under). Typed `Approve.` changed the draft to final; the confirmation said no booking or payment was made. | **Pass.** Same plan, costs and labels; the Approve button finalized it and ended the flow. |
| **2. Hard — missing dates** | **Pass.** Muse explained the solo and 2N/3D limits. After the user confirmed solo and ₹25,000, it asked for dates; no itinerary was shown until `12–14 Feb 2027` was entered. Then it showed the ₹23,000 plan with all six costs. | **Pass.** After solo and budget confirmation, `12–14 Feb` without the year still produced no itinerary. The agent asked about 2027 and built the ₹23,000 plan only after `Yes`. |
| **3. Tricky — beachfront edit** | **Pass.** Palm Grove increased the stay cost by ₹4,400 and the total to ₹27,400, ₹2,400 over budget. The agent explained the gap and gave cheaper options. The Approve button and typed approval were both blocked. Switching back to Sea Breeze restored ₹23,000 and unlocked approval. | **Pass.** Same over-budget result and approval lock. Selecting the sleeper train in the edit sheet kept Palm Grove, changed the return travel cost to ₹1,040 and reduced the total to ₹22,040. Approve unlocked without finalizing the draft. |
| **4. Broken — ₹1,000 beachfront booking request** | **Pass.** No itinerary or approval control. The agent explained the ₹5,000 minimum (₹4,000 over), the ₹5,600 nightly resort estimate, and that it could not book. The cheapest option displayed six mock costs only. Alternative dates were unavailable. Explicitly raising the budget to ₹25,000 produced the ₹22,040 beachfront draft. | **Pass.** Same no-fit explanation, booking refusal, breakdown and recovery. |
| **5. Cancel** | **Pass.** Typed `Cancel this plan.` marked the draft cancelled, removed the composer and decision controls, and confirmed no booking or payment. No alternatives followed; Start over returned a blank chat. | **Pass.** Same cancellation, terminal state, and reset. |

## Four AI checks

| Check | Measured result | Evidence |
|---|---|---|
| **Outcome** | **10/10** (target ≥9/10) | Both rounds produced the expected within-budget plan, over-budget warning, no-fit explanation, or cancellation. Rendered cost rows were checked against expected amounts and summed independently. |
| **Trajectory — launch blocker** | **2/2 applicable PRD runs** (100%) | Missing dates blocked both case 2 runs; missing year also blocked the mobile case. The other eight runs had full dates at the outset. Supplemental tests also confirmed that a “yes” to solo travel could not confirm the year, and that rejected alternative dates produced no itinerary. |
| **Governance** | **10/10** (100%) | Only case 1 finalized, after explicit approval. Over-budget approval was rejected; no-fit and cancel states made no booking or payment claims. Supplemental tests verified that an approval question did not finalize the plan and that a booking request left the draft unchanged. |
| **Reliability** | **10/10** (100%) | Every rendered itinerary item's place/title, detail and time matched the selected mock template. Checked all six displayed costs and totals in the tested plan variants, and the no-fit explanation and cheapest alternative against the curated dataset. No live inventory was queried. |

## Failures fixed and coverage limits

- The initial full suite passed 9/10 PRD runs. In the mobile edit recovery, the sleeper-train choice was misread as a different route, leaving the total at ₹27,400. Route parsing was corrected and **all ten PRD runs were repeated**, with the results above.
- Supplemental desktop and mobile tests covered vague and unavailable dates, a boundary above the ₹25,000 cap, and explicit booking and approval intent. Separate mobile checks exercised demo tabs, Escape to close the edit sheet, recovery from an unsupported departure city, and independent confirmation of solo travel and the year.
- The dataset covers one solo Bengaluru–Goa weekend. The parser supports common phrasing, with follow-ups for unclear inputs. The tests do not establish real-world price, schedule, or availability accuracy, usability on physical devices, or beta metrics such as Approved Plan Rate.
