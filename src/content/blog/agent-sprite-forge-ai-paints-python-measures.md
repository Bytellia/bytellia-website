---
title: "Agent Sprite Forge lets the model paint. Then Python measures what the model cannot judge"
description: "0x0funky/agent-sprite-forge topped GitHub Trending on 1 January 2027. Inside, five agent skills route image generation to whatever AI you already pay for, while deterministic Python tools key, register, palette-lock and QA the frames — and every QA report lists what it did not prove."
pubDate: 2027-01-01
author: "Abdul Rasheed Talal"
tags: ["ai-agents", "game-dev", "open-source", "image-generation", "python"]
---

Ask an image model for a game sprite and you get a picture. Ask it for the same character running, attacking and getting hurt, on one pixel grid, with feet that do not slide, exported for Godot, and you get four pictures that disagree with each other.

`0x0funky/agent-sprite-forge` is built around that gap. It sat first on GitHub Trending today, 1 January 2027, with about 1,260 stars gained today according to trending trackers, and 16,134 stars in total when checked this morning. The pitch is agent skills that turn a request into 2D game art: characters, moves, maps, and whole playable browser games. The interesting part is not the pitch. It is how strictly the repository separates painting from proof.

## Five skills, one routing rule

The repository ships five skills that must stay together, because they call each other's scripts by relative path: `generate2dsprite` for characters, props, icons and effects; `video2dsprite` for animation clips; `generate2dmap` for maps; `generate2dmedia` as the single route to every generated image and clip; and `codeart2d` for code-drawn art, which is explicitly the last resort, used only when you ask for it or when no image route exists.

That routing is the first design decision worth copying. The project contains no image model. `route_media.py` picks a provider in a fixed order: an API key if one is configured (OpenAI, Gemini, xAI, BytePlus Seedream or fal.ai), otherwise the local Codex, Antigravity or Grok CLI you are already signed in to. No API key is required, because the subscription you already pay for does the painting. A capability check, `forge_doctor.py`, runs once per session and reports which routes exist before any work starts, so a missing capability surfaces at the start instead of halfway through a sprite set. Every generation prints one JSON line with the route taken, the artifact path, a SHA-256 and a cost estimate. The skill text is blunt about the failure mode: never claim a generation that did not happen.

![Flow diagram of Agent Sprite Forge. A request goes to five agent skills; generate2dmedia routes painting to a configured API key or a signed-in Codex, Antigravity or Grok CLI; one master still is approved before anything is built on it; deterministic Python tools then key, slice, register, palette-lock and QA the frames, writing a new output folder each time and exiting 4 when QA fails; engine exports follow for Aseprite, Godot, Tiled and LDtk. A strip underneath lists what QA does not prove: anatomy, identity, motion quality or appeal. Source: agent-sprite-forge README, docs/tools.md and docs/known-limitations.md, checked 1 January 2027](/blog/agent-sprite-forge-ai-paints-python-measures.svg)

## Approve one still, then stop trusting the model

The workflow has a hard gate early: one master still per character, approved by the user, before anything is built on it. Moves, directions and further characters all derive from that approved design. For pixel art, the approved master is reduced to a real 1x sprite on a fixed lattice, and every later pose is painted beside it and read back on the same grid, so the character's build cannot quietly change between frames. The skill even forbids prompting the model for a logical pixel grid of your own; the grid comes from the tools, not from the prompt.

After painting, everything is ordinary Python: numpy, Pillow and scipy are the only requirements. Tools key out backgrounds (soft or hard matte), slice sheets on one sampling grid, register frames to a shared root so feet stay planted, lock palettes in OKLab, check sheets for parts crossing cell lines before slicing, and measure gait loops and stride from the frames themselves. When a frame is bad, only that drawing is painted again. The model is treated as an unreliable illustrator whose output must be measured, not as an oracle whose output ships.

The tool contract reinforces this. Every tool writes a new output folder and never replaces an existing one, prints one JSON line, and exits 1 on failure, 3 when a generation has no route, and 4 when it published a result whose QA failed, so the failure stays inspectable instead of being deleted. That is a small, disciplined interface, and it is what makes an agent a safe operator here: the agent cannot overwrite yesterday's good frames, and a failed QA is a distinct exit code, not a paragraph of prose to skim past.

## The QA report says what it did not prove

The strongest idea in the repository is in `docs/known-limitations.md`. Numeric QA is not visual approval, it says: no check approves anatomy, identity, motion quality or appeal, and every QA envelope lists those under `notProven`. Hands and faces are the user's job to inspect. Engine exports are described at their real verification level: Godot, LDtk, Aseprite, Phaser, PixiJS and Unity outputs are verified at parse level only, Tiled by re-rendering, and one Godot 4.5.1 load test covered five export sets, 149 drawings in 20 clips, checked for count, timing and loops without anyone looking at them in a scene. Development and measurements ran on Windows 11; Linux and macOS are untested. Determinism is per build: bytes repeat for one Pillow and ffmpeg build, and across builds you compare decoded pixels.

Even the packaging admits its constraint. Skills cannot import across skill folders, so shared modules such as `forge_core.py` and `forge_pixelgrid.py` exist as byte-identical vendored copies inside each skill, with a canonical copy in `shared/`, a manifest in `shared/VENDORED.json`, and a sync tool to keep them identical. Duplication, declared and checked, beats an import that breaks when a user installs one skill alone.

The costs are stated the same way. The README's comparison of setups — Codex alone, Grok alone, Claude directing with Codex painting, all three together — gives pictures generated and minutes taken for the same flying side kick, then warns that one run each shows capability, not a ranking. The licence is MIT for the code and docs, with a plain note that generated pictures remain subject to the provider's terms.

## What to take from it

Strip away the sprites and the pattern is general. Route generation through one auditable command with receipts. Put a human approval gate on the one artifact everything else derives from. Let deterministic code do every job that has a measurable answer — registration, palettes, timing, slicing — and reserve the model for the part with no measurable answer. Then write down, in the output itself, what your checks did not prove.

That last habit is the one most agent tooling skips. A green check that silently covers only parsing invites trust it has not earned. Agent Sprite Forge's `notProven` list earns the opposite: you know exactly which judgement is still yours. We wrote about a similar trust boundary yesterday in [Cursor's plugin marketplace](/blog/cursor-plugins-auto-merge-only-remote-mcp/), where the automated gate also stops at a clearly drawn line. The tools that deserve a place in a pipeline are the ones that draw that line themselves.

## Sources

- 0x0funky, [agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge), checked 1 January 2027 (16,134 stars at check time; five skills, routing order, master-still approval, setup comparison table, MIT licence note)
- 0x0funky, [`docs/tools.md`](https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md), checked 1 January 2027 (skill and tool tables, exit codes 1/3/4, never-replace output folders, requirements)
- 0x0funky, [`skills/generate2dsprite/SKILL.md`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md), checked 1 January 2027 (art-source routing, capability check, pixel lattice, receipts)
- 0x0funky, [`docs/known-limitations.md`](https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md), checked 1 January 2027 (`notProven` QA, parse-level engine exports, Windows-only measurements, per-build determinism)
- 0x0funky, [`shared/VENDORED.json`](https://github.com/0x0funky/agent-sprite-forge/blob/main/shared/VENDORED.json), checked 1 January 2027 (byte-identical vendored copies, canonical shared modules)
- zdoc.app, [GitHub Trending Repositories](https://zdoc.app/en/trending), checked 1 January 2027 (agent-sprite-forge first, 1,260 stars today)
