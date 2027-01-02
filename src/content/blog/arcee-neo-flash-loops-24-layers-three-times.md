---
title: "Arcee Neo-Flash stores 48 layers and runs 96. The middle 24 do three shifts"
description: "Arcee released Neo-Flash-Base on 1 January 2027: a 426B sparse MoE base model that loops its middle 24 layers three times with shared weights and a learned per-token gate. What that trades, what it costs to serve, and what the model card does not yet prove."
pubDate: 2027-01-02
author: "Abdul Rasheed Talal"
tags: ["ai-models", "open-weights", "mixture-of-experts", "transformers", "inference"]
---

Most ways to make a transformer deeper are boring: add layers, store more weights, pay for both. Arcee's Neo-Flash-Base, released on Hugging Face on 1 January 2027, takes a different route. It stores 48 layers and runs 96.

The model is a 426B-parameter sparse mixture-of-experts (MoE) base model, trained on 18 trillion tokens, with a 524,288-token context window. Those numbers are large. The loop in the middle is the part worth pulling apart.

## Twelve, then twenty-four three times, then twelve

Each token passes through the first 12 layers once, the middle 24 layers three times, and the final 12 layers once: 12 + 72 + 12 = 96 effective layers from 48 stored ones. The three passes through the middle share the same weights. What changes between passes is the token's own state, plus a learned gate that blends the input and output of each pass separately for each token.

That gate matters more than it might look. Running identical weights three times with no control would force every token through the same amount of extra processing, whether it needs it or not. A per-token gate gives the network a learned way to decide how much of each pass to take. Arcee does not publish the gate's shape on the model card, and its technical report is still upcoming, so the exact mechanism is not yet inspectable from the card alone. The card does name the architecture, `LoopedAfmoe2ForCausalLM`, and the loading example exposes a `model.loop_gate` module, so the gate is a real, separate component rather than a serving trick.

![Diagram of Arcee Neo-Flash-Base. First 12 layers run once, the middle 24 layers run three times with shared weights and a learned per-token gate blending each pass, and the final 12 layers run once, for 96 effective layers from 48 stored layers. Per token, 7.04 billion parameters activate in one pass and 13.19 billion weight activations count the loop. Each MoE layer has 576 routed experts with 4 active plus 1 shared, and the context is 524,288 tokens. Source: arcee-ai/Neo-Flash-Base model card, checked 2 January 2027](/blog/arcee-neo-flash-loops-24-layers-three-times.svg)

## Depth without storage is not depth without cost

Looping saves parameter storage compared with a 96-layer network of unique layers. It does not save compute. Arcee states the arithmetic plainly: one pass through all 48 layers activates 7.04B parameters per token, and counting the two extra passes through the middle brings that to 13.19B weight activations per token. So the honest comparison is not "96 layers for the price of 48". It is closer to "96 layers of processing, with the middle weights reused instead of stored three times".

Whether that trade wins depends on which resource is scarce. If memory capacity is the limit, reused weights help. If latency is the limit, the extra passes still take time, and the same middle weights must be read again for each pass. A design like this is a bet that repeated processing with shared weights buys more quality per stored byte than a shallower, wider, or simply larger unique-layer model would. The model card does not yet include the ablation that would settle that bet.

## The sparsity is extreme, and load balancing is the quiet problem

Only 2 of the 48 layers are dense; 46 are MoE. Each MoE layer holds 576 routed experts plus 1 shared expert, and each token activates 4 routed experts and the shared one. That is under 1% of the routed experts in a layer, per token. The hidden size is 2,304, attention is grouped-query with 48 query heads and 8 key/value heads, and the attention pattern repeats seven layers with a 512-token sliding window followed by one full-attention layer. The sliding window keeps most layers from paying full 512K attention cost, while the periodic full layer still lets distant context in.

With 576 experts, routing balance stops being a detail. If the router sends most tokens to a few popular experts, the rest are dead storage and the popular ones become the bottleneck. Arcee says it used Aleph Alpha's Exact Quantile Balancing to balance load across the routed experts. Naming the balancing method on the card is a good sign; it is one of the first things an MoE release usually leaves vague.

Training followed the same staged pattern. Arcee pretrained on 15 trillion tokens at 64K context, then mid-trained on 3 trillion tokens at 512K. Looping was enabled only for the final 7.5 trillion tokens, including all of mid-training, so the model spent roughly its first half as an ordinary 48-layer network before the loop was switched on. Code was about 40% of pretraining tokens, paired with pull requests and synthetic walkthroughs and question-answer pairs. That mix says the intended strengths include code, which matches the one evaluation the card shows: an "Uncheatable Eval" of code loss in bits per byte. It does not include a standard benchmark table, so quality claims beyond that chart are not yet checkable.

## Open weights, closed laptop

Neo-Flash-Base is released under OpenMDW-1.1, and the weights are downloadable. Downloadable is not the same as runnable on ordinary hardware. The BF16 checkpoint is about 852 GB. A prepacked expert-parallel format brings that to about 340 GB, using NVFP4 for routed experts in the looped block and MXFP8 for the remaining routed experts, which is a sensible place to spend precision: the looped experts are read three times, so shrinking them pays three times. Arcee tested both formats on four NVIDIA GB300 GPUs, with the vLLM server's context limit set to 32,768 tokens in that test, not the full 512K. Loading also requires `trust_remote_code=True`, so running it means running Arcee's model code, not just weights in a stock runtime.

It is also a base model. The card is explicit: no instruction tuning, plain-text prompts, no chat template, and post-trained versions planned later. Anyone downloading it today gets a completion and fine-tuning starting point, not an assistant.

## What to watch

Three things would turn this from an interesting architecture into a proven one. First, the technical report, with a looping ablation: same data, same compute, looped against unlooped. Second, benchmark results beyond a single code-loss chart, ideally from someone other than Arcee. Third, serving numbers at long context, since a 512K window tested at 32K is a specification, not a demonstration.

Until then, Neo-Flash-Base is best read as a public experiment in where depth should come from: stored weights, or repeated passes through shared ones. We covered a different kind of repeated processing in [models writing kernels for unseen silicon](/blog/models-write-kernels-for-unseen-silicon/), where iteration happened outside the network. Here it happens inside, per token, three times through the middle. If the gate learns to spend those passes only where they help, looping could become a standard dial next to width and depth. If it does not, 13.19B activations per token is a high price for a diagram.

## Sources

- Arcee AI, [arcee-ai/Neo-Flash-Base](https://huggingface.co/arcee-ai/Neo-Flash-Base), model card checked 2 January 2027 (426B parameters, 18T training tokens, layer looping 12 + 24×3 + 12, 7.04B/13.19B activations, 576 routed experts with 4 active plus 1 shared, attention pattern, 524,288 context, training stages, Exact Quantile Balancing, BF16 852 GB and prepacked EP4 340 GB downloads, four GB300 test setup at 32,768 context, OpenMDW-1.1 licence, base-model usage note)
- AI Seeker, [Open releases to start 2027](https://aiseeker.dev/en/models/arcee-neo-flash-ajax-9b-trellis-3-releases/), 2 January 2027 (Neo-Flash-Base and Neo-Lite-Base published 1 January, release context)
