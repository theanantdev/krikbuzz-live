# Krikbuzz API

Base local URL: http://localhost:8080/api.
Protected routes take `Authorization: Bearer <token>`.
JSON errors: `{"success":false,"code":"...","message":"..."}`.
422 invalid input/moderated chat; 429 rate limit; 401 invalid token; 403 role;
409 prediction lock/duplicate or conflicting match transition; 503 when chat
moderation is unavailable.

| Method | Endpoint                    | Access    | Body / response                                     |
| ------ | --------------------------- | --------- | --------------------------------------------------- |
| GET    | /health                     | Public    | {"status":"ok"}                                     |
| POST   | /auth/signup                | Public    | {email,password,name} → {token,user}, 201           |
| POST   | /auth/login                 | Public    | {email,password} → {token,user}                     |
| GET    | /auth/me                    | Fan/admin | {user}                                              |
| GET    | /teams                      | Public    | {teams}                                             |
| GET    | /matches                    | Public    | {matches}                                           |
| GET    | /matches/:id                | Public    | {match} with current-cycle innings                  |
| GET    | /matches/:id/balls?since=0  | Public    | {balls} after seq, ascending                        |
| POST   | /matches                    | Admin     | {homeTeamId,awayTeamId,scheduledAt,ballDurationMs}  |
| POST   | /matches/:id/simulate       | Admin     | {} or {outcome}                                     |
| POST   | /matches/:id/control        | Admin     | see below                                           |
| POST   | /matches/:id/predictions    | Fan/admin | {innings:1,over:1,bucket:"0-5"} → {prediction}, 201 |
| GET    | /matches/:id/predictions/me | Fan/admin | {predictions}                                       |
| GET    | /matches/:id/leaderboard    | Public    | {leaderboard:[{userId,name,points,predictions}]}    |
| GET    | /matches/:id/chat           | Public    | {messages}                                          |
| POST   | /matches/:id/chat           | Fan/admin | {text} → {message}, 201                             |
| POST   | /matches/:id/ask            | Public    | {question} → {answer}                               |
| GET    | /matches/:id/summaries      | Public    | {summaries}; optional cycle=N or cycle=current      |

The balls endpoint accepts optional `cycle=<number>` or `cycle=current` to
limit results to one cycle.
The summaries endpoint accepts the same cycle filter. Configure `LLM_API_KEY`
and `LLM_BASE_URL` to enable model-based Q&A intent classification, chat
moderation, commentary selection, and innings-highlight selection. If
moderation cannot run, chat messages are not accepted. Ask-the-match answers
use stored match statistics and refuse unsupported questions.

Signup password length 15–128, normalized email, name 2–100. Login accepts
passwords up to 128 characters so existing accounts remain usable.
Signup always creates a fan. Promote a trusted account to admin through an
operator-controlled database migration/update; there is no public role upgrade.
Prediction over one-based, innings 1 or 2, buckets 0-5 / 6-10 / 11+.
Chat text 1–280 characters. Ask question 2–300.
Admin schedule duration 100–60000ms; demo maximum 2500ms.
Control:

```json
{ "action": "next-ball", "outcome": "wicket" }
```

Other actions: start, pause, resume, set-duration with ballDurationMs,
end or abandon with required message. Demo cannot pause and rotates after end.
Outcomes: dot, 1, 2, 3, 4, 6, wicket, wide, no_ball (strings).

WebSocket: `ws://localhost:8080/ws?matchId=demo&since=42`.
Browser deployments can set `NEXT_PUBLIC_API_BASE_URL` to the browser-reachable
API origin; local development defaults to `http://localhost:8080`.
Each ball JSON includes type "ball", seq, matchId, cycle, innings, over,
ball, outcome, legal, wicket, runs, runsOffBat, extras, startsOver, endsOver,
batter/bowler identifiers and names, scoreboard, commentary and createdAt. Ball
events also include the home/away team identifiers and names for cycle recovery.
No token is needed for public scores. For browser auxiliary events append
events=1. Reconnect from the last applied seq, not the last seen seq before
processing. With events=1 the hub additionally sends chat, commentary,
leaderboard, match-status and summary event types. Chat history is available
from `GET /matches/:id/chat`; the socket also sends the latest 50 stored chat
messages on connect before live chat updates. Commentary and innings summaries
are generated asynchronously after a ball is stored and do not delay delivery.
