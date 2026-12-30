---
name: guild-coding
description: Guide coding, architecture, and code reviews step-by-step based on reputable research papers, official docs, and engineering best practices. Trigger when the user asks how to build/design something or passes a file for guidance.
metadata:
  author: Lam Gia Thinh
  version: "1.0.0"
  argument-hint: "[topic-or-file]"
---

# Evidence-Based Coding Guide

Guide implementation or review code using reputable sources (research papers, official documentation, established engineering standards).

## How It Works

1. **Detect input:**
   - **If a file or code path is provided:** Read the target file(s), then guide improvements or explain decisions line-by-line.
   - **If only a prompt/topic is provided:** Break the solution into clear, sequential steps with concrete code examples.
2. **Justify every decision:** For each architectural or coding choice, explain *why* this approach is chosen over alternatives.
3. **Cite reputable sources:** Anchor recommendations in verified papers, official docs, or recognized standards (do not invent citations).