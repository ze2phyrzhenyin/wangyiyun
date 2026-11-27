# Frontend Agent Rules

## Product Positioning

This app is not an admin dashboard. It is a music-comment reading tool for users who are listening to songs elsewhere and want to quickly read public NetEase Cloud Music comments.

The intended feeling is "Late Night Cloud Village": quiet, emotional, readable, music-focused, and polished. Avoid generic SaaS dashboard aesthetics.

## UI Principles

1. Search first, comments second, tools third.
2. Do not show advanced filters before the user chooses a song.
3. Do not expose backend concepts such as raw logs, fetch task names, or cache internals in the main UI.
4. Comments should feel like readable notes, not table rows.
5. Use dark mode as the primary visual experience.
6. Do not copy NetEase Cloud Music official UI, logo, or trademark assets.
7. Use original visual metaphors: echo, vinyl, night, note cards, red heartbeat, soft glow.
8. Every UI state must have human-readable Chinese copy.

## Visual Rules

Use design tokens. Do not hardcode repeated colors.

Preferred style:

- dark background
- warm off-white text
- muted gray secondary text
- red accent
- glass-like cards
- soft borders
- large radius
- subtle shadows
- comfortable Chinese typography
- readable line height

Avoid:

- admin dashboard layout
- too many cards visible at launch
- all filters expanded by default
- generic blue SaaS look
- random gradients
- excessive icons
- raw technical labels

## Interaction Rules

The main flow is:

1. User enters a song name, artist, song ID, or song URL.
2. App identifies the input type.
3. Search returns candidate songs.
4. User manually selects a song.
5. App loads comments.
6. User reads, filters, sorts, or exports.

Never auto-select the first song result unless the user explicitly asks for auto mode.

## Component Rules

Prefer small components:

- AppShell
- HeroSearch
- SearchInput
- SongCandidateCard
- SongResults
- NowReadingCard
- CommentToolbar
- FilterDrawer
- ExportDialog
- CommentCard
- CommentList
- RecentSearches
- EmptyState
- LoadingState
- ErrorState
- ThemeToggle

Keep business logic in hooks or API modules, not inside large presentational components.

## Responsive Rules

Desktop:

- Hero can use two columns.
- Comments should be central.
- Secondary tools can be side panels or drawers.

Mobile:

- One column.
- Filters should use drawer or bottom sheet.
- Search box full width.
- Comment cards must remain readable.

## Required States

Implement and visually check:

- initial
- input recognition
- searching
- no search results
- search error
- candidates available
- song selected
- comments loading
- comments empty
- comments loaded
- filtered empty
- export success
- export error
- cache hit notice

## Verification

After frontend changes:

1. Run build.
2. Run lint if available.
3. Open the page in a browser.
4. Check desktop and mobile widths.
5. Compare against the product goal: "Can a user listening elsewhere type a song and naturally read comments?"
6. If the UI still looks like an admin dashboard, keep iterating before calling the task done.
