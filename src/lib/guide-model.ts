import index from '@/data/guide-index.json';
const MODEL = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';
async function load() {
  const { pipeline, env } = await import('@huggingface/transformers');
  env.allowLocalModels = false;
  env.backends.onnx.wasm!.numThreads = 1;
  return pipeline('feature-extraction', MODEL, { dtype: 'q8', device: 'wasm', revision: '2c4055b12046f11709e9df2c122e59ffbdc2f900' });
}
let loading: ReturnType<typeof load> | undefined;
export async function rankTopics(text: string) {
  const model = await (loading ??= load().catch((error) => { loading = undefined; throw error; }));
  const result = await model(text, { pooling: 'mean', normalize: true });
  const vector = result.data as Float32Array;
  return Object.entries(index).map(([slug, values]) => ({ slug, score: values.reduce((sum, value, i) => sum + value * vector[i], 0) })).sort((a, b) => b.score - a.score);
}
