# Public question banks

For a first live pilot, start with short questions whose answers can be checked in the browser. Keep the existing twelve scripted examples separate from measured results.

## Example in the interface

The **How it works** panel uses the first two facts and question from the English single-supporting-fact training example on [Meta's bAbI dataset card](https://huggingface.co/datasets/facebook/babi_qa#data-instances), under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The question appears above the facts. WebBench supplies the floor plan and deliberately incorrect model reply. The answer key points to the first sentence. This example is excluded from the 12-test suite.

## Candidates

Include a public question only when a diagram can show both the task and the reason for its grade without disclosing the answer early. Otherwise use a synthetic question designed for that skill.

| Source | First experiment | How to score |
| --- | --- | --- |
| [SuperGLUE COPA](https://huggingface.co/datasets/aps/super_glue/viewer/copa/validation) | Pick the likelier cause or effect of an everyday event. The validation split has 100 labeled questions. | Match the selected option to the label. A random choice has a 50% chance of success. |
| [Meta bAbI](https://huggingface.co/datasets/facebook/babi_qa) | Start with single-fact recall, then try counting or following a route. | Match the answer and use the supplied supporting sentence IDs to highlight the evidence. The original Hugging Face loader relies on an unsupported dataset script. |
| [AI2 ARC-Easy](https://huggingface.co/datasets/allenai/ai2_arc) | Multiple-choice science questions from grade school. The Easy test split contains 2,376 questions. | Match the choice label to the answer key. Read the labels from each record because some use numbers. |
| [Google BoolQ](https://huggingface.co/datasets/google/boolq) | Read a passage and answer a yes-or-no question. | Compare the final response to the Boolean answer. Report the distribution of labels alongside accuracy. |
| [SVAMP on Hugging Face](https://huggingface.co/datasets/ChilleD/SVAMP) | Solve short arithmetic stories. Some include irrelevant quantities. | Compare the numeric result to the reference answer. Keep the supplied equation hidden until grading. |
| [OpenAI GSM8K](https://huggingface.co/datasets/openai/gsm8k) | Reserve multi-step math for a harder run. | Extract the final number after the reference answer delimiter and compare normalized numbers. |

## Pilot protocol

1. Record the source revision, split and exact example IDs. Keep the same examples and order across models. Check redistribution terms before shipping any questions.
2. Give the model only the question, relevant context and choices. Keep labels, supporting facts and reference solutions out of the prompt.
3. Score only the final response. Show ambiguous answers as unparseable and retain them in the denominator. Show any model explanation separately from the evidence used by the grader.
4. Report the count correct for each source. Label a short selection as a WebBench sample. Reserve official comparisons for runs matching the published evaluation protocol.
5. Pair a subset of questions with fresh, independently generated tasks testing the same skill. Report these results separately to check whether performance carries over.
