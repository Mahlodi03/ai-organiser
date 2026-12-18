# AI log

A running record of how I used AI tools while building this project, and where they got things wrong.

| Date | What I asked the AI | What went wrong | How I fixed it |
|---|---|---|---|
| 18 Dec 2026 | Set up the project | The project uses Next.js 16, which is newer than what many AI tools know, so their code suggestions may be outdated | Checked the Next.js 16 docs included in the project before using AI-generated code |
| 18 Dec 2026 | Called Gemini to extract action items | The first model took 3.3 minutes because the library silently retried when the free tier was busy | Switched to gemini-3.5-flash-lite and added a 30-second timeout |
| 18 Dec 2026 | Tested "by next Friday" on a Friday | The AI chose 25 December (Christmas), a debatable reading of an ambiguous date | Noted as a case to flag for the user to confirm |
| 18 Dec 2026 | AI-generated page code used new Date() during render | Next.js 16 Cache Components blocked it, because the page is pre-rendered on the server | Read the official Next.js error docs and moved the date read into useSyncExternalStore so it only runs in the browser |
| 18 Dec 2026 | Tested a personal voice note | Tasks like "I need to call the landlord" were marked Unassigned, because the prompt only allowed names written in the notes | Updated the prompt to use "Me" for first-person tasks and allowed "Me" in the owner check |
| 18 Dec 2026 | Extracting the team meeting notes | Gemini returned 503 "high demand", so the request failed even though my code was correct | Added a fallback model and turned off the library's slow hidden retries so the app fails fast and switches models |