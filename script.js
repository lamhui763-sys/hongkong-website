// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 导航菜单高亮
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('nav ul li a');

    // 监听滚动事件，高亮当前导航项
    window.addEventListener('scroll', function() {
        let current = '';

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (pageYOffset >= sectionTop - 200) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href').includes(current)) {
                link.classList.add('active');
            }
        });
    });

    // 添加导航栏滚动效果
    const header = document.querySelector('header');
    let lastScrollTop = 0;

    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        if (scrollTop > lastScrollTop) {
            // 向下滚动，隐藏导航栏
            header.style.transform = 'translateY(-100%)';
        } else {
            // 向上滚动，显示导航栏
            header.style.transform = 'translateY(0)';
        }

        lastScrollTop = scrollTop <= 0 ? 0 : scrollTop; // 避免负滚动值
    });

    // 为卡片添加点击效果
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        card.addEventListener('click', function() {
            this.style.transform = 'scale(1.02)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 200);
        });
    });

    // 简单的回到顶部按钮
    const backToTopButton = document.createElement('button');
    backToTopButton.textContent = '回到顶部';
    backToTopButton.style.position = 'fixed';
    backToTopButton.style.bottom = '20px';
    backToTopButton.style.right = '20px';
    backToTopButton.style.backgroundColor = '#e63946';
    backToTopButton.style.color = 'white';
    backToTopButton.style.border = 'none';
    backToTopButton.style.borderRadius = '5px';
    backToTopButton.style.padding = '10px 15px';
    backToTopButton.style.cursor = 'pointer';
    backToTopButton.style.display = 'none';
    backToTopButton.style.zIndex = '1000';

    document.body.appendChild(backToTopButton);

    window.addEventListener('scroll', function() {
        if (window.pageYOffset > 300) {
            backToTopButton.style.display = 'block';
        } else {
            backToTopButton.style.display = 'none';
        }
    });

    backToTopButton.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
    // =====================
    // 打地鼠小游戏逻辑
    // =====================
    const gridElement = document.getElementById('game-grid');
    const scoreElement = document.getElementById('score');
    const timeLeftElement = document.getElementById('time-left');
    const highScoreElement = document.getElementById('high-score');
    const startBtn = document.getElementById('start-btn');
    const stopBtn = document.getElementById('stop-btn');
    const difficultySelect = document.getElementById('difficulty');
    const helpBtn = document.getElementById('help-btn');
    const resetHighScoreBtn = document.getElementById('reset-highscore');
    const helpOverlay = document.getElementById('help-overlay');
    const closeOverlay = document.getElementById('close-overlay');

    const HOLE_COUNT = 9;
    const GAME_DURATION_SECONDS = 30;

    /**
     * 根据难度返回地鼠出现间隔与停留时长（毫秒）
     */
    function getDifficultyConfig() {
        const value = difficultySelect?.value || 'medium';
        switch (value) {
            case 'easy':
                return { spawnIntervalMs: 850, visibleDurationMs: 900 };
            case 'hard':
                return { spawnIntervalMs: 400, visibleDurationMs: 450 };
            case 'medium':
            default:
                return { spawnIntervalMs: 650, visibleDurationMs: 700 };
        }
    }

    // 初始化九宫格
    function createGrid() {
        if (!gridElement) return;
        gridElement.innerHTML = '';
        for (let i = 0; i < HOLE_COUNT; i++) {
            const hole = document.createElement('div');
            hole.className = 'hole';

            const mole = document.createElement('div');
            mole.className = 'mole';
            mole.setAttribute('role', 'button');
            mole.setAttribute('aria-label', '地鼠');
            mole.tabIndex = 0;

            // 点击或回车击中
            mole.addEventListener('click', onHitMole);
            mole.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onHitMole.call(mole, e);
                }
            });

            hole.appendChild(mole);
            gridElement.appendChild(hole);
        }
    }

    let score = 0;
    let remainingSeconds = GAME_DURATION_SECONDS;
    let gameTimerId = null; // 倒计时 interval
    let spawnTimerId = null; // 出现 interval
    let currentlyUpMoles = new Set();
    let gameRunning = false;

    function setHighScoreIfNeeded(newScore) {
        const key = 'whack_high_score';
        const old = Number(localStorage.getItem(key) || '0');
        if (newScore > old) {
            localStorage.setItem(key, String(newScore));
        }
        const latest = Number(localStorage.getItem(key) || '0');
        if (highScoreElement) highScoreElement.textContent = String(latest);
    }

    function loadHighScore() {
        if (highScoreElement) {
            const key = 'whack_high_score';
            const val = Number(localStorage.getItem(key) || '0');
            highScoreElement.textContent = String(val);
        }
    }

    function updateScoreboard() {
        if (scoreElement) scoreElement.textContent = String(score);
        if (timeLeftElement) timeLeftElement.textContent = String(remainingSeconds);
    }

    function enableControls(running) {
        if (startBtn) startBtn.disabled = running;
        if (stopBtn) stopBtn.disabled = !running;
        if (difficultySelect) difficultySelect.disabled = running;
    }

    function onHitMole(event) {
        if (!gameRunning) return;
        const mole = event?.currentTarget || this;
        if (!(mole instanceof HTMLElement)) return;
        if (!mole.classList.contains('up')) return; // 必须冒头才算

        mole.classList.add('hit');
        score += 1;
        updateScoreboard();

        // 轻微延迟后收回
        setTimeout(() => {
            mole.classList.remove('up', 'hit');
            currentlyUpMoles.delete(mole);
        }, 120);
    }

    function pickRandomMole() {
        if (!gridElement) return null;
        const moles = gridElement.querySelectorAll('.mole');
        if (moles.length === 0) return null;
        const idx = Math.floor(Math.random() * moles.length);
        return moles[idx];
    }

    function spawnMole() {
        if (!gameRunning) return;
        const { visibleDurationMs } = getDifficultyConfig();
        const mole = pickRandomMole();
        if (!mole || currentlyUpMoles.has(mole)) return;

        mole.classList.add('up');
        currentlyUpMoles.add(mole);

        setTimeout(() => {
            mole.classList.remove('up');
            currentlyUpMoles.delete(mole);
        }, visibleDurationMs);
    }

    function startSpawnLoop() {
        const { spawnIntervalMs } = getDifficultyConfig();
        clearInterval(spawnTimerId);
        spawnTimerId = setInterval(spawnMole, spawnIntervalMs);
        // 立即生成一次，避免等待
        spawnMole();
    }

    function stopSpawnLoop() {
        clearInterval(spawnTimerId);
        spawnTimerId = null;
        currentlyUpMoles.forEach((el) => el.classList.remove('up'));
        currentlyUpMoles.clear();
    }

    function tick() {
        remainingSeconds -= 1;
        updateScoreboard();
        if (remainingSeconds <= 0) {
            endGame();
        }
    }

    function startTimer() {
        clearInterval(gameTimerId);
        gameTimerId = setInterval(tick, 1000);
    }

    function stopTimer() {
        clearInterval(gameTimerId);
        gameTimerId = null;
    }

    function startGame() {
        if (gameRunning) return;
        gameRunning = true;
        score = 0;
        remainingSeconds = GAME_DURATION_SECONDS;
        updateScoreboard();
        enableControls(true);
        startSpawnLoop();
        startTimer();
    }

    function endGame() {
        if (!gameRunning) return;
        gameRunning = false;
        stopTimer();
        stopSpawnLoop();
        enableControls(false);
        setHighScoreIfNeeded(score);
        // 简单的结束提示
        if (typeof window !== 'undefined') {
            setTimeout(() => {
                alert(`时间到！本次得分：${score}`);
            }, 10);
        }
    }

    function stopGameEarly() {
        if (!gameRunning) return;
        gameRunning = false;
        stopTimer();
        stopSpawnLoop();
        enableControls(false);
        setHighScoreIfNeeded(score);
    }

    // 绑定事件
    startBtn?.addEventListener('click', startGame);
    stopBtn?.addEventListener('click', stopGameEarly);
    difficultySelect?.addEventListener('change', () => {
        if (!gameRunning) return;
        // 运行中调整节奏
        startSpawnLoop();
    });

    helpBtn?.addEventListener('click', () => {
        if (helpOverlay) helpOverlay.hidden = false;
    });
    closeOverlay?.addEventListener('click', () => {
        if (helpOverlay) helpOverlay.hidden = true;
    });
    helpOverlay?.addEventListener('click', (e) => {
        if (e.target === helpOverlay) helpOverlay.hidden = true;
    });

    resetHighScoreBtn?.addEventListener('click', () => {
        localStorage.removeItem('whack_high_score');
        loadHighScore();
    });

    // 初始渲染
    createGrid();
    loadHighScore();
});