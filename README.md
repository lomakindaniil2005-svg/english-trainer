# English Trainer

Personal English vocabulary trainer for Telegram: daily learning goals, spaced repetition, pronunciation practice, lesson tests and leaderboards.

## Architecture
- Cloudflare Worker: Telegram webhook + JSON API
- Cloudflare D1: users, vocabulary, progress, lessons, tests and activity
- Telegram Mini App: lightweight web client
- Telegram Bot API: reminders, prompts and voice messages

## Current status
- D1 database `english-trainer` is provisioned.
- Initial Worker and Mini App implementation is being prepared.
- Vocabulary import and speech scoring require provider credentials and source materials.

## Development
Install Wrangler and deploy the Worker:

```bash
npm install
npx wrangler login
npx wrangler deploy
```

Set secrets with `wrangler secret put`:
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_WEBHOOK_SECRET`
- `AZURE_SPEECH_KEY` — Azure AI Speech resource key

Set Worker variables:
- `AZURE_SPEECH_REGION` — resource region, for example `westeurope`
- `AZURE_SPEECH_LOCALE` — defaults to `en-GB`
- `AZURE_SPEECH_VOICE` — defaults to `en-GB-SoniaNeural`

Telegram voice notes are synthesized as OGG/OPUS and sent with `sendVoice`. Incoming voice notes are assessed against the target word using Azure Speech Pronunciation Assessment; the app stores the score breakdown and word/phoneme feedback. No R2 bucket is required.

Set the D1 database ID in `wrangler.toml` before deployment.

## Product scope
1. Placement test and level assignment.
2. Daily vocabulary target adjustable in settings.
3. Review scheduling and lesson-end tests.
4. Telegram audio prompts and voice replies.
5. XP, streaks and leaderboards.
