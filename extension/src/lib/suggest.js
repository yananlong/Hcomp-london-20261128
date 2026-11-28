// Suggests the 4 or 9 actions for the gaze grid. Holo looks at a screenshot plus a short text
// summary of the page and proposes multi-step tasks the agent can carry out there. The curated
// presets below are shown to the model as ideas, and used as-is when there is no key or the call fails.
import { chat } from "./hcompany.js";
import { SCHEMA, buildSuggestPrompt, parseSuggestions } from "./suggestPrompt.js";
import { shrink } from "./cdp.js";
import { toPage, withOverlayHidden } from "./page.js";

// Every tile gets a short emoji cluster: its own emoji plus two companions.
const MORE = { "🏨": "🛏️🌙", "✈️": "🧳🌍", "🚗": "🛣️🔑", "⭐": "🏆👍", "💷": "💰📉", "🚕": "🛬📍", "🎡": "🎟️😄", "🍳": "☕🥐", "🧳": "🗂️✅", "♟️": "🤖👑", "🚀": "♞🎯", "🧩": "💡🧠", "🤖": "♟️✨", "⚡": "⏱️🔥", "📚": "🎓📖", "🔍": "📊🧐", "🏳️": "🤝😌", "📺": "👀🏁", "💬": "😊🚶", "👍": "😄🙌", "📨": "📬✍️", "🔎": "👀📄", "🗓️": "⏰🙏", "✅": "📖👌", "➕": "👤💬", "📌": "⭐📍", "🔕": "🌙😴", "📝": "✍️📋", "🏆": "🚀💻", "🇬🇧": "🎉🏙️", "🎓": "💻🙌", "🤝": "✉️🌟", "📰": "🗞️🔔", "💼": "🧑‍💼📈", "📅": "⏳🔔", "✉️": "📬💌", "🗺️": "🧭🚶", "☀️": "🌤️🌡️", "🍕": "😋📍", "🎬": "🍿🎟️", "💱": "💶🔄", "🕐": "🗼🌏", "🖼️": "🐶📷", "🧭": "👀💡", "⬇️": "📜👀", "▶️": "👆✨", "🔐": "🔑🙂", "📞": "🆘💁", "⬅️": "↩️🙂", "🏠": "🔄✨", "🛒": "🧺✨", "🛍️": "🏷️✨", "💳": "🧾🔒", "🏷️": "💸🔥", "⭐️": "👍🏆" };
const withMore = (e) => (MORE[e] ? `${e}${MORE[e]}` : e);
const A = (emoji, title, detail, task, steps, questions = [], flow) => ({ emoji: withMore(emoji), title, detail, task, steps, questions, flow });

