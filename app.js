import { solve } from './solver.js';

// --- DOM Elements ---
const goalInput = document.getElementById('goal-input');
const container = document.getElementById('number-inputs-container');
const solveBtn = document.getElementById('solve-btn');
const clearBtn = document.getElementById('clear-btn');
const resultsCard = document.getElementById('results-card');
const resultsCount = document.getElementById('results-count');
const solutionsList = document.getElementById('solutions-list');
const installBtn = document.getElementById('install-btn');
const pwaStatus = document.getElementById('pwa-status');
const modeSelector = document.getElementById('mode-selector');

let numInputs = [];
let currentCount = 4;
let deferredPrompt = null;

// --- Initialize Lucide Icons ---
function initIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
  // 初回表示 (4枚モード)
  renderInputs(4);
  setupPresets();
  setupModeSelector();
  
  solveBtn.addEventListener('click', handleSolve);
  clearBtn.addEventListener('click', handleClear);
  
  // Enterキーで計算実行
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      document.activeElement?.blur();
      handleSolve();
    }
  });

  // PWAのインストールプロンプト制御
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to install prompt: ${outcome}`);
    deferredPrompt = null;
    installBtn.classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    console.log('PWA was installed successfully');
    installBtn.classList.add('hidden');
  });

  // ネットワーク状態の検知
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  // サービスワーカーの登録
  registerServiceWorker();
  initIcons();
});

// --- 動的な入力欄の生成 ---
function renderInputs(count) {
  currentCount = count;
  container.innerHTML = '';
  
  // カラム数クラスを追加してCSSグリッドを切り替える
  container.className = `number-inputs-container cols-${count}`;

  for (let i = 0; i < count; i++) {
    const card = document.createElement('div');
    card.className = 'number-input-card';
    
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'num-input';
    input.id = `num-${i}`;
    input.min = '1';
    input.max = '99';
    input.placeholder = '?';
    input.pattern = '\\d*';
    input.required = true;

    card.appendChild(input);
    container.appendChild(card);
  }

  // DOM参照配列を更新
  numInputs = Array.from(container.querySelectorAll('.num-input'));
  
  setupInputNavigation();
}

// --- モードセレクターの設定 ---
function setupModeSelector() {
  const modeBtns = modeSelector.querySelectorAll('.mode-btn');
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const count = parseInt(btn.getAttribute('data-count'));
      if (count === currentCount) return;

      // アクティブ状態の切り替え
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // 入力欄を再生成
      renderInputs(count);
      resultsCard.classList.add('hidden');
    });
  });
}

// --- インプット間の自動フォーカス移動 ---
function setupInputNavigation() {
  numInputs.forEach((input, index) => {
    // 入力時に自動で次のボックスへ移動
    input.addEventListener('input', (e) => {
      const val = e.target.value;
      if (val.length >= 1) {
        if (index < numInputs.length - 1) {
          numInputs[index + 1].focus();
          numInputs[index + 1].select();
        }
      }
    });

    // バックスペースで前のボックスへ戻る
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && input.value === '') {
        if (index > 0) {
          numInputs[index - 1].focus();
          numInputs[index - 1].select();
        }
      }
    });

    // フォーカス時に全選択して上書きしやすくする
    input.addEventListener('focus', () => {
      setTimeout(() => input.select(), 50);
    });
  });
}

// --- プリセットの設定 ---
function setupPresets() {
  const presetBtns = document.querySelectorAll('.btn-preset');
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const nums = btn.getAttribute('data-nums').split(',').map(Number);
      const goal = Number(btn.getAttribute('data-goal') || 10);
      
      const count = nums.length;
      
      // プリセットの枚数に合わせてモード選択ボタンのアクティブ表示を変更
      const modeBtns = modeSelector.querySelectorAll('.mode-btn');
      modeBtns.forEach(b => {
        const btnCount = parseInt(b.getAttribute('data-count'));
        if (btnCount === count) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });

      // 入力枠を再生成して値を設定
      renderInputs(count);
      
      goalInput.value = goal;
      nums.forEach((num, index) => {
        numInputs[index].value = num;
      });

      // プリセット選択時は自動的に計算を実行
      handleSolve();
    });
  });
}

// --- クリア処理 ---
function handleClear() {
  numInputs.forEach(input => {
    input.value = '';
  });
  resultsCard.classList.add('hidden');
  numInputs[0].focus();
}

// --- 計算実行 ---
function handleSolve() {
  const goal = parseFloat(goalInput.value);
  const numbers = numInputs.map(input => parseFloat(input.value));

  // 入力チェック
  if (isNaN(goal)) {
    alert('目標値を入力してください。');
    goalInput.focus();
    return;
  }
  
  const hasEmpty = numbers.some(num => isNaN(num));
  if (hasEmpty) {
    const emptyIndex = numbers.findIndex(num => isNaN(num));
    numInputs[emptyIndex].focus();
    return;
  }

  // ソルバー実行 (タイムアウト2000ms)
  const { solutions, status } = solve(goal, numbers, 10, 2000);
  displayResults(solutions, status);
}

// --- 結果表示 ---
function displayResults(solutions, status) {
  solutionsList.innerHTML = '';
  resultsCard.classList.remove('hidden');

  // タイムアウトした場合は警告を挿入
  if (status === 'timeout') {
    const warning = document.createElement('div');
    warning.className = 'timeout-warning';
    warning.innerHTML = `
      <i data-lucide="alert-triangle"></i>
      <span>計算量が多いため、安全のために2秒で探索を中断しました（現在までに見つかった解答を表示しています）。</span>
    `;
    solutionsList.appendChild(warning);
  }

  if (solutions.length === 0) {
    resultsCount.textContent = '解答が見つかりませんでした';
    
    const noSolDiv = document.createElement('div');
    noSolDiv.className = 'no-solution';
    noSolDiv.innerHTML = `
      <i data-lucide="frown"></i>
      <p>${status === 'timeout' ? '探索時間の範囲内では解答が見つかりませんでした。' : 'この数字の組み合わせでは、指定された目標値を作ることはできません。'}</p>
    `;
    solutionsList.appendChild(noSolDiv);
    initIcons();
    return;
  }

  resultsCount.textContent = `解答 (${solutions.length}件${status === 'timeout' ? '・一部表示' : ''})`;
  
  solutions.forEach((sol, index) => {
    const item = document.createElement('div');
    item.className = 'solution-item';
    item.innerHTML = `
      <span class="index">${index + 1}</span>
      <span class="expression">${sol}</span>
    `;
    solutionsList.appendChild(item);
  });
  initIcons();
}

// --- ネットワーク状態の更新 ---
function updateOnlineStatus() {
  if (navigator.onLine) {
    pwaStatus.innerHTML = '<i data-lucide="wifi"></i> オフライン動作対応';
    pwaStatus.classList.remove('offline');
  } else {
    pwaStatus.innerHTML = '<i data-lucide="wifi-off"></i> オフラインモードで動作中';
    pwaStatus.classList.add('offline');
  }
  initIcons();
}

// --- サービスワーカーの登録 ---
async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      console.log('ServiceWorker registration successful with scope: ', registration.scope);
    } catch (err) {
      console.log('ServiceWorker registration failed: ', err);
    }
  }
}
