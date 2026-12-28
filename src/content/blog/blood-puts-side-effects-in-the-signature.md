---
title: "Blood puts side effects in the signature. A week-old language with a 3.6-million-line repo"
description: "Blood, the systems language from Anomaly, the team behind OpenCode, went open source on 22 December 2026. Functions declare the services they use, ownership is checked without lifetime syntax, and the README still says do not use its crypto in production. Both halves matter."
pubDate: 2026-12-28
author: "Abdul Rasheed Talal"
tags: ["programming-languages", "rust", "testing", "ai-agents", "software-development"]
---

Most functions lie by omission. The signature says a function takes a path and returns a number. It does not say the function reads a file, checks the clock, or calls the network. You find that out in the body, or later, when a unit test quietly touches your real disk.

Blood, a systems language from Anomaly, the team behind the OpenCode coding agent, makes that omission a compile error. Its source went public on 22 December 2026, led by Kit Langton. Six days later the repository had passed 17,000 GitHub stars. Stars measure curiosity, not quality, but the curiosity has a specific cause: Blood arrived with a self-hosting compiler and, by the project's own count, 3.6 million lines in one repository.

## Needs, fails, provide

The idea worth stealing is small. A Blood function lists the services it depends on after the word `needs`, and the errors it can raise after `fails`. The caller supplies concrete implementations with `provide`. In production that might be the real file system. In a test it is `std.sys.MemFs`, an in-memory stand-in, and the same function runs without touching a disk.

![Diagram of Blood services: a function declaring needs std.sys.Fs in its signature, with provide supplying the real file system in production and an in-memory file system, std.sys.MemFs, in a test; the compiler resolves service calls at compile time. Source: anomalyco/blood README, checked 28 December 2026](/blog/blood-puts-side-effects-in-the-signature.svg)

None of this is new in isolation. Dependency injection is decades old, and effect systems have lived in research languages and libraries for years. What Blood changes is where the declaration sits and who enforces it. There is no container to configure and no interface you must remember to write first. If a function reads a file without declaring `needs { std.sys.Fs }`, the compiler refuses it. Reviewing a change, you can see from the first line whether it gained a new dependency on the outside world. That is a review feature as much as a testing one, and it speaks to the same bottleneck we wrote about when [AI writes code faster and review waits](/blog/ai-writes-code-faster-review-waits/): the scarce resource is a human checking what changed.

The same pattern covers the clock, environment variables, and HTTP. The README's HTTP example generates a router and a typed client from one service definition, then tests the round trip in memory without opening a socket.

## Ownership without the annotations

Blood compiles to native code and WebAssembly, with no garbage collector. Ownership is checked at compile time, as in Rust, but there is no lifetime syntax: no `'a` parameters on functions or structs. Call sites say what happens to a value instead. Passing `x` lends it read-only, `mut x` lends it for writing, and `move x` hands ownership over. The compiler tracks where each borrowed view came from and ends the loan at its last use.

That is a real ergonomic claim, and it needs a real caveat next to it. The README warns, in bold, that Blood is early pre-alpha, will change a lot, and offers no backward compatibility before 1.0. The ownership checker has known gaps, meaning it still accepts some programs it should reject. The cryptography and TLS are unaudited, with an explicit instruction not to use them in production. A language can promise memory safety as a design goal while its checker is still catching up. Reading the promise without the warning would be a mistake, and to the project's credit, the warning is on the front page rather than buried in a wiki.

## Built for a fast edit-check loop

Two numbers from the project explain who Blood is aimed at. Checking a one-line change to a compiler function in its own 3.6 million lines took about 0.2 seconds, because `blood check` reuses earlier results and `blood test` skips tests whose outcome cannot have changed. Its WebAssembly benchmark module is 25% to 27% smaller than the Rust version after gzip compression.

Both figures are the project's own, so treat them as claims to reproduce rather than settled results. The direction is still clear. Incremental checking matters more when the author is an agent producing edits in seconds and waiting on a compiler between each one. Blood ships an agent skill inside the repository and an offline `blood guide` command, so the toolchain expects to be driven by software as well as people. Property-based testing with shrinking failures, refinement types that restrict a value's range, and model checking through a `verify` library all push in the same direction: catch the mistake in the toolchain, quickly, before a person has to read the diff. It is a different bet from [Rattle asking for proof, not just tests](/blog/rattle-asks-for-proof-not-just-tests/), but it starts from the same observation about who writes code now.

## What a week-old language cannot tell you

The repository also holds native UI, SQL, HTTP, compression, and dozens of other packages. That breadth is impressive and also the risk. A standard library that wide, maintained by a small team that is not accepting outside pull requests, has a lot of surface to keep correct. Windows support is experimental. There are no import statements yet, so code outside the prelude uses full paths. Closures cannot declare their own failures. None of that is unusual at version 0.0.x. All of it is a reason to experiment rather than adopt.

So the honest summary is narrow. Do not build a production service on Blood this month; its own README says as much about parts of it. Do read the signature design. Whether or not Blood survives, `needs` and `fails` answer a question every codebase already has: what does this function touch, and what can it break? Most languages make you read the body to find out. Blood puts the answer where a reviewer looks first.

## Sources

- Anomaly, [anomalyco/blood repository and README](https://github.com/anomalyco/blood), checked 28 December 2026 (17,211 stars, 3.6-million-line and 0.2-second figures, pre-alpha and unaudited-crypto warnings)
- Flavio Copes, ["A deep dive into the Blood programming language"](https://flaviocopes.com/blood/), updated 27 December 2026 (launch date, ownership model, current limits)

The 0.2-second check and the WebAssembly size comparison are the project's own measurements, not independent benchmarks.