// Games: each tile presses keys straight into the page (no agent, no waiting). `keys` is a list of key
// combos; `hold` is how long to hold them in ms. Keys follow the usual browser versions of each game.
const G = (emoji, title, detail, keys, hold = 90) => ({ ...A(emoji, title, detail, `Press ${keys.join(" then ")}`, []), keys, hold, game: true });
const TETRIS = {
  4: [G("⬅️", "Left", "Move piece", ["ArrowLeft"]), G("➡️", "Right", "Move piece", ["ArrowRight"]), G("🔄", "Rotate", "Turn piece", ["ArrowUp"]), G("⏬", "Drop", "Hard drop", ["Space"])],
  9: [G("⬅️", "Left", "Move piece", ["ArrowLeft"]), G("🔄", "Rotate", "Turn piece", ["ArrowUp"]), G("➡️", "Right", "Move piece", ["ArrowRight"]),
      G("↩️", "Rotate back", "Counter-clockwise", ["z"]), G("⏬", "Hard drop", "Land now", ["Space"]), G("🔁", "Hold", "Swap piece", ["c"]),
      G("⬇️", "Soft drop", "Faster", ["ArrowDown"], 400), G("⏸️", "Pause", "Stop the game", ["p"]), G("▶️", "Start", "Begin / retry", ["Enter"])],
};
const RUNNER = (jump, slide, extra) => ({
  4: [G("⬅️", "Left", "Move / turn", ["ArrowLeft"]), G("➡️", "Right", "Move / turn", ["ArrowRight"]), G("🦘", jump, "Over obstacles", ["ArrowUp"]), G("🛹", slide, "Under obstacles", ["ArrowDown"])],
  9: [G("↖️", "Tilt left", "Lean to the left", ["ArrowLeft"], 350), G("🦘", jump, "Over obstacles", ["ArrowUp"]), G("↗️", "Tilt right", "Lean to the right", ["ArrowRight"], 350),
      G("⬅️", "Left", "Move / turn", ["ArrowLeft"]), G("🛹", slide, "Under obstacles", ["ArrowDown"]), G("➡️", "Right", "Move / turn", ["ArrowRight"]),
      ...extra, G("▶️", "Start", "Play / retry", ["Enter"])],
});
const SUBWAY = RUNNER("Jump", "Roll", [G("🛼", "Hoverboard", "Double tap", ["Space"]), G("⏸️", "Pause", "Stop", ["Escape"])]);
const TEMPLE = RUNNER("Jump", "Slide", [G("⚡", "Power-up", "Use boost", ["Space"]), G("⏸️", "Pause", "Stop", ["Escape"])]);
const GAMES = [
  { url: /tetris/i, kind: "Tetris", set: TETRIS },
  { url: /subway[-_ ]?surf/i, kind: "Subway Surfers", set: SUBWAY },
  { url: /temple[-_ ]?run/i, kind: "Temple Run", set: TEMPLE },
];

const SHOP = [
  A("🔎", "Find a product", "Search the shop", "Search this shop for the product I ask about, open the best match and tell me its price and rating.", ["Click the search box", "Type the product", "Open the best result"], ["What are you looking for?", "What is your budget?", "Any brand or size?"], "shop"),
  A("🛒", "Add to basket", "This item", "On this product page, choose any needed size or colour (ask me which), then press Add to basket / Add to cart.", ["Pick options", "Press Add to basket"], ["Which size or colour?", "How many?"]),
  A("🧺", "Open my basket", "Review items", "Open the shopping basket / cart and tell me what is in it and the total.", ["Open the basket", "Read the items"]),
  A("💳", "Go to checkout", "Stop before paying", "Open the basket and press Checkout / Proceed to checkout, continuing until the page asks for payment details or a final Place order button. Do not enter card details and do not press the final pay / place order button. Tell me what is on the checkout page.", ["Open the basket", "Press Checkout", "Continue through the steps", "Stop at payment"]),
  A("📦", "Delivery options", "Fastest vs cheapest", "On the checkout or product page, read the delivery options and prices and tell me the fastest and the cheapest.", ["Find delivery options", "Read them out"]),
  A("🏷️", "Best deals", "Today", "Open today's deals or offers and tell me the three best ones.", ["Open Deals", "Read the top three"]),
  A("💷", "Cheapest first", "Sort by price", "Sort the current results by price, lowest first.", ["Open sort menu", "Choose lowest price"]),
  A("⭐", "Top rated", "4 stars and up", "Filter the current results to 4 stars and up and tell me the top three.", ["Find the rating filter", "Tick 4 stars & up"]),
  A("🧾", "Order history", "My orders", "Open my orders / order history page.", ["Open the account menu", "Choose Orders"]),
];

