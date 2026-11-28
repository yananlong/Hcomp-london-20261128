# Glance demo script (draft 4)

Five slides, and most of the time goes on the live demo. Matches `Glance-demo-deck.pptx`; the same text is in the deck's speaker notes. Based on the Ask / Tell build on `glance/ask-tell` and GazeShop on `main`.

About 3 minutes: roughly 45 seconds of slides, 1 minute 45 of demo, 30 seconds to close. Say it in your own words. Lines in brackets are for the presenter.

---

**1. Title**

Hi, we're the Glance team.

Glance lets someone use a website with only their eyes, on an ordinary laptop with its built-in webcam. Most of our time is the demo, so two quick slides first.

**2. Who it's for**

We built this for a man with locked-in syndrome.

It usually comes from a stroke in the brainstem. He's completely awake. He hears and understands everything. But he can't speak and he can't move. What he's got left is his eyes and his eyelids.

Think about something as small as returning a broken lamp. He can't use a mouse or a keyboard. He can't dictate. He can't ring the helpline. So someone else does it, every time, in their words.

**3. Why eye tracking alone doesn't fix it**

You might think: just track his eyes and move the cursor.

We tried. A laptop webcam knows where you're looking to within about 100 to 200 pixels. That's the circle. The black bar is a normal Buy button, at the same scale. You can't hit it.

So we went the other way. Glance never asks him to hit the site's own buttons. It reads the page and gives him a few very big ones.

Let's show you.

**4. Demo** [switch to the live app; the slide is only a fallback]

*Home.* Two blocks. Ask is for getting something done on the page he's on. Tell is for saying something to the company. He chooses by holding his gaze for about a second, or by closing his eyes a little longer than a blink.

*Ask.* He's on his order page. The lamp turned up broken. The agent has read the page and lists what can be done: track it, return it, report the damage, ask for a refund. He picks one. Nothing happens until he chooses Do it. Then he watches each step, and he can stop it.

[If showing GazeShop: same idea on a live shop page. Holo3 and a vision model find the controls, and the browser gets a real mouse click. Choose size, UK 9, Buy it now, Place your order.]

*Tell.* Now he wants to tell them about it. The agent suggests what to say using only what's on the page. He can add how he feels: he picks the colour, then the exact word. Here it's "frustrated". That word goes in exactly as he chose it. The agent can't make it politer, and it can't add opinions he didn't pick. People in his position get spoken for all day. We didn't want to build another thing that does it.

**5. Where we've got to**

To be straight about where this is.

Working: the eye tracking runs off a normal webcam and the video never leaves the laptop. In GazeShop the whole loop works on a real page, with real clicks.

Not yet: the Ask and Tell screens run on a scripted agent, and wiring them to H Agents is the next job. And nobody with locked-in syndrome has used it yet, only us.

So next is putting it in front of someone who has, and finding out where it breaks. A lot of people with the condition can only move their eyes up and down, so we expect to need a layout for that.

Thanks. Happy to take questions.

---

## Check before presenting

- **"Nobody with locked-in syndrome has used it."** I assumed this. If he has tried it, change slide 5 and say so: it's the strongest thing you could tell the room.
- **"Many people with locked-in syndrome can only move their eyes up and down."** From my memory of the classic form of the condition. Confirm it.
- **100 to 200 pixels** is the team's own figure, from the GazeShop README.
- The repo's README and plan say MND. The deck says locked-in syndrome. Make sure the team says the same thing on stage.
- The Ask and Tell demo runs on the mock agent. Don't describe it as live.
- Calibrate the eye tracker before going on, in the seat and light you'll present in. Mouse fallback is the `M` key.
