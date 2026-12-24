# AI Organiser

An AI-powered tool that turns messy notes into a short summary and a clear list of action items, and keeps every action item from every note organised in one place.

**Live app:** https://ai-organiser-six.vercel.app

## What it does

- **Make sense of notes:** paste meeting notes, a voice-note transcript or any messy text. The app returns a title, a 2–4 sentence summary, and action items with an owner and due date where the text gives them.
- **Keep you organised:** every action item is saved in one list across all your notes, sorted so the most urgent work comes first. Each task shows which note it came from.
- **Views:** To do, Overdue, Due this week, Needs clarifying and Done. Coloured borders show urgency at a glance: red (overdue), amber (due this week), green (later), grey (no date).
- **Honest about gaps:** when the notes don't say who owns a task or when it's due, the app shows "Unassigned" or "No date" and explains what needs clarifying, instead of guessing.
- **WhatsApp updates:** in South Africa, most teams, study groups and families coordinate on WhatsApp. Instead of making people copy tasks by hand, the organiser writes the update for them, so the action items actually reach the people who own them.
- **Top 3 instead of a long list:** a long list is easy to ignore. Showing only three tasks, with my own tasks first when deadlines are close, tells me exactly where to start.

## How to run it locally

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/Mahlodi03/ai-organiser.git
   cd ai-organiser
   npm install
   ```
2. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com).
3. Copy `.env.example` to `.env.local` and add your key.
   The `.env.example` file lists the three settings: `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`.
4. Run `npm run dev` and open http://localhost:3000.

## Decisions I made and why

- **Next.js with TypeScript and Tailwind CSS:** I had used this stack before at the FNB App of the Year Hackathon, so I could build quickly. One project holds both the interface and the server route, which keeps the API key on the server and out of the browser.
- **Google Gemini (Flash-Lite):** it has a free tier and supports structured JSON output. I ask the model to return JSON in a fixed schema, which makes the results far more reliable than parsing free text.
- **"Never guess" rules, plus a code check:** the prompt tells the AI to use null when an owner or date isn't in the notes. I don't rely on the prompt alone: the server also checks the AI's answer. If the AI names an owner who doesn't appear in the notes, the name is removed and the task is flagged. Badly formatted dates are rejected.
- **"Me" for personal tasks:** in my own voice notes I write "I need to…". These are clearly my tasks, so first-person tasks are assigned to "Me".
- **Browser local storage:** notes and tasks are saved in the browser, so the app needs no login or database. That suited a personal tool and the time available.
- **Fallback model:** the free tier is sometimes busy. If the main model is overloaded, the app tries a second model once, then shows a clear message.

## How I used AI to build it

I used Claude as a pair programmer to plan the project, explain Next.js 16 concepts, write code and debug errors. I tested every step myself, read the error messages and the official Next.js documentation, and kept a log of where the AI was wrong (see `AI_LOG.md`).

## One place the AI got it wrong

The AI-generated page code called `new Date()` to work out today's date. Next.js 16 blocked it with an error, because it pre-renders pages on the server, so "today" would have been frozen at build time and overdue tasks would have been wrong. The AI's code was written for older versions of Next.js. I read the official Next.js error documentation and changed the code to read the date only in the browser, using `useSyncExternalStore`. Other examples are in `AI_LOG.md`.

## Testing

I tested the app on the notes in the `samples` folder:

| Sample | What it tests | Result |
|---|---|---|
| Team meeting | Clear owners and dates | All 4 owners and dates extracted correctly |
| Voice note | Messy text, "ASAP", "someone", personal tasks | Personal tasks assigned to "Me"; unclear tasks flagged, not guessed |
| Overdue tasks | Past due dates | Shown as overdue, in red |
| Mixed English and isiZulu | South African multilingual notes | Understood the isiZulu correctly; the undecided task stayed unassigned |
| No tasks | Reflections with nothing to do | Summary only, 0 action items |

## What doesn't work yet

- **Group tasks:** "We all need to register" is marked Unassigned instead of being assigned to the whole group.
- **Ambiguous dates:** "next Friday" said on a Friday is converted to one date, but people can mean different things by it.
- **Data stays in one browser:** clearing browser data deletes everything, and tasks don't sync between devices.
- **Tasks can't be edited** after they are extracted.
- **The free AI tier is sometimes busy**, so occasionally you need to try again.

## What I would improve with more time

- Ask the user to confirm unclear owners and dates, and let them edit tasks
- Support group owners such as "Everyone"
- Add voice recording, so you can speak notes directly instead of pasting a transcript
- Add accounts and a database, so tasks sync across devices
- Add automated tests for the date and owner checks