export const GAME_KINDS = () => GAMES.map((g) => g.kind);
export const PRESETS = [
  { match: /(^|\.)(amazon\.[a-z.]+|ebay\.[a-z.]+|argos\.co\.uk|johnlewis\.com|etsy\.com|asos\.com|zalando\.[a-z.]+|walmart\.com|target\.com|bestbuy\.com|currys\.co\.uk|tesco\.com|ikea\.com|shopify\.com|aliexpress\.com|temu\.com)$/, actions: SHOP },
  {
    match: /(^|\.)booking\.com$/,
    actions: [
      A("🏨", "Find a hotel", "London, this weekend", "Search for a hotel in London for this coming Friday to Sunday for 2 adults, then show the results sorted by review score. Stop before booking.", ["Type London in the destination box", "Pick Friday to Sunday", "Set 2 adults", "Search", "Sort by review score"], ["Which city or area?", "Which dates?", "How many guests and rooms?", "What budget per night?", "Any must-haves (breakfast, free cancellation, pool)?"], "hotel"),
      A("✈️", "Book a flight", "London → Paris", "Open Flights and search one-way economy flights from London to Paris next Friday for 1 adult. Show the cheapest results. Stop before any payment.", ["Open the Flights tab", "Set London → Paris", "Pick next Friday", "Search", "Sort by cheapest"], ["Where from and to?", "Which dates, one-way or return?", "How many passengers?", "Which cabin class?", "Direct only, or cheapest?"], "flight"),
      A("🚗", "Rent a car", "Heathrow, 3 days", "Open Car rentals and search for a car picked up at London Heathrow next Monday for 3 days.", ["Open Car rentals", "Pick-up: Heathrow", "Choose dates", "Search"], ["Where to pick up?", "Which dates and times?", "Which size of car?", "Driver age?"], "car"),
      A("⭐", "Top rated stays", "Score 9+", "On the current search results, filter to properties with a review score of 9 or more.", ["Find the review score filter", "Tick 9+", "Wait for results"]),
      A("💷", "Cheapest first", "Sort by price", "Sort the current results by price, lowest first.", ["Open sort menu", "Choose lowest price"]),
      A("🚕", "Airport taxi", "Heathrow → centre", "Open Airport taxis and search for a taxi from London Heathrow to central London tomorrow at 10:00.", ["Open Airport taxis", "Set pick-up and drop-off", "Choose time", "Search"], ["Which airport and where to?", "What date and time?", "How many passengers and bags?"]),
      A("🎡", "Attractions", "Things to do", "Open Attractions and search for things to do in London.", ["Open Attractions", "Search London"]),
      A("🍳", "Breakfast included", "Filter", "On the current results, filter to stays with breakfast included.", ["Find meal filters", "Tick Breakfast included"]),
      A("🧳", "My bookings", "Trips", "Open my bookings / trips page.", ["Open the account menu", "Choose Bookings & Trips"]),
    ],
  },
  {
    match: /(^|\.)chess\.com$/,
    actions: [
      A("♟️", "Play the computer", "Beginner bot", "Start a new game against a beginner computer bot as white.", ["Open Play → Computer", "Choose a beginner bot", "Pick white", "Start"]),
      A("🚀", "Open with e4", "King's pawn", "In the current game, move the white pawn from e2 to e4 by dragging it.", ["Find the e2 pawn", "Drag it to e4"]),
      A("🧩", "Daily puzzle", "Today", "Open today's daily puzzle and try to solve it.", ["Open Puzzles", "Open the daily puzzle", "Make the best move"]),
      A("🤖", "Make a good move", "Your turn", "Look at the current board and play one sensible move for my side.", ["Read the board", "Choose a safe developing move", "Drag the piece"]),
      A("⚡", "10-minute game", "Online", "Start a 10 minute online game.", ["Open Play", "Choose 10 min", "Press Play"]),
      A("📚", "Learn an opening", "Lessons", "Open the lessons section and pick a beginner openings lesson.", ["Open Learn", "Lessons", "Beginner openings"]),
      A("🔍", "Analyse game", "Last game", "Open the analysis of my most recent game.", ["Open my games", "Pick the latest", "Analyse"]),
      A("🏳️", "Offer a draw", "Current game", "Offer a draw in the current game.", ["Find the draw button", "Confirm"]),
      A("📺", "Watch top games", "Live", "Open the Watch section and show a live top-rated game.", ["Open Watch", "Pick a top game"]),
    ],
  },
  {
    match: /(^|\.)web\.whatsapp\.com$/,
    actions: [
      A("💬", "Reply \"On my way\"", "Latest chat", "Open the most recent chat and send the message: On my way! 🚶", ["Open the top chat", "Click the message box", "Type the message", "Press Enter"]),
      A("👍", "Send a thumbs up", "Latest chat", "Open the most recent chat and send a 👍.", ["Open the top chat", "Type 👍", "Press Enter"]),
      A("📨", "Answer unread", "Unread chats", "Open the first chat with unread messages and reply: Thanks, I'll get back to you soon.", ["Filter Unread", "Open the first one", "Type the reply", "Press Enter"]),
      A("🔎", "Find a chat", "Search", "Search chats for the name in my profile notes (or 'Mum' if none) and open it.", ["Click search", "Type the name", "Open the chat"]),
      A("🗓️", "Running late", "Latest chat", "Open the most recent chat and send: Running 10 minutes late, sorry!", ["Open the top chat", "Type the message", "Press Enter"]),
      A("✅", "Mark all read", "Chats", "Mark the first three unread chats as read.", ["Right-click each unread chat", "Mark as read"]),
      A("➕", "New chat", "Start one", "Start a new chat with the name in my profile notes.", ["Click New chat", "Search the name", "Open it"]),
      A("📌", "Pin latest chat", "Top chat", "Pin the most recent chat.", ["Right-click the top chat", "Pin chat"]),
      A("🔕", "Mute a chat", "8 hours", "Mute the most recent chat for 8 hours.", ["Open chat menu", "Mute notifications", "8 hours"]),
    ],
  },
  {
    match: /(^|\.)(encodeclub\.com|encode\.club)$/,
    actions: [
      A("📝", "Fill in the form", "With my profile", "Find the application or registration form on this page and fill in every field using my profile. Do not press the final submit button; ask me first.", ["Find the form", "Fill name and email", "Fill the rest from my profile", "Ask before submitting"], ["Which details should I leave blank?", "Any message or notes to add?"]),
      A("🏆", "Find hackathons", "Upcoming", "Open the list of upcoming hackathons and programmes.", ["Open Programmes / Hackathons", "Show upcoming"]),
      A("🇬🇧", "London events", "In person", "Find upcoming Encode events in London.", ["Open Events", "Filter London"]),
      A("🎓", "Join a bootcamp", "Apply", "Open the bootcamps page and start the application for the next bootcamp. Ask before submitting.", ["Open Bootcamps", "Pick the next one", "Apply", "Fill from profile"]),
      A("🤝", "Become a partner", "Contact", "Open the partner / contact form and fill it in from my profile. Ask before submitting.", ["Open Partners", "Fill the form"]),
      A("📰", "Latest news", "Blog", "Open the latest blog post or news item.", ["Open Blog", "Open the newest post"]),
      A("💼", "See jobs", "Careers", "Open the jobs / careers page.", ["Find Careers", "Open it"]),
      A("📅", "Next deadline", "Applications", "Find the next application deadline and tell me what it is.", ["Scan programmes", "Read the deadline"]),
      A("✉️", "Newsletter", "Subscribe", "Subscribe to the newsletter with my email from my profile.", ["Find newsletter box", "Type email", "Subscribe"]),
    ],
  },
  {
    match: /(^|\.)google\.[a-z.]+$/,
    actions: [
      A("🔎", "Search hotels", "London", "Search Google for: best hotels in London.", ["Click the search box", "Type the query", "Press Enter"]),
      A("🗺️", "Directions", "To King's Cross", "Search Google Maps directions to King's Cross station.", ["Search the query", "Open Maps"]),
      A("☀️", "Weather", "London today", "Search for the weather in London today and tell me the forecast.", ["Search weather", "Read the result"]),
      A("📰", "News", "Top stories", "Open Google News top stories.", ["Search news", "Open News tab"]),
      A("🍕", "Food nearby", "Pizza", "Search for pizza near me.", ["Search", "Open results"]),
      A("🎬", "Cinema times", "Tonight", "Search for cinema showtimes near me tonight.", ["Search", "Read times"]),
      A("💱", "Convert currency", "100 GBP → EUR", "Search: 100 GBP to EUR and tell me the answer.", ["Search", "Read the answer"]),
      A("🕐", "Time in Tokyo", "Now", "Search for the current time in Tokyo and tell me.", ["Search", "Read the answer"]),
      A("🖼️", "Images", "Golden retrievers", "Search Google Images for golden retriever puppies.", ["Search", "Open Images"]),
    ],
  },
];

