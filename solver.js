/**
 * 数式ツリーを表現するノードクラス
 */
class ExprNode {
    constructor(val, left = null, right = null, op = null) {
        this.val = val;
        this.left = left;
        this.right = right;
        this.op = op;
    }

    /**
     * 数式の値を評価（計算）する
     * @returns {number|null} 計算結果。ゼロ除算等の場合はnullを返す
     */
    eval() {
        if (this.op === null) {
            return this.val;
        }
        const leftVal = this.left.eval();
        const rightVal = this.right.eval();
        if (leftVal === null || rightVal === null) {
            return null;
        }
        switch (this.op) {
            case '+': return leftVal + rightVal;
            case '-': return leftVal - rightVal;
            case '*': return leftVal * rightVal;
            case '/': 
                if (Math.abs(rightVal) < 1e-9) return null;
                return leftVal / rightVal;
            default: return null;
        }
    }

    /**
     * 数式を人間が読める文字列に変換する
     * @returns {string} 数式文字列
     */
    toStr() {
        if (this.op === null) {
            return String(this.val);
        }
        return `(${this.left.toStr()} ${this.op} ${this.right.toStr()})`;
    }

    /**
     * 加算と乗算の交換法則を考慮した標準化された文字列を返す
     * 重複排除用
     * @returns {string} 標準化されたキー
     */
    canonical() {
        if (this.op === null) {
            return `n:${this.val}`;
        }
        const leftC = this.left.canonical();
        const rightC = this.right.canonical();
        if (this.op === '+' || this.op === '*') {
            const ordered = [leftC, rightC].sort();
            return `(${this.op}:${ordered[0]},${ordered[1]})`;
        } else {
            return `(${this.op}:${leftC},${rightC})`;
        }
    }
}

/**
 * 配列のすべての順列を生成する
 * @param {Array} arr 
 * @returns {Array<Array>} 順列の二次元配列
 */
function getPermutations(arr) {
    const results = [];
    function permute(temp, remaining) {
        if (remaining.length === 0) {
            results.push(temp);
            return;
        }
        for (let i = 0; i < remaining.length; i++) {
            const next = remaining[i];
            const nextRemaining = remaining.slice(0, i).concat(remaining.slice(i + 1));
            permute(temp.concat(next), nextRemaining);
        }
    }
    permute([], arr);
    return results;
}

/**
 * 与えられた順序の数字に対して、すべての考えられる数式ツリーを生成するジェネレータ
 * @param {Array<number>} nums 
 */
function* generateAllExpressions(nums) {
    if (nums.length === 1) {
        yield new ExprNode(nums[0]);
        return;
    }
    for (let i = 1; i < nums.length; i++) {
        const leftParts = nums.slice(0, i);
        const rightParts = nums.slice(i);
        for (const l of generateAllExpressions(leftParts)) {
            for (const r of generateAllExpressions(rightParts)) {
                for (const op of ['+', '-', '*', '/']) {
                    if (op === '/' && Math.abs(r.eval()) < 1e-9) {
                        continue;
                    }
                    yield new ExprNode(null, l, r, op);
                }
            }
        }
    }
}

/**
 * パズルを解く
 * @param {number} goal 目標値 (例: 10)
 * @param {Array<number>} numbers 使用する数字のリスト (例: [1, 3, 3, 7])
 * @param {number} maxResults 最大返却件数
 * @param {number} timeoutMs タイムアウト時間（ミリ秒）
 * @returns {{solutions: Array<string>, status: 'completed'|'timeout'}} 解のリストとステータス
 */
export function solve(goal, numbers, maxResults = 10, timeoutMs = 2000) {
    const startTime = performance.now();
    const solutions = [];
    const canonicalSet = new Set();
    const permutations = getPermutations(numbers);
    let status = 'completed';

    for (const perm of permutations) {
        // タイムアウトチェック
        if (performance.now() - startTime > timeoutMs) {
            status = 'timeout';
            break;
        }
        for (const expr of generateAllExpressions(perm)) {
            // ネストしたループ内でもタイムアウトチェック
            if (performance.now() - startTime > timeoutMs) {
                status = 'timeout';
                break;
            }
            const val = expr.eval();
            if (val !== null && Math.abs(val - goal) < 1e-9) {
                const canon = expr.canonical();
                if (!canonicalSet.has(canon)) {
                    canonicalSet.add(canon);
                    let exprStr = expr.toStr();
                    if (exprStr.startsWith('(') && exprStr.endsWith(')')) {
                        exprStr = exprStr.slice(1, -1);
                    }
                    exprStr = exprStr.replace(/\*/g, '×').replace(/\//g, '÷');
                    const goalStr = Math.abs(goal - Math.round(goal)) < 1e-9 ? String(Math.round(goal)) : String(goal);
                    solutions.push(`${exprStr} = ${goalStr}`);
                    if (solutions.length >= maxResults) {
                        return { solutions, status };
                    }
                }
            }
        }
        if (status === 'timeout') {
            break;
        }
    }
    return { solutions, status };
}
