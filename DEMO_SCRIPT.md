# Glance demo script (draft 3)

Matches `Glance-demo-deck.pptx` slide for slide; the same text is in the deck's speaker notes. Based on the Ask / Tell build on `glance/ask-tell` and GazeShop on `main`.

About 3 minutes at a normal pace. Say it in your own words. Lines in brackets are for the presenter.

---

**1. Title**

Hi, we're the Glance team.

Glance lets someone use a website with only their eyes, on an ordinary laptop with its built-in webcam. We'll explain who it's for, then show it.

**2. Who it's for**

We built this for a man with locked-in syndrome.

It usually comes from a stroke in the brainstem. He's completely awake. He hears and understands everything. But he can't speak and he can't move. What he's got left is his eyes and his eyelids.

Think about what that does to something as small as returning a broken lamp. He can't use a mouse or a keyboard. He can't dictate. He can't ring the helpline. So someone else does it, every time, and they do it their way, in their words.

**3. Why eye tracking alone doesn't fix it**

You might think: just track his eyes and move the cursor.

We tried. A laptop webcam knows where you're looking to within about 100 to 200 pixels. That's the circle. The black bar is a normal Buy button, at the same scale. You can't hit it.

Proper eye trackers are better, but they're expensive, and you end up spelling things out a letter at a time.

So we went the other way. Glance never asks him to hit the site's own buttons. It reads the page and gives him a few very big ones.

**4. It starts with two choices**

This is the first screen. Two blocks.

Ask is for getting something done on the page he's on. Tell is for saying something to the company.

To choose, he looks at a block and holds for about a second. Or he closes his eyes a little longer than a normal blink, which matters because blinking is one of the few things he can do reliably.

**5. Ask** [demo]

He's on his order page. The lamp turned up broken.

He looks at Ask. The agent has read the page and lists what can be done here: track it, return it, report the damage, ask for a refund.

He picks one. It shows him what it's about to do, and nothing happens until he chooses Do it. Then he watches each step, and there's always a way to stop it.

[If showing GazeShop: this is the same idea on a live shop page. Holo3 and a vision model find the controls, and the browser gets an actual mouse click. Choose size, UK 9, Buy it now, Place your order.]

**6. Tell** [demo]

Now he wants to tell them about it.

The agent suggests what he might want to say, using only what's on the page: the order number, the dates, the item.

He can add how he feels. He picks the colour, then the exact word. Here it's "frustrated".

That word goes into the message exactly as he chose it. We were strict about this. The agent can't swap it for something politer, and it can't add opinions he didn't pick. People in his position get spoken for all day. We didn't want to build another thing that does it.

He reads it, it's read aloud, and he sends it.

**7. Where we've got to**

To be straight about where this is.

Working: the eye tracking runs in the browser off a normal webcam, and the video never leaves the laptop. Selecting by gaze or long blink works. And in GazeShop the whole loop works on a real page, with real clicks.

Not yet: the Ask and Tell screens you just saw are running on a scripted agent, and wiring them to H Agents is the next job. Nobody with locked-in syndrome has used it yet, only us. And a lot of people with the condition can only move their eyes up and down, so the grid needs a version built for that.

**8. What we'd do next**

Connect the real agent. Build the up-and-down layout. Then put it in front of someone who actually has locked-in syndrome and find out where it breaks, because it will.

If it works for him, it should work for a lot of other people who can't use their hands or voice.

Thanks. Happy to take questions.

---

## Check before presenting

- **"Nobody with locked-in syndrome has used it."** I assumed this. If he has tried it, change slide 7 and say so: it's the strongest thing you could tell the room.
- **"Many people with locked-in syndrome can only move their eyes up and down."** From my memory of the classic form of the condition. Confirm it.
- **100 to 200 pixels** is the team's own figure, from the GazeShop README.
- **"Dedicated eye trackers cost a lot"** is deliberately vague. Add a price only if you look one up.
- The repo's README and plan say MND. The deck says locked-in syndrome. Make sure the team says the same thing on stage.
- The Ask and Tell demo runs on the mock agent. Don't describe it as live.
