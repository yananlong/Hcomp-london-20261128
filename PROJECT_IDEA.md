# Glance — Project Brief

We're building a hackathon prototype for the **H Company Agents hackathon** (theme: *how can AI agents improve the customer experience?*). It must be built on H Company's **Agents API**, which runs Holo computer-use agents that operate real websites in a cloud browser. Docs: [https://hub.hcompany.ai/llms.txt](https://hub.hcompany.ai/llms.txt)

## The idea

**Glance lets people who can't use their hands or voice express themselves on any website, using only their eyes.**

People with conditions like advanced MND/ALS often keep control of their eyes after losing their hands and speech. Typing with the eyes is extremely slow (roughly 5–10 words per minute), so writing anything (a complaint, a review, feedback to a company) is exhausting. And autocomplete can't guess *feelings*, which are personal and nuanced.

Instead of typing, the person **looks around a colour-coded Feeling Map** on screen:

- The horizontal axis is how pleasant or unpleasant they feel; the vertical axis is how much energy the feeling has (based on the circumplex model of emotion).
- As their gaze moves, the emotion word under their eyes is shown. Resting their gaze on it locks it in.
- They then make a few simple, large choices with their eyes: what the feeling is about (options drawn from what's on the page), how much they want to say, and the tone.
- Glance writes the text, shows it for review (and reads it aloud), and **a Holo agent types it into the real website and submits it**, but only after the person approves.

The Holo agent also handles the rest of the website for them: navigating, filling in known details (name, order number), and dismissing popups. Whenever it needs input from the person, it pauses and hands the decision to Glance's interface.

## Demo scenario

A fictional user, Sam, has MND. A parcel arrived late and damaged. Sam needs to file a complaint on a deliberately cluttered, hard-to-use retailer website with a free-text box ("Tell us what happened"). With Glance, Sam does it in a handful of glances instead of 10+ minutes of eye-typing. We'll build and host this mock website ourselves so the demo is predictable.

## Principles (these matter more than any technical choice)

1. **Never put words in the user's mouth.** The emotion word comes from a fixed, visible vocabulary. The word the user looks at is the word used, and the AI must not swap in a different or stronger one.
2. **Facts only come from the page or the user's choices.** The AI may shape the wording but must never invent details.
3. **The user stays in control.** Looking around never selects anything by accident. Nothing is sent without review and a deliberate confirmation. The agent proposes consequential actions (submit, pay, send) before doing them, and the user can stop it.
4. **The user can always follow what the agent is doing.** Show its progress clearly: a large, expressive cursor or narration in plain language.
5. **Built for imprecise eyes.** Webcam eye tracking is only accurate to a rough region, so targets must be large. The Feeling Map tolerates this, because neighbouring points are similar feelings. Always include a mouse fallback for development and the stage.

## Useful pieces

- **H Agents API custom tools:** the agent can call a tool we define (e.g. to ask the user for input, or to request approval before acting) and the session pauses until we return a result. This is the main way to keep the user in control.
- **WebGazer.js:** open-source webcam eye tracking that runs in the browser.
- **ElevenLabs:** text-to-speech for reading the review aloud (a sponsor).
- The H API key must stay on a server, never in browser code.

## Open questions (ask H engineers if unclear)

- Can we see the agent's cloud browser live (or get screenshots) to show what it's doing in our UI?
- How long can a session wait for a custom tool result before it times out?

## Your job

Read the H docs, propose an architecture and stack, then build a working end-to-end prototype of the demo scenario. Keep scope tight: one polished, reliable happy path beats many half-working features. Flag anything uncertain instead of guessing.