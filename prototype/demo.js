// These are editorial examples. They are not measurements of the named models.
function webbenchDemo(cases) {
  const models = [
    { name: 'Qwen3', provider: 'qwen', size: '1.7B', misses: ['scheduling', 'analysis', 'format'] },
    { name: 'Qwen3', provider: 'qwen', size: '4B', misses: ['instructions', 'pattern'] },
    { name: 'Llama 3.2', provider: 'meta', size: '1B', misses: ['scheduling', 'code', 'ordering', 'pattern', 'tool'] },
    { name: 'Llama 3.2', provider: 'meta', size: '3B', misses: ['ordering', 'analysis', 'memory'] },
    { name: 'Gemma 3', provider: 'google', size: '1B', misses: ['analysis', 'tool', 'memory', 'instructions'] },
    { name: 'Gemma 3', provider: 'google', size: '4B', misses: ['arithmetic', 'code', 'pattern'] },
  ];
  const groups = ['Reasoning', 'Language', 'Quantitative', 'Practical'];

  function example(modelIndex, test) {
    const model = models[modelIndex];
    const response = model.misses.includes(test.id) && test.alternative
      ? test.alternative
      : test;
    // All sample responses use a canonical answer. A real grader will need
    // task-specific parsing for other valid representations of each answer.
    return {
      reasoning: response.reasoning.join(' '),
      answer: response.answer,
      proof: response.proof,
      correct: response.answer === test.expected,
    };
  }

  function createRun(modelIndex, selected) {
    const tests = cases.filter(test => selected.includes(test.id));
    return {
      modelIndex,
      ids: tests.map(test => test.id),
      results: tests.map(test => ({ test, ...example(modelIndex, test) })),
    };
  }

  return { models, groups, createRun };
}

if (typeof module !== 'undefined') module.exports = webbenchDemo;