const GENERIC = [
  A("🧭", "What can I do?", "Explain page", "Look at this page and tell me in two short sentences what it is and the most useful thing I can do here.", ["Read the page", "Answer"]),
  A("🔎", "Search the site", "Find something", "Find this site's search box and search for its most relevant topic.", ["Find the search box", "Type a query", "Press Enter"]),
  A("⬇️", "Scroll down", "See more", "Scroll down one screen and tell me what new content appeared.", ["Scroll", "Describe"]),
  A("▶️", "Main button", "Primary action", "Click the page's main call-to-action button.", ["Find the primary button", "Click it"]),
  A("📝", "Fill the form", "From my profile", "Fill in the visible form using my profile. Ask before submitting.", ["Find the form", "Fill each field", "Ask before submitting"]),
  A("🔐", "Sign in", "Account", "Open the sign-in page. Do not type any password.", ["Find Sign in", "Click it"]),
  A("📞", "Contact", "Get help", "Find the contact or help page and open it.", ["Find Contact / Help", "Open it"]),
  A("⬅️", "Go back", "Previous page", "Go back to the previous page.", ["Go back"]),
  A("🏠", "Home page", "Start over", "Go to this site's home page.", ["Click the logo or Home"]),
];

const gameOf = (url) => GAMES.find((g) => g.url.test(url || ""));
const siteOf = (url) => { let host = ""; try { host = new URL(url).hostname; } catch { /* not a URL */ } return PRESETS.find((x) => x.match.test(host)); };

