# WebBench

WebBench is a proposed browser benchmark for small language models. Pick a model, run it locally with WebGPU, and watch it answer questions on your own computer.

The project is in design. There is no runnable benchmark yet.

## The experience

Show one task at a time. Keep the prompt, the model's output, and the evidence for its grade easy to inspect. A first-time visitor should be able to tell why an answer passed or failed without knowing how a language model works.

## Proposed first experiment

Give two models the same pair of calendars as text. Ask each for the earliest shared 30-minute opening. Compute the answer in code and draw each proposed meeting on the calendar. If it conflicts with another event, highlight the overlap.

Use this experiment to check three things before expanding the benchmark.

- Can the smallest model understand the prompt across several phrasings?
- Can the grader accept equivalent times and flag ambiguous answers?
- Does seeing accuracy alongside response time help someone choose a model for their device?
