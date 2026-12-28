---
title: "Ruby 4.1 lets each Ractor collect its own garbage. Sixteen workers stop waiting on each other"
description: "Ruby 4.1.0, released 25 December 2026, gives each Ractor its own garbage collector and clears ZJIT for production. In Ruby's own benchmark, 16 Ractor workers go from 8.27 seconds to 0.96. The honest caveats matter as much as the headline."
pubDate: 2026-12-27
author: "Abdul Rasheed Talal"
tags: ["ruby", "programming-languages", "performance", "jit", "software-development"]
---

Add workers, get slower. That was the Ractor story in Ruby 4.0, at least in the benchmark the Ruby team chose to publish with 4.1. One worker parsed its share of JSON documents in 0.46 seconds. Sixteen workers took 8.27. Parallelism was running backwards.

Ruby 4.1.0, released on 25 December, fixes the reason. Each Ractor now runs its own garbage collector, on its own thread, without stopping the others. The same sixteen-worker run finishes in 0.96 seconds. That is 8.6 times faster than 4.0, and faster than sixteen forked processes doing the same work, which took 1.26 seconds.

## The bottleneck was never the parsing

Ractors are Ruby's answer to true parallelism: isolated workers that cannot share mutable objects, so they can run on separate cores without the global lock that limits threads. The isolation was the point. The garbage collector did not respect it. Collection was still a shared event, so every additional worker added contention to a process all of them had to wait through. More workers, more waiting.

Ractor-local GC removes that shared pause. A stop-the-world collection still exists, but the release notes say it runs only when it is really needed. Look at the shape of the numbers, not just the endpoints: at one, two, four and eight workers, Ruby 4.1 sits between 0.49 and 0.60 seconds. The curve stays nearly flat until sixteen, where it rises to 0.96. In 4.0 the curve climbed from the second worker onward. Flat is what scaling is supposed to look like.

![Bar chart of Ruby's JSON parsing benchmark with 16 workers, seconds, lower is better: Ruby 4.0 Ractors 8.27 seconds, Ruby 4.1 Ractors 0.96 seconds, Ruby 4.1 forked processes 1.26 seconds. Source: Ruby 4.1.0 release announcement, 25 December 2026](/blog/ruby-4-1-ractors-stop-waiting.svg)

Two qualifications belong next to that chart. The benchmark is narrow: the main process generates 20,000 JSON documents per worker and hands each string over with `send(move: true)`, which transfers it without copying. Work that cannot move its data so cleanly will not scale this neatly. And Ractors are still officially experimental. `Ractor.new` no longer prints the warning, and the team says the feature is much closer to leaving that status, but closer is not there. Plenty of gems are not Ractor-safe yet, which is the practical limit for most applications.

## ZJIT grows up, with the receipts attached

The other headline is ZJIT, the method-based just-in-time compiler introduced in Ruby 4.0 as YJIT's successor. In 4.1 it is cleared for production use. What makes the announcement worth reading is how carefully the Ruby and Shopify teams bound that claim.

On rubybench as of 22 December, ZJIT beats YJIT on 30 of 49 benchmarks once microbenchmarks are excluded. On the 16 benchmarks closest to real applications, it is still about 3% slower on average. Rails at Scale, reporting a staging comparison on Shopify's Storefront Renderer with about 1.71 million paired requests, calls it roughly at parity once warmed up: 0.49% slower on average, in a setup where running the same build on both sides still produced a 0.36% gap.

Warmup is the catch. ZJIT took 35 to 45 minutes to warm up on that application, against 5 to 10 for YJIT, and requests ran 4.5% slower on average in the first 30 minutes after a cold start. If you deploy several times a day, your servers may spend a real share of their life in that window. The advice in both posts is the same: run your own application both ways, include the cold start, keep whichever wins. We made a similar point about [Bun compiling TypeScript ahead of time](/blog/bun-1-5-compiles-typescript-ahead-of-time/): the benchmark that matters is the one shaped like your workload.

## The quieter wins may matter more

Most Rails applications will not touch Ractors this year, and many will stay on YJIT. They still get something from 4.1. On railsbench, Ruby 4.1 uses 96 MB of memory, 16% less than 4.0 and less than any version since 3.2. The savings come from compact instruction sequences, twelve GC slot sizes instead of five so objects waste less space, and small hashes shrinking from 160 bytes to as little as 64. Memory is the bill that scales with every process you run, so a 16% cut there is worth more to a typical deployment than a benchmark record.

Post-quantum cryptography also spreads through the standard library. RubyGems now signs gems with ML-DSA by default where OpenSSL supports it, falling back to RSA where it does not. None of this forces a migration. It puts the new algorithms in the default path of the tooling, which is where migrations actually happen.

There are breaking changes to test for. Every `Regexp` instance is now frozen, `Symbol#to_s` returns a frozen string, and `ObjectSpace._id2ref` is gone. Code that mutates any of those will fail loudly, which is the good kind of failure, but it will fail. Run the test suite before changing the version file, not after.

## What to do with this release

Ruby 4.1 is a runtime release, not a language release. Almost nothing here changes how you write Ruby. It changes what the interpreter does with the Ruby you already wrote: collect garbage per worker instead of per process, compile methods with a compiler that can inline the block you passed to `each`, and hold the same objects in less memory.

That is a useful reminder about where performance work pays. The 8.6x figure did not come from parsing JSON faster. It came from removing a queue that sixteen workers were standing in. Before reaching for a faster algorithm or a bigger instance, it is worth asking what your workers are waiting on. Sometimes the answer is each other.

## Sources

- Ruby project, ["Ruby 4.1.0 Released"](https://www.ruby-lang.org/en/news/2026/12/25/ruby-4-1-0-released/), 25 December 2026
- Rails at Scale, ["Is ZJIT as Fast as YJIT Yet?"](https://railsatscale.com/2026-12-22-is-zjit-as-fast-as-yjit-yet/), 22 December 2026

The Ractor figures are Ruby's own benchmark: JSON parsing, x86_64 Linux, 16 logical CPUs, median of five runs. Your workload will differ, which is rather the point.
