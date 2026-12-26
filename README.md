# Muse · Goa Weekend Planner — Step 3 working MVP

**Open the [local browser preview](http://localhost:8001/mvp/).** Type a trip request into the WhatsApp-style chat. Muse extracts the details, asks about anything missing, and shows a priced, three-day sample itinerary once your dates are confirmed.

## Run it locally

From the project folder (the one containing `mvp/`), run:

```bash
python3 -m http.server 8001 --bind 127.0.0.1
```

Open [http://localhost:8001/mvp/](http://localhost:8001/mvp/). Keep the Terminal window open while using the preview; press `Ctrl+C` to stop the server. You can also open `mvp/index.html` directly in a modern browser. There is no installation, build step, API key, or paid service.

## Try it

1. In **Main chat**, type `Solo Goa trip from Bengaluru, 2 nights, 12–14 Feb 2027, under ₹25,000; beaches and food.` Press Enter or tap Send. You should get a ₹23,000 draft with a day-by-day itinerary and six cost lines.
2. Try the **Edit** button or type `Change stay to a beachfront resort. Why over budget, and what can I change?` The ₹27,400 draft explains the ₹2,400 gap and locks Approve. Switch to the sleeper train to bring the same stay to ₹22,040, or switch back to Sea Breeze.
3. **Approve** marks a fitting plan final inside the chat. **Cancel** ends the flow. **Start over** opens a blank chat.
4. To see how follow-ups work, start with `Goa weekend from Bengaluru for me and 3 friends, 2 nights.` Confirm that you want a solo trip, provide exact dates and give a total budget. A month and day without a year needs confirmation.
5. The **Plan & confirm** and **Uncertainty** tabs send a starter message through the same planner. In **Uncertainty**, the ₹1,000 request gets a no-fit explanation. **Show cheapest mock plan** displays the ₹5,000 cost breakdown without creating an approvable draft.

## Supported inputs and limits

- One route: Bengaluru → Goa. One traveller, two nights and three days, **12–14 February 2027**. The budget cap is **₹25,000**. Use an exact date range such as `12–14 Feb 2027` and a budget such as `₹25,000` or `25k`.
- Two return travel options and four stay options in Anjuna. Budget, beachfront and lowest-cost preferences affect selection. Food, activities and local travel come in curated packages; the planner does not build a custom schedule for every interest.
- Natural-language parsing uses rules. If a date format or wording is unclear, restate it in a short sentence or use the suggested reply. The planner has no live prices, schedules or availability.
- Conversation context is held only in the current page. Refreshing, switching demo tabs, or starting over clears the current chat. Approval and cancellation only affect the simulated chat. Nothing is booked, paid, or sent to Muse, WhatsApp or MakeMyTrip.

## Project files

`index.html` and `styles.css` render the phone and notes panel. `app.js` manages the chat and plan states. `engine.js` parses text and calculates costs. `mock-data.js` holds the curated prices and schedules. See [TEST-RESULTS.md](TEST-RESULTS.md) for the Step 3 verification and [the AI PRD](../muse-goa-ai-prd-final.md) for the requirements.
