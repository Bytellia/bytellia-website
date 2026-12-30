---
title: "TinyASR puts Urdu speech recognition in a 30.4 MiB download. Yesterday's licence change makes it shippable"
description: "Telegram's TinyASR ships 38 INT4 language packs of about 30-38 MiB covering 75 languages, runs offline in Rust and WebAssembly, and moved from GPL-3.0 to Apache 2.0 on 29 December 2026. Its own benchmarks put Urdu word error at 13.1% on FLEURS."
pubDate: 2026-12-30
author: "Abdul Rasheed Talal"
tags: ["speech-recognition", "tinyasr", "on-device-ai", "rust", "open-source"]
---

Speech recognition usually arrives as a service. You send audio somewhere, pay per minute, and accept that a voice note from a user in a low-signal area becomes a network problem before it becomes text. TinyASR takes the other route: a Rust library plus small quantized model packs that run on the phone, the desktop, or in the browser, with no audio leaving the device.

The models are not new this week. What changed on 29 December 2026 is the licence. A commit titled "License update from GPL-v3 to Apache 2.0" replaced the GPL-3.0 terms, a day after an app-store exception had been added to the GPL version. That one commit decides who can actually ship this. Under GPL-3.0, an app bundling these packs had to publish its own source. Under Apache 2.0, a closed or paid app can include them, keeping the licence notice and marking changed files. Plenty of good open models die at exactly this step, usable in a demo and unusable in a product. TinyASR just cleared it.

## 38 packs, not one big model

TinyASR is 38 INT4-quantized Zipformer language packs covering 75 languages and script variants, each roughly 30 to 38 MiB gzipped. You download the pack for the languages you need, not all of them. The Hindi, Urdu and Marathi pack is 30.4 MiB. English sits in a 31.9 MiB pack with Russian and Ukrainian. Arabic is 29.8 MiB.

Around the recogniser sits the unglamorous machinery a real dictation feature needs. Streaming transcription shows text while someone is still speaking, then a second full-context pass over the finished recording produces the more accurate version. Output includes punctuation, capitalisation and word timestamps. A 700 KB paragraph splitter handles long text, Silero VAD decides where speech starts and stops, and a separate ~4 MiB language-identification model, tinylid, covers 78 languages so the app can work out which pack to load. The library is multi-threaded Rust with hand-written SIMD kernels for ARM, x86_64 and WebAssembly, no external dependencies, and a C API for native apps.

That shape matters more than the model name. A 30 MiB pack is a download a user on mobile data might accept once. A model that needs a server round-trip per voice note is a recurring cost and a privacy question. A model that runs at many times realtime on the device, as the project reports on current phones and laptops, turns transcription into a local function call.

![Bar chart of FLEURS word error rate from TinyASR's own benchmark table, lower is better: Urdu 13.1 percent for TinyASR against 92.1 for Apple Speech, Hindi 10.4 against 26.1, Punjabi 16.6 against 61.6, and English 7.8 against 7.4, where Apple Speech is slightly ahead. The Hindi, Urdu and Marathi pack is a 30.4 MiB download. Source: TelegramMessenger/TinyASR model card, checked 30 December 2026](/blog/tinyasr-urdu-offline-speech-30-mib-apache.svg)

## Read the Urdu number carefully

The project's benchmark table compares TinyASR with Google ML Kit, Apple Speech and Apple Dictation on FLEURS and Common Voice 17, reporting word error rate, where lower is better. These are the project's own evaluations, not an independent leaderboard, and they should be read that way.

Even with that caveat, the pattern is hard to miss. In English, TinyASR scores 7.8 on FLEURS against Apple Speech at 7.4 and ML Kit at 11.6. Apple still wins the language it optimises hardest. Then the table turns. Hindi: 10.4 against 26.1 for Apple Speech and 26.5 for ML Kit. Punjabi: 16.6 against 61.6. Bengali: 14.4 against 71.4. Urdu: 13.1 against 92.1, with no ML Kit entry at all. Common Voice 17 tells the same story for Urdu, 13.3 against 92.3.

A 92.1% word error rate does not mean the recogniser heard nothing. Reporting on the benchmark notes that Apple's output for these languages was romanised Latin text scored through transliteration, which inflates word error against a native-script reference. So the honest reading is narrower and still important: if your users speak Urdu and expect Urdu script back, the built-in option on a major platform effectively does not serve them, and a 30.4 MiB downloadable pack reports roughly one word in eight wrong on read speech. That gap, not the headline ratio, is the product opportunity. Most speech tooling is built English-first and localised later, if at all. Here the underserved languages are where the small model wins biggest.

## What to check before building on it

Three things deserve a test on your own audio before this goes into anything users depend on.

First, the benchmarks are clean, read speech from FLEURS and Common Voice. Real voice notes have fans, traffic, code-switching between Urdu and English, and names no model has seen. The table will not tell you how it handles any of that. The browser demo makes this easy to check: run your own recordings through it before writing integration code.

Second, the documentation is moving fast and does not fully agree with itself. The Hugging Face card puts memory use at around 100 MiB and speed at about 39 times realtime on a Galaxy Z Fold7; the GitHub README says around 120 MiB and about 48 times realtime on the same phone. Neither figure is a promise for a budget handset, which is where offline features matter most. Measure on the cheapest device your users actually carry.

Third, provenance. The models were trained primarily on YODAS v3, a corpus of Creative Commons-licensed YouTube audio, and the float32 checkpoints plus training and fine-tuning recipes are published alongside the quantized packs. That is a better starting point than weights alone: if a language pack misses your users' dialect or vocabulary, fine-tuning is at least possible. It also means checking the dataset terms for your use, not only the Apache 2.0 licence on the code and models.

None of this requires believing a benchmark table. Download one pack, transcribe fifty real voice notes, count the errors that would annoy a user. If the count holds up, offline speech stops being a cloud bill and becomes a file you ship. For languages the big platforms treat as an afterthought, that file may be the first version of the feature that works at all.

## Sources

- TelegramMessenger, [TinyASR model card](https://huggingface.co/TelegramMessenger/TinyASR), checked 30 December 2026 (38 packs, 75 languages, ~30-38 MiB per pack, FLEURS and Common Voice 17 table, Apache 2.0 licence, YODAS v3 training data)
- dkaraush, [tinyasr repository](https://github.com/dkaraush/tinyasr), checked 30 December 2026 (Rust library, streaming plus second pass, tinylid, build instructions)
- dkaraush, ["License update from GPL-v3 to Apache 2.0"](https://github.com/dkaraush/tinyasr/commit/ded454fb883c967cbb970a866170ada4b7f85fc9), 29 December 2026, following the 28 December app-store licence exception
- OnTheWire, ["Telegram's TinyASR runs speech recognition on the phone in 75 languages"](https://onthewire.ai/article/telegram-s-tinyasr-runs-speech-recognition-on-the-phone-in-75-languages-its-make), 28 December 2026 (romanised-output scoring note for the South Asian language rows)

Benchmark figures above are the project's own published results; no independent evaluation of TinyASR was available when this was written.
