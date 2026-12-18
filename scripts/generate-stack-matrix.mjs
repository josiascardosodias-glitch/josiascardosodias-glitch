import { getStack, renderStackMatrix } from './lib/stack-matrix.mjs';

const stack = await getStack();
renderStackMatrix(stack);

console.log('stack-matrix.svg atualizado:');
for (const [cat, items] of Object.entries(stack)) console.log(`  ${cat}: ${items.join(', ')}`);
