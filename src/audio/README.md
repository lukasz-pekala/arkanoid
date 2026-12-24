# Santa cheer

`santa-cheer.mp3` is a short synthetic voice sample. It was generated locally with
Piper using the public-domain `en_US-john-medium` voice, then edited with FFmpeg:
the three syllables were shortened and given a gently rising pitch. The model and
Piper runtime are not distributed with the game.

Voice model card: https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/john/medium/MODEL_CARD

The build embeds the MP3 in the HTML so the game still works offline and on
static hosting. The sound is predecoded before the present-catching stage.

## Winter boss effects

OpenAI Sound generated the dart whistle (ice-cast.mp3), frost impact (ice-freeze.mp3) and defeat (ice-fall.mp3). The build embeds all three for offline play.
