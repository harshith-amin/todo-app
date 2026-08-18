# Tasks

Just a simple todo app I built with Vite + Tailwind v4 + plain JavaScript. No React, no backend — everything lives in `localStorage` in your browser.

## What it does

- Add, edit, delete and check off tasks
- Three categories — Work, Personal, Urgent — each with their own color
- Set a due date and time, and the task shows a live countdown (`HH:MM:SS`) that flips to **OVERDUE** once it's past
- Filter by All / Active / Completed
- Search tasks by title as you type
- Custom date input (`dd/mm/yyyy`) — type it directly or click the calendar icon for the native date picker
- Custom time input (`HH:MM`) — same deal, type it or use the clock icon for the 12-hour dropdown picker
- Everything saves automatically to `localStorage`, so refreshing the page won't lose your tasks

## Getting started

```bash
npm install
npm run dev
```

Then open whatever URL Vite prints (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## Project structure

```
index.html        the entry HTML file
src/main.js        all the app logic — state, rendering, event handling, the works
src/style.css       tailwind import + a couple of custom bits (checkbox, scrollbar)
vite.config.js      vite config with the tailwind plugin wired in
```

## A few things worth knowing

- Tasks are saved under the `deck.tasks.v1` key in localStorage. If you ever want to reset everything, just clear that key (or wipe site data).
- First time you run it, you'll see 4 sample tasks so the UI isn't empty. Delete them, they're just there for a quick look at what the app looks like with data.
- It's client-only — one browser, one device. If you clear your browser data, the tasks are gone.
- The date and time inputs are custom-built (not the native browser ones) to keep the dark theme consistent, but they still store real dates under the hood so the countdown logic works properly.

That's pretty much it. It's a small project, kept intentionally simple.