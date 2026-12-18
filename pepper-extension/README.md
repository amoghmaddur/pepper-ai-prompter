# Pepper: the personal AI prompter

Version 0.7.0. An extension for Chrome, Brave and Edge (Manifest V3). It uses no API keys and has no server.

Pepper sits next to the chat box on AI sites. When you click Improve, it works out what you meant and rewrites your message so the AI understands it, then puts it back in the box. You still press send. It writes from what you want, never from who you are.

It also:
- fixes your writing on any page;
- explains text you select;
- keeps your files and details one click away;
- fills job applications without submitting them.

The repository's [README](../README.md) explains how Pepper was tested and what the tests can and can't show.

## Install

1. Get the folder that has `manifest.json` directly inside it: unzip `pepper-v0.7.0.zip`, or use this `pepper-extension` folder from the repository.
2. Open `chrome://extensions` (Brave: `brave://extensions`; Edge: `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose that folder.

If you see **"Manifest file is missing or unreadable"**, you picked the folder one level too high. Open it and choose the folder that contains `manifest.json`.

A short setup opens. Pepper unlocks when you finish it.

## Using it

**Improve, in the box.**
1. On ChatGPT, Claude, Gemini, Perplexity or Copilot, type a rough message.
2. Click **Improve** next to the box (or press Alt+Enter). Pepper rewrites it in place.
3. Click **Undo** to get your words back.

In a website's search box, Improve turns a rough search into a sharper one.

**The panel.**
1. Click the peppercorn or press **Alt+Shift+P**.
2. Type what you want and click **Improve my prompt**.
3. You see the prompt, one line on what Pepper understood, why it changed what it did, and anything it couldn't know. An assumption never goes into the prompt unless you click to add it.
4. Click **Insert** to put the prompt in the AI's box.

**Fix.** Select text on any page and click **Fix** on the pill. Spelling, spacing and capitals are fixed offline. Improve, Shorter, More formal and Similar ideas use the AI when one is on.

**Ask AI.** Select text and choose **Ask AI**. You get what the text is, the background to it, and questions worth asking next. Each question becomes a prompt for your AI.

**Pocket.** Your files, links, templates and details. Drag a file onto an upload field, **Attach** it, or **Insert** a template with your details filled in.

**Fill.** On an application form, **Fill** puts your details into the empty fields you can see. Pepper never submits, never overwrites what you typed, and never fills password, payment or ID fields.

## Which AI writes the rewrite

You choose in **Settings → AI**:

- **Automatic** (the default) uses Chrome's on-device AI when this computer has it, and nothing leaves your computer. Otherwise it uses a free AI service that needs no key (text.pollinations.ai). Before anything goes to that service, Pepper checks it: text that looks like a password, an API key, a private key, an ID number or a card number isn't sent, and file text never is.
- **Chrome's built-in AI only** never uses the free service.
- **None** means Pepper's own writer only. No AI, no network.

If an AI doesn't answer, Pepper writes the prompt itself and tells you. The AI never learns who you are from Pepper. If its rewrite claims something about you that you never typed, Pepper takes the claim out and shows it as an assumption.

## Learning

Learning is per AI site and stays off until you turn it on. With it on, Pepper saves each prompt you send there, up to 4,000 characters of the reply, and the stars you give it. **History → What Pepper learned** shows every number, with a Reset.

## Privacy, in short

Everything is stored in this browser. There is no Pepper server, account or analytics, and there are no API keys. Updating to 0.7 deletes any key an older version stored. File contents are kept in a database only Pepper's own pages can open. See `PRIVACY.md` (also `privacy.html` in the extension).

## Honest limits

- **The free AI is a third-party service, and it can change or stop.** On 2026-12-17 it refused every keyless request. When it refuses, Pepper leaves it alone for ten minutes and writes the prompts itself.
- **The privacy check matches known patterns,** so a secret written in an unusual way can get through. Don't paste secrets into Pepper.
- **The made-up-claim check knows certain sentence shapes** ("I'm a…", "As a…, I…", "I have N years", "I live in…", "I study at…"). A claim phrased another way can get through. Read the prompt before you send it.
- **Site layouts change when AI sites redesign.** ChatGPT and Claude show bot checks to automated browsers, so they were tested on mock pages. Please check them in your own browser.
- **Microsoft Edge blocks all extensions on Copilot.** Copilot works in Chrome and Brave.
- **PDF text isn't read.** Word files are.
- **Text you type into Pepper's panel on a website can be seen by that site's own scripts,** like anything typed on the page.
