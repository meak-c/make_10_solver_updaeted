import { solve } from './solver.js';

console.log("--- Make 10 Solver Test (JS) ---");
const testCases = [
    { goal: 10, numbers: [1, 3, 3, 7] }, // (1 + 7/3) * 3 = 10
    { goal: 10, numbers: [3, 4, 7, 8] }, // (3 - 7/4) * 8 = 10
    { goal: 10, numbers: [1, 1, 5, 8] }, // 8 / (1 - 1/5) = 10
    { goal: 24, numbers: [3, 3, 8, 8] }  // 8 / (3 - 8/3) = 24
];

for (const tc of testCases) {
    console.log(`\nGoal: ${tc.goal}, Numbers: [${tc.numbers.join(', ')}]`);
    const { solutions, status } = solve(tc.goal, tc.numbers);
    console.log(`Solutions (${solutions.length} found, status: ${status}):`);
    solutions.forEach(sol => console.log(`  ${sol}`));
}