export function presetsFor(url, n) {
  const g = gameOf(url);
  if (g) return g.set[n === 9 ? 9 : 4];
  const p = siteOf(url);
  return (p ? [...p.actions, ...GENERIC] : GENERIC).slice(0, n);
}

/** Wait until the tab has finished loading, then a little longer for late content (SPAs, lazy images). */
async function settled(tabId, signal, maxMs = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
    const t = await chrome.tabs.get(tabId).catch(() => null);
    if (!t || t.status === "complete") break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await new Promise((r) => setTimeout(r, 700));
  return chrome.tabs.get(tabId).catch(() => null);
}

/**
 * Returns { actions, source: "holo" | "presets", error? }.
 * `tab` is a chrome.tabs.Tab; `n` is 4 or 9.
 */
export async function suggestActions({ tab, n, settings, signal }) {
  const presets = presetsFor(tab.url, n);
  if (gameOf(tab.url)) return { actions: presets, source: "presets" }; // games: fixed controls, no Holo
  if (!settings.hKey) return { actions: presets, source: "presets" };
  try {
    const live = (await settled(tab.id, signal)) || tab;
    const info = (await toPage("describe", {}, tab.id)) || { title: live.title, url: live.url };
    const raw = await withOverlayHidden(tab.id, () => chrome.tabs.captureVisibleTab(live.windowId, { format: "jpeg", quality: 75 }));
    const shot = await shrink(raw, 1280);
    const site = siteOf(live.url);
    const prompt = buildSuggestPrompt({ info, n, ideas: site ? site.actions : [], profile: settings.profile });
    const choice = await chat(settings.hKey, {
      model: settings.suggestModel,
      max_tokens: 3000,
      temperature: 0.2,
      chat_template_kwargs: { enable_thinking: false },
      structured_outputs: { json: SCHEMA(n) },
      messages: [{ role: "user", content: [{ type: "image_url", image_url: { url: shot.url } }, { type: "text", text: prompt }] }],
    }, { signal });
    const { actions: list, page } = parseSuggestions(choice.message?.content, n, info);
    if (!list.length) throw new Error("Holo returned no usable actions");
    // Pad with page-agnostic actions only: a site preset may not fit the page Holo just looked at.
    for (const g of GENERIC) { if (list.length >= n) break; if (!list.some((a) => a.title === g.title)) list.push(g); }
    return { actions: list, source: "holo", page };
  } catch (e) {
    if (e.name === "AbortError") throw e;
    return { actions: presets, source: "presets", error: e.message };
  }
}
