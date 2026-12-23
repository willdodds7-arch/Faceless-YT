# Host voice

The host's own voice belongs to a real person who agreed to its use on this channel only. The recording and anything made from it stay out of this repository. Set `HOST_VOICE_DIR` to a private folder holding `recording.wav` (10 to 25 clean seconds) and `recording.txt` (the exact words), install `pip install -e ".[voice]"`, and `produce` speaks in that voice with [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) (Apache 2.0) on the local machine. `source scripts/setup.sh` does the installing. It needs about 11 GB of memory, and around an hour for a ten minute episode. Never send the recording to an outside service, and delete it if its owner asks.

Without that folder, a stand-in voice is used for tests and previews.

## Stand-in voice

`host.wav` is a recording of speaker p326, an Australian English speaker, from the CSTR VCTK Corpus (University of Edinburgh, [CC BY 4.0](https://datashare.ed.ac.uk/handle/10283/3443)). This cleaned copy comes from [Kyutai's voice collection](https://huggingface.co/kyutai/tts-voices), where it is offered as a voice for Pocket TTS.

Pocket TTS (Kyutai, [CC BY 4.0](https://huggingface.co/kyutai/pocket-tts)) speaks the scripts in this voice. A video that uses the stand-in must credit both in its description and say that the voice is computer generated. Never use a recording of someone who has not agreed to it.
