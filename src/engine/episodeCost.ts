// Fireworks standard serverless USD per million tokens. https://fireworks.ai/pricing
export const rates = {
  'minimax-m4': { name: 'MiniMax M4', input: 0.8, cached: 0.05, output: 3.1 },
  'minimax-m3p1-flash': { name: 'MiniMax M3.1 Flash', input: 0.15, cached: 0.015, output: 0.6 },
  'minimax-m3': { name: 'MiniMax M3', input: 0.3, cached: 0.06, output: 1.2 },
  'glm-5p3-flash': { name: 'GLM 5.3 Flash', input: 0.15, cached: 0.03, output: 0.5 },
  'nemotron-lightning-3p5-30b-a3b': { name: 'Nemotron 3.5 Lightning', input: 0.05, cached: 0.01, output: 0.2 },
}
export function price({
  model,
  input,
  output,
  cached = 0,
}: {
  model: keyof typeof rates
  input: number
  output: number
  cached?: number
}) {
  const rate = rates[model]
  return ((input - cached) * rate.input + cached * rate.cached + output * rate.output) / 1e6
}
