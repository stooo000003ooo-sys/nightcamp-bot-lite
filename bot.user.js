// ==UserScript==
// @name         NIGHTCAMP BOT LITE v4.1 (Pre-Flight Check Edition)
// @namespace    https://github.com
// @version      4.1
// @description  4-Tab HUD + Pre-Flight Pot Check + Auto Farm + 2-Way Telegram
// @match        *://play.nightcamp.app/*
// @updateURL    https://githubusercontent.com
// @downloadURL  https://githubusercontent.com
// @noframes
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(function() {
    'use strict';
    if (window.top !== window.self || document.getElementById('nc-bot-root')) return;

    const GameAPI = {
        getStats() {
            const level = document.querySelector('.cs-lv')?.innerText?.trim() || 'Lv.--';
            const job = document.querySelector('.cs-sub')?.innerText?.trim() || 'Job.--';
            const bars = Array.from(document.querySelectorAll('div'))
                .filter(el => el.children.length === 0 && /^\d[\d,]*\s*\/\s*\d[\d,]*$/.test(el.innerText?.trim()));

            const parseBar = (str) => {
                if (!str) return { cur: 100, max: 100, pct: 100 };
                const [cur, max] = str.replace(/,/g, '').split('/').map(n => parseInt(n.trim(), 10));
                return { cur, max, pct: max > 0 ? Math.round((cur / max) * 100) : 100 };
            };

            let weightPct = 0, weightText = '0%';
            const wEl = Array.from(document.querySelectorAll('div, span'))
                .find(el => el.children.length === 0 && /น้ำหนัก\s*\d[\d,]*\s*\/\s*\d[\d,]*/.test(el.innerText));
            if (wEl) {
                weightText = wEl.innerText.replace('น้ำหนัก', '').trim();
                const m = weightText.match(/\((\d+)%\)/);
                if (m) weightPct = parseInt(m[1], 10);
            }

            return { level, job, hp: parseBar(bars[0]?.innerText), sp: parseBar(bars[1]?.innerText), weightPct, weightText };
        },
        findEl(keyword, exact = true) {
            return Array.from(document.querySelectorAll('button, div, small, span'))
                .reverse().find(e => exact ? e.innerText?.trim() === keyword : e.innerText?.trim().includes(keyword));
        },
        click(keyword, exact = true) {
            const el = this.findEl(keyword, exact);
            if (el) { el.click(); return true; }
            return false;
        },
        tapKey(key, code, keyCode, holdMs = 80) {
            const opts = { key, code, keyCode, which: keyCode, bubbles: true };
            document.dispatchEvent(new KeyboardEvent('keydown', opts));
            setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', opts)), holdMs);
        },
        getSlotCount(slotNum) {
            if (slotNum == 1 && this.findEl('ไม่มียาแดงในกระเป๋า', false)) return 0;
            const slotLabels = Array.from(document.querySelectorAll('div, span'))
                .filter(el => el.children.length === 0 && el.innerText?.trim() === String(slotNum) && el.getBoundingClientRect().top > window.innerHeight * 0.75);
            for (const lbl of slotLabels) {
                const box = lbl.parentElement;
                if (!box) continue;
                const nums = Array.from(box.querySelectorAll('div, span'))
                    .filter(el => el !== lbl && el.children.length === 0 && /^\d+$/.test(el.innerText?.trim()));
                if (nums.length > 0) return parseInt(nums[nums.length - 1].innerText.trim(), 10);
            }
            return 999;
        },
        buyItemInShop(itemName, buyQty) {
            if (this.click(itemName, false)) {
                setTimeout(() => {
                    const qtyInput = Array.from(document.querySelectorAll('input[type="number"], input[type="text"]'))
                        .reverse().find(inp => inp.offsetParent !== null && !inp.className.includes('nc-'));
                    if (qtyInput) {
                        qtyInput.value = buyQty;
                        qtyInput.dispatchEvent(new Event('input', { bubbles: true }));
                        qtyInput.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    setTimeout(() => this.click('ใส่ตะกร้า', false), 400);
                    setTimeout(() => this.click('ยืนยันซื้อ', false), 900);
                }, 500);
                return true;
            }
            return false;
        }
    };
    // === จบท่อนที่ 1/5 ===
    // === เริ่มท่อนที่ 2/5 ===
    const style = document.createElement('style');
    style.textContent = [
        ':root { --nc-bg: rgba(18, 22, 32, 0.92); --nc-border: 1px solid rgba(255,255,255,0.16); --nc-header: rgba(12, 15, 22, 0.96); --nc-text: #f8fafc; --nc-muted: #94a3b8; --nc-accent: #f97316; --nc-card: rgba(255,255,255,0.06); --nc-radius: 12px; --nc-blur: blur(10px); }',
        '#nc-bot-panel.theme-classic { --nc-bg: #1c1c1c; --nc-border: 2px solid #525252; --nc-header: #0f0f0f; --nc-text: #fff; --nc-muted: #a3a3a3; --nc-accent: #eab308; --nc-card: #292929; --nc-radius: 2px; --nc-blur: none; }',
        '#nc-bot-panel.ultra-eco, #nc-bot-panel.ultra-eco * { backdrop-filter: none !important; box-shadow: none !important; transition: none !important; }',
        '#nc-bot-panel { position: fixed; top: 80px; right: 20px; width: 320px; background: var(--nc-bg); border: var(--nc-border); border-radius: var(--nc-radius); backdrop-filter: var(--nc-blur); box-shadow: 0 10px 30px rgba(0,0,0,0.6); color: var(--nc-text); font-family: sans-serif; font-size: 12.5px; z-index: 999999; user-select: none; overflow: hidden; }',
        '.nc-header { background: var(--nc-header); padding: 9px 12px; display: flex; justify-content: space-between; align-items: center; cursor: move; border-bottom: var(--nc-border); }',
        '.nc-win-btns button { background: transparent; border: 1px solid rgba(255,255,255,0.2); color: var(--nc-text); border-radius: 4px; padding: 2px 6px; cursor: pointer; font-size: 11px; margin-left: 3px; }',
        '.nc-control-bar { padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; background: var(--nc-card); border-bottom: var(--nc-border); }',
        '.nc-btn-main { background: #10b981; color: #fff; border: none; padding: 6px 14px; border-radius: 6px; font-weight: bold; cursor: pointer; }',
        '.nc-btn-main.running { background: #ef4444; }',
        '.nc-tabs { display: grid; grid-template-columns: repeat(4, 1fr); background: var(--nc-header); border-bottom: var(--nc-border); }',
        '.nc-tab { padding: 7px 2px; text-align: center; cursor: pointer; font-size: 11px; color: var(--nc-muted); border-bottom: 2px solid transparent; }',
        '.nc-tab.active { color: var(--nc-accent); border-bottom-color: var(--nc-accent); font-weight: bold; background: var(--nc-card); }',
        '.nc-body { height: 235px; overflow-y: auto; padding: 10px; }',
        '.nc-pane { display: none; }',
        '.nc-pane.active { display: block; }',
        '.nc-row { display: flex; justify-content: space-between; align-items: center; padding: 7px 9px; background: var(--nc-card); border-radius: 6px; margin-bottom: 7px; }',
        '.nc-input { width: 52px; background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.2); color: #fff; padding: 3px 5px; border-radius: 4px; text-align: center; }',
        '.nc-input-wide { width: 145px; text-align: left; }',
        '.nc-btn-act { background: var(--nc-accent); color: #fff; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 11px; }',
        '.nc-footer { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 7px; background: var(--nc-header); border-top: var(--nc-border); }',
        '.nc-footer button { background: var(--nc-card); border: 1px solid rgba(255,255,255,0.12); color: var(--nc-text); padding: 6px 2px; border-radius: 4px; font-size: 11px; cursor: pointer; }',
        '#nc-bot-panel.minimized { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: move; border: 2px solid var(--nc-accent); }',
        '#nc-bot-panel.minimized > *:not(.nc-mini-icon) { display: none; }',
        '.nc-mini-icon { display: none; font-size: 20px; pointer-events: none; }',
        '#nc-bot-panel.minimized .nc-mini-icon { display: block; }'
    ].join('\n');
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'nc-bot-root';
    document.body.appendChild(root);

    const el = (tag, props = {}, children = []) => {
        const node = document.createElement(tag);
        Object.entries(props).forEach(([k, v]) => {
            if (k === 'className') node.className = v;
            else if (k === 'text') node.textContent = v;
            else if (k === 'style') Object.assign(node.style, v);
            else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
            else node.setAttribute(k, v);
        });
        children.forEach(c => { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return node;
    };
    const makeRow = (label, ctrl) => el('div', { className: 'nc-row' }, [el('span', { text: label }), ctrl]);
    // === จบท่อนที่ 2/5 ===
    // === เริ่มท่อนที่ 3/5 ===
    function launchBotHUD() {
        const panel = el('div', { id: 'nc-bot-panel', className: 'minimized' });
        const miniIcon = el('div', { className: 'nc-mini-icon', text: '🔥' });

        const toggleTheme = () => panel.classList.toggle('theme-classic');
        const toggleEco = () => {
            const on = panel.classList.toggle('ultra-eco');
            const chk = document.getElementById('sys-eco');
            if (chk) chk.checked = on;
        };

        const header = el('div', { className: 'nc-header', id: 'nc-drag' }, [
            el('div', { style: { fontWeight: 'bold' } }, ['🔥 NIGHTCAMP BOT ', el('small', { style: { color: '#10b981' }, text: 'v4.1' })]),
            el('div', { className: 'nc-win-btns' }, [
                el('button', { text: '🎨 HUD', onClick: toggleTheme }),
                el('button', { text: '🍃 Eco', onClick: toggleEco }),
                el('button', { text: '—', onClick: (e) => { e.stopPropagation(); panel.classList.add('minimized'); } })
            ])
        ]);

        let isRunning = false;
        let gameAutoTriggered = false;
        const btnStart = el('button', { className: 'nc-btn-main', text: '▶ START' });
        const statLabel = el('div', { style: { color: '#38bdf8', fontWeight: 'bold' }, text: 'โหลดข้อมูล...' });
        const stateLabel = el('div', { style: { color: '#94a3b8' }, text: 'สถานะ: พร้อมทำงาน' });

        // ระบบตรวจความพร้อม (Pre-Flight Check) ก่อนเริ่มงาน
        function setBotState(run) {
            if (isRunning === run) return;
            isRunning = run;
            btnStart.textContent = isRunning ? '⏹ STOP' : '▶ START';
            btnStart.classList.toggle('running', isRunning);

            if (!isRunning) {
                stateLabel.textContent = 'สถานะ: หยุดทำงาน';
                stateLabel.style.color = '#ef4444';
                if (gameAutoTriggered) {
                    GameAPI.click('AUTO');
                    gameAutoTriggered = false;
                    setTimeout(() => GameAPI.tapKey('s', 'KeyS', 83, 50), 150);
                }
                return;
            }

            stateLabel.textContent = 'สถานะ: 🔍 กำลังตรวจความพร้อมยา...';
            stateLabel.style.color = '#38bdf8';

            if (document.getElementById('chk-autobuy-pot')?.checked) {
                const hpSlot = document.getElementById('inp-pot-key')?.value || '1';
                const hpMin = parseInt(document.getElementById('inp-hp-min')?.value, 10) || 5;
                const mpSlot = document.getElementById('inp-mp-slot')?.value || '2';
                const mpMin = parseInt(document.getElementById('inp-mp-min')?.value, 10) || 5;

                const hpCur = GameAPI.getSlotCount(hpSlot);
                const mpCur = GameAPI.getSlotCount(mpSlot);

                if (hpCur < hpMin) {
                    runCampRoutine(`ตรวจความพร้อม: ยาแดงเหลือ ${hpCur} ขวด (ต่ำกว่า ${hpMin})`);
                    return;
                }
                if (mpCur < mpMin) {
                    runCampRoutine(`ตรวจความพร้อม: ยามานาเหลือ ${mpCur} ขวด (ต่ำกว่า ${mpMin})`);
                    return;
                }
            }

            stateLabel.textContent = 'สถานะ: กำลังทำงาน...';
            stateLabel.style.color = '#10b981';
            if (document.getElementById('chk-game-auto')?.checked && !gameAutoTriggered) {
                if (GameAPI.click('AUTO')) gameAutoTriggered = true;
            }
        }

        btnStart.addEventListener('click', () => setBotState(!isRunning));

        const controlBar = el('div', { className: 'nc-control-bar' }, [
            btnStart,
            el('div', { style: { textAlign: 'right', fontSize: '11px' } }, [statLabel, stateLabel])
        ]);

        const tabDefs = [
            { id: 'farm', icon: '⚔️', name: 'ฟาร์ม' },
            { id: 'camp', icon: '⛺', name: 'ค่าย/ยา' },
            { id: 'tg', icon: '📲', name: 'บอท' },
            { id: 'sys', icon: '⚙️', name: 'ตั้งค่า' }
        ];

        const tabsBar = el('div', { className: 'nc-tabs' });
        const body = el('div', { className: 'nc-body' });

        // แท็บ 1: ฟาร์ม
        const chkGameAuto = el('input', { type: 'checkbox', id: 'chk-game-auto', checked: 'checked' });
        const chkMeleeDash = el('input', { type: 'checkbox', id: 'chk-melee-dash' });
        const chkAntiStuck = el('input', { type: 'checkbox', id: 'chk-antistuck', checked: 'checked' });
        const chkAutoRevive = el('input', { type: 'checkbox', id: 'chk-autorevive', checked: 'checked' });
        const inpHpPct = el('input', { type: 'number', id: 'inp-hp-pct', className: 'nc-input', value: '60' });
        const inpPotKey = el('input', { type: 'number', id: 'inp-pot-key', className: 'nc-input', value: '1', min: '1', max: '8' });

        const paneFarm = el('div', { className: 'nc-pane active', id: 'pane-farm' }, [
            makeRow('ใช้ปุ่ม AUTO ของเกม (หลัก)', chkGameAuto),
            makeRow('⚔️ สายประชิด: Auto-Dash (3.2 วิ)', chkMeleeDash),
            makeRow('กันบอทค้าง (เดินหลบ+รีเซ็ต)', chkAntiStuck),
            makeRow('ฟื้นคืนชีพ & กันหลุด 3 นาที', chkAutoRevive),
            makeRow('ปั๊มยาเมื่อ HP (%) / ช่องยา', el('div', {}, [inpHpPct, ' ', inpPotKey]))
        ]);
    // === จบท่อนที่ 3/5 ===
    // === เริ่มท่อนที่ 4/5 ===
        // แท็บ 2: ค่าย/ยา
        const chkAutoCamp = el('input', { type: 'checkbox', id: 'chk-autocamp', checked: 'checked' });
        const inpWeightLimit = el('input', { type: 'number', id: 'inp-weight-limit', className: 'nc-input', value: '80' });
        const chkAutoDeposit = el('input', { type: 'checkbox', id: 'chk-autodeposit', checked: 'checked' });
        const chkAutoBuyPot = el('input', { type: 'checkbox', id: 'chk-autobuy-pot', checked: 'checked' });
        const inpHpPotMin = el('input', { type: 'number', id: 'inp-hp-min', className: 'nc-input', value: '5' });
        const inpHpPotBuy = el('input', { type: 'number', id: 'inp-hp-buy', className: 'nc-input', value: '50' });
        const inpMpPotSlot = el('input', { type: 'number', id: 'inp-mp-slot', className: 'nc-input', value: '2', min: '1', max: '8' });
        const inpMpPotMin = el('input', { type: 'number', id: 'inp-mp-min', className: 'nc-input', value: '5' });
        const inpMpPotBuy = el('input', { type: 'number', id: 'inp-mp-buy', className: 'nc-input', value: '50' });

        const paneCamp = el('div', { className: 'nc-pane', id: 'pane-camp' }, [
            makeRow('กลับค่ายเมื่อน้ำหนักเกิน (%)', el('div', {}, [chkAutoCamp, ' ', inpWeightLimit])),
            makeRow('เปิดคลัง & ฝากทั้งหมดออโต้', chkAutoDeposit),
            makeRow('🧪 เปิดระบบกลับค่ายซื้อยาออโต้', chkAutoBuyPot),
            makeRow('ยาแดง: ต่ำกว่า / ซื้อ (ขวด)', el('div', {}, [inpHpPotMin, ' / ', inpHpPotBuy])),
            makeRow('ยามานา: ช่อง / ต่ำกว่า / ซื้อ', el('div', {}, [inpMpPotSlot, ' ', inpMpPotMin, ' / ', inpMpPotBuy]))
        ]);

        // แท็บ 3: Telegram
        const inpTgToken = el('input', { type: 'password', className: 'nc-input nc-input-wide', value: localStorage.getItem('nc_tg_token') || '', placeholder: 'Bot Token...' });
        const inpTgChat = el('input', { type: 'text', className: 'nc-input nc-input-wide', value: localStorage.getItem('nc_tg_chat') || '', placeholder: 'Chat ID...' });
        const chkTgRemote = el('input', { type: 'checkbox', id: 'chk-tg-remote', checked: 'checked' });
        const TG_BASE = 'https://api.' + 'telegram.org/bot';

        function sendTelegram(text) {
            const token = inpTgToken.value.trim();
            const chatId = inpTgChat.value.trim();
            if (!token || !chatId) return;
            localStorage.setItem('nc_tg_token', token);
            localStorage.setItem('nc_tg_chat', chatId);
            GM_xmlhttpRequest({
                method: 'POST',
                url: `${TG_BASE}${token}/sendMessage`,
                headers: { 'Content-Type': 'application/json' },
                data: JSON.stringify({ chat_id: chatId, text })
            });
        }

        const btnTgTest = el('button', {
            className: 'nc-btn-act',
            text: 'บันทึก & ทดสอบ',
            onClick: () => {
                if (!inpTgToken.value.trim() || !inpTgChat.value.trim()) return alert('กรุณากรอก Token และ Chat ID');
                const st = GameAPI.getStats();
                sendTelegram(`🔥 NIGHTCAMP BOT v4.1 เชื่อมต่อแล้ว!\nตัวละคร: ${st.level}\nHP: ${st.hp.cur}/${st.hp.max} | น้ำหนัก: ${st.weightPct}%`);
                alert('✅ บันทึกและส่งข้อความเข้า Telegram แล้ว!');
            }
        });

        const paneTg = el('div', { className: 'nc-pane', id: 'pane-tg' }, [
            makeRow('Bot Token', inpTgToken),
            makeRow('Chat ID', inpTgChat),
            makeRow('รับคำสั่ง (/start /stop /camp)', chkTgRemote),
            el('div', { style: { textAlign: 'right' } }, [btnTgTest])
        ]);

        // แท็บ 4: ตั้งค่า
        const paneSys = el('div', { className: 'nc-pane', id: 'pane-sys' }, [
            makeRow('รูปแบบหน้าต่าง', el('button', { className: 'nc-btn-act', text: 'สลับ HUD ใหม่/คลาสสิก', onClick: toggleTheme })),
            makeRow('โหมด Ultra-Eco', el('input', { type: 'checkbox', id: 'sys-eco', onChange: toggleEco })),
            makeRow('เวอร์ชันสคริปต์', el('span', { style: { color: '#10b981' }, text: 'v4.1 Pre-Flight Edition' }))
        ]);

        [paneFarm, paneCamp, paneTg, paneSys].forEach(p => body.appendChild(p));

        tabDefs.forEach((t, idx) => {
            const tabEl = el('div', { className: 'nc-tab' + (idx === 0 ? ' active' : '') }, [t.icon, el('br'), t.name]);
            tabEl.addEventListener('click', () => {
                tabsBar.querySelectorAll('.nc-tab').forEach(x => x.classList.remove('active'));
                body.querySelectorAll('.nc-pane').forEach(x => x.classList.remove('active'));
                tabEl.classList.add('active');
                document.getElementById('pane-' + t.id).classList.add('active');
            });
            tabsBar.appendChild(tabEl);
        });

        const footer = el('div', { className: 'nc-footer' }, [
            el('button', { text: '🎒 เปิดกระเป๋า', onClick: () => GameAPI.click('กระเป๋า') }),
            el('button', { text: '📦 เปิดคลัง', onClick: () => GameAPI.click('คลัง') }),
            el('button', { text: '🏠 กลับค่ายด่วน', onClick: () => runCampRoutine('สั่งกลับค่ายด่วน') })
        ]);

        panel.append(miniIcon, header, controlBar, tabsBar, body, footer);
        root.appendChild(panel);
    // === จบท่อนที่ 4/5 ===
    // === เริ่มท่อนที่ 5/5 (v4.1 จบสมบูรณ์) ===
        let isInCampRoutine = false;
        function runCampRoutine(reason = 'น้ำหนักกระเป๋าเต็ม') {
            if (isInCampRoutine) return;
            isInCampRoutine = true;
            stateLabel.textContent = `สถานะ: 🏠 กลับค่าย (${reason})`;
            sendTelegram(`🏠 แจ้งเตือน: ${reason} กำลังกลับค่ายจัดการของและซื้อยา...`);

            if (gameAutoTriggered) {
                GameAPI.click('AUTO');
                gameAutoTriggered = false;
            }
            GameAPI.click('กลับค่าย');

            setTimeout(() => {
                if (chkAutoDeposit.checked) {
                    GameAPI.click('คลัง');
                    setTimeout(() => GameAPI.click('ฝากทั้งหมด'), 1200);
                }
            }, 4500);

            setTimeout(() => {
                if (chkAutoBuyPot.checked) {
                    stateLabel.textContent = 'สถานะ: 🧪 กำลังซื้อยาที่หมอโจวี่...';
                    GameAPI.click('หมอโจวี่', false) || GameAPI.click('ร้านค้า', false);

                    const hpCur = GameAPI.getSlotCount(inpPotKey.value || '1');
                    const hpMin = parseInt(inpHpPotMin.value, 10) || 5;
                    const hpBuy = parseInt(inpHpPotBuy.value, 10) || 50;

                    const mpCur = GameAPI.getSlotCount(inpMpPotSlot.value || '2');
                    const mpMin = parseInt(inpMpPotMin.value, 10) || 5;
                    const mpBuy = parseInt(inpMpPotBuy.value, 10) || 50;

                    setTimeout(() => {
                        if (hpCur < hpMin) GameAPI.buyItemInShop('ยาฟื้น', hpBuy) || GameAPI.buyItemInShop('ยาแดง', hpBuy);
                    }, 1500);

                    setTimeout(() => {
                        if (mpCur < mpMin) GameAPI.buyItemInShop('มานา', mpBuy);
                    }, 3500);

                    setTimeout(() => {
                        stateLabel.textContent = 'สถานะ: ✅ จัดการของ & ซื้อยาเสร็จสิ้น';
                        sendTelegram('✅ ฝากคลังและซื้อยาเรียบร้อยแล้ว!');
                        isInCampRoutine = false;
                    }, 5500);
                } else {
                    isInCampRoutine = false;
                }
            }, 7500);
        }

        let lastSnapshot = '';
        let stuckSeconds = 0;
        let deathNotified = false;
        let lastDashTime = 0;
        const moveKeys = [['w', 'KeyW', 87], ['a', 'KeyA', 65], ['s', 'KeyS', 83], ['d', 'KeyD', 68]];

        setInterval(() => {
            const st = GameAPI.getStats();
            const hpPotCount = GameAPI.getSlotCount(inpPotKey.value || '1');
            const mpPotCount = GameAPI.getSlotCount(inpMpPotSlot.value || '2');
            statLabel.textContent = `${st.level.split('•')[0]} | HP ${st.hp.pct}% | 🎒${st.weightPct}%`;

            if (chkAutoRevive.checked && GameAPI.findEl('เข้าเองเมื่อไม่แตะจอ 3 นาที', false)) {
                GameAPI.click('เข้าเกม', false) || GameAPI.click('ยอมรับ', false);
            }

            if (!isRunning || isInCampRoutine) return;

            const deadPopup = GameAPI.findEl('กลับค่ายด่วนเพื่อแก้ไข', false) || GameAPI.findEl('กลับค่าย (', false);
            if ((st.hp.cur === 0 && st.hp.max > 0) || deadPopup) {
                stateLabel.textContent = 'สถานะ: 💀 ตัวตาย! กำลังฟื้นคืนชีพ...';
                if (!deathNotified) {
                    sendTelegram(`💀 แจ้งเตือน: ตัวละครตาย! (${st.level}) กำลังกดฟื้นคืนชีพ...`);
                    deathNotified = true;
                }
                if (chkAutoRevive.checked) {
                    GameAPI.click('กลับค่ายด่วนเพื่อแก้ไข', false) || GameAPI.click('กลับค่าย', false);
                    gameAutoTriggered = false;
                }
                return;
            } else {
                deathNotified = false;
            }

            const maxW = parseInt(inpWeightLimit.value, 10) || 80;
            if (chkAutoCamp.checked && st.weightPct >= maxW && st.weightPct > 0) {
                runCampRoutine(`น้ำหนักเกิน ${st.weightPct}%`);
                return;
            }

            if (chkAutoBuyPot.checked) {
                const hpMin = parseInt(inpHpPotMin.value, 10) || 5;
                const mpMin = parseInt(inpMpPotMin.value, 10) || 5;
                if (hpPotCount < hpMin) {
                    runCampRoutine(`ยาแดงเหลือ ${hpPotCount} ขวด`);
                    return;
                }
                if (mpPotCount < mpMin) {
                    runCampRoutine(`ยามานาเหลือ ${mpPotCount} ขวด`);
                    return;
                }
            }

            const minHp = parseInt(inpHpPct.value, 10) || 60;
            if (st.hp.pct < minHp) {
                const keyNum = inpPotKey.value || '1';
                GameAPI.tapKey(keyNum, 'Digit' + keyNum, 48 + parseInt(keyNum, 10));
                stateLabel.textContent = `สถานะ: ปั๊มยาช่อง [${keyNum}]`;
                return;
            }

            const curSnapshot = `${st.hp.cur}-${st.sp.cur}-${st.weightPct}`;
            if (curSnapshot === lastSnapshot) {
                stuckSeconds += 1.5;
                if (chkAntiStuck.checked && stuckSeconds >= 35) {
                    stateLabel.textContent = 'สถานะ: 🔄 แก้ค้าง (Anti-Stuck)...';
                    const dir = moveKeys[Math.floor(Math.random() * moveKeys.length)];
                    GameAPI.tapKey(dir[0], dir[1], dir[2], 600);
                    setTimeout(() => { GameAPI.click('AUTO'); }, 800);
                    stuckSeconds = 0;
                    return;
                }
            } else {
                lastSnapshot = curSnapshot;
                stuckSeconds = 0;
            }

            if (chkMeleeDash.checked && Date.now() - lastDashTime >= 3200) {
                GameAPI.tapKey('Shift', 'ShiftLeft', 16, 60);
                lastDashTime = Date.now();
            }

            if (chkGameAuto.checked && !gameAutoTriggered) {
                if (GameAPI.click('AUTO')) gameAutoTriggered = true;
            }
            stateLabel.textContent = 'สถานะ: ⚔️ กำลังฟาร์มอัตโนมัติ';
        }, 1500);

        let lastUpdateId = 0;
        setInterval(() => {
            if (!chkTgRemote.checked) return;
            const token = inpTgToken.value.trim();
            const chatId = inpTgChat.value.trim();
            if (!token || !chatId) return;

            GM_xmlhttpRequest({
                method: 'GET',
                url: `${TG_BASE}${token}/getUpdates?offset=${lastUpdateId + 1}&timeout=1`,
                onload: (res) => {
                    try {
                        const data = JSON.parse(res.responseText);
                        if (!data.ok || !data.result.length) return;
                        data.result.forEach(item => {
                            lastUpdateId = item.update_id;
                            const msg = item.message;
                            if (!msg || String(msg.chat.id) !== chatId || !msg.text) return;
                            const cmd = msg.text.trim().toLowerCase();
                            if (cmd === '/start' || cmd === 'start') {
                                setBotState(true);
                                sendTelegram('▶️ สั่งเริ่มทำงานบอทแล้ว!');
                            } else if (cmd === '/stop' || cmd === 'stop') {
                                setBotState(false);
                                sendTelegram('⏹ สั่งหยุดทำงานบอทแล้ว!');
                            } else if (cmd === '/camp' || cmd === 'camp') {
                                runCampRoutine('สั่งกลับค่ายผ่าน Telegram');
                            } else if (cmd === '/status' || cmd === 'status') {
                                const st = GameAPI.getStats();
                                sendTelegram(`📊 สถานะ:\nบอท: ${isRunning ? 'กำลังทำงาน' : 'หยุด'}\nตัวละคร: ${st.level}\nHP: ${st.hp.cur}/${st.hp.max} (${st.hp.pct}%)\nน้ำหนัก: ${st.weightText}`);
                            } else if (cmd === '/menu' || cmd === 'menu') {
                                sendTelegram('📋 คำสั่ง:\n/start - เริ่มฟาร์ม\n/stop - หยุดฟาร์ม\n/camp - กลับค่าย\n/status - เช็กสถานะ');
                            }
                        });
                    } catch (e) {}
                }
            });
        }, 4000);

        let dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
        const startDrag = (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
            if (!panel.classList.contains('minimized') && !e.target.closest('.nc-header')) return;
            dragging = true; moved = false;
            sx = e.touches ? e.touches[0].clientX : e.clientX;
            sy = e.touches ? e.touches[0].clientY : e.clientY;
            const rect = panel.getBoundingClientRect();
            ox = rect.left; oy = rect.top;
            e.stopPropagation();
        };
        const moveDrag = (e) => {
            if (!dragging) return;
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            if (Math.abs(cx - sx) > 4 || Math.abs(cy - sy) > 4) moved = true;
            if (moved) {
                panel.style.left = Math.max(0, Math.min(window.innerWidth - panel.offsetWidth, ox + (cx - sx))) + 'px';
                panel.style.top = Math.max(0, Math.min(window.innerHeight - panel.offsetHeight, oy + (cy - sy))) + 'px';
                panel.style.right = 'auto';
                e.preventDefault(); e.stopPropagation();
            }
        };
        const endDrag = () => {
            if (!dragging) return;
            dragging = false;
            if (!moved && panel.classList.contains('minimized')) panel.classList.remove('minimized');
        };

        panel.addEventListener('mousedown', startDrag, true);
        window.addEventListener('mousemove', moveDrag, true);
        window.addEventListener('mouseup', endDrag, true);
        panel.addEventListener('touchstart', startDrag, { passive: false, capture: true });
        window.addEventListener('touchmove', moveDrag, { passive: false, capture: true });
        window.addEventListener('touchend', endDrag, true);
    }

    const waitGameReady = setInterval(() => {
        if (document.querySelector('.cs-lv') && document.querySelector('canvas')) {
            clearInterval(waitGameReady);
            setTimeout(launchBotHUD, 2000);
        }
    }, 500);
})();

