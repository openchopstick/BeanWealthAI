(function () {
  'use strict';

  // ── Scroll Reveal ──
  const revealObs = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

  // ── Stat Counter ──
  const statEls = document.querySelectorAll('.stat-value[data-count]');
  let statsRan = false;
  function animateStats() {
    if (statsRan) return; statsRan = true;
    statEls.forEach((el) => {
      const t = +el.dataset.count, p = el.dataset.prefix || '', s = el.dataset.suffix || '', f = el.dataset.format;
      const dur = 2000, st = performance.now();
      function tick(now) {
        const pr = Math.min((now - st) / dur, 1), e = 1 - Math.pow(1 - pr, 3), c = Math.round(e * t);
        el.textContent = f === 'abbr' ? p + (c / 1e6).toFixed(0) + 'M' : p + c + s;
        if (pr < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
  const statsObs = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) animateStats(); }); }, { threshold: 0.3 });
  statEls.forEach((el) => statsObs.observe(el));

  // ── Chart ──
  let donut = null;
  const COLORS = ['#f7931a','#627eea','#0071e3','#a3aaae','#34c759','#ff9500','#5856d6','#ff2d55'];
  let colorIdx = 0;
  function makeDonut(labels, data, colors) {
    const ctx = document.getElementById('donut-chart');
    if (!ctx) return;
    if (donut) { donut.data.labels = labels; donut.data.datasets[0].data = data; donut.data.datasets[0].backgroundColor = colors; donut.update('active'); return; }
    donut = new Chart(ctx, { type:'doughnut', data:{ labels, datasets:[{ data, backgroundColor:colors, borderWidth:0, hoverOffset:6 }] }, options:{ responsive:true, cutout:'68%', animation:{ duration:1200, easing:'easeOutQuart' }, plugins:{ legend:{display:false}, tooltip:{ backgroundColor:'#1d1d1f', titleFont:{family:'-apple-system,sans-serif',size:12,weight:'500'}, bodyFont:{family:'-apple-system,sans-serif',size:11}, cornerRadius:10, padding:10 } } } });
  }

  // ── DOM Refs ──
  const $ = (id) => document.getElementById(id);
  const chatEl = $('demo-chat'), inputText = $('demo-input-text');
  const rhScreen = $('rh-screen'), rhHeader = $('rh-header'), rhBody = $('rh-body'), rhFooter = $('rh-footer');
  const phoneAppName = $('phone-app-name');
  const phoneAction = $('demo-phone-action'), inputArea = $('demo-input-area');
  const dashPlaceholder = $('dash-placeholder'), dashContent = $('dash-content');
  const dashTotal = $('dash-total'), dashRisk = $('dash-risk'), dashAlloc = $('dash-allocations');
  const dashBeforeAfter = $('dash-before-after'), dashSuccess = $('dash-success');
  const clickCounter = $('click-counter'), clickCountNum = $('click-count-num');
  const dashTitle = $('dash-title'), dashboard = $('demo-dashboard');
  const tabTraditional = $('tab-traditional'), tabAI = $('tab-ai');
  let tapCount = 0;
  let activeTab = 'traditional';

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function scrollChat() { chatEl.scrollTop = chatEl.scrollHeight; }

  function addBubble(txt, type) {
    const d = document.createElement('div');
    d.className = 'chat-bubble ' + type;
    d.textContent = txt;
    chatEl.appendChild(d); scrollChat();
    return d;
  }

  function addSwitchIndicator(txt) {
    const d = document.createElement('div');
    d.className = 'app-switch-indicator';
    d.textContent = txt;
    chatEl.appendChild(d); scrollChat();
  }

  function addTyping() {
    const d = document.createElement('div');
    d.className = 'typing-indicator'; d.id = 'typing';
    d.innerHTML = '<span></span><span></span><span></span>';
    chatEl.appendChild(d); scrollChat();
  }
  function removeTyping() { const e = $('typing'); if (e) e.remove(); }

  async function typeAI(txt) {
    addTyping(); await wait(1000); removeTyping();
    const b = addBubble('', 'ai');
    for (let i = 0; i < txt.length; i++) {
      b.textContent += txt[i]; scrollChat(); await wait(10 + Math.random() * 15);
    }
    scrollChat();
  }

  function addActionButton(label, onClick) {
    inputArea.innerHTML = '';
    const btn = document.createElement('button');
    btn.className = 'quick-reply-chip';
    btn.style.cssText = 'padding:10px 20px;font-size:14px;cursor:pointer;border-color:rgba(255,255,255,0.3);';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    inputArea.appendChild(btn);
  }

  function showRh() { chatEl.style.display='none'; rhScreen.style.display='flex'; phoneAppName.textContent='Trading App'; }
  function showChat() { chatEl.style.display='flex'; rhScreen.style.display='none'; phoneAppName.textContent='BeanWealth AI'; }

  function allocs(items, colors) {
    dashAlloc.innerHTML = '';
    const c = colors || COLORS;
    // Use 2-column grid for 5+ items
    dashAlloc.classList.toggle('multi-col', items.length >= 5);
    items.forEach((it, i) => {
      const d = document.createElement('div'); d.className = 'demo-dash-alloc-item';
      d.innerHTML = '<span class="demo-dash-alloc-name"><span class="alloc-dot" style="background:'+c[i % c.length]+'"></span>'+it.name+'</span><span class="demo-dash-alloc-val">'+it.val+'</span>';
      dashAlloc.appendChild(d);
    });
  }

  function tap() { tapCount++; clickCountNum.textContent = tapCount; }

  function showBeforeAfter(before, after) {
    dashContent.style.display = 'none';
    dashBeforeAfter.style.display = 'block';
    let html = '<div class="ba-container"><div class="ba-column before"><h4>Before</h4>';
    before.forEach((it) => { html += '<div class="ba-item"><span class="ba-item-name">'+it.name+'</span><span class="ba-item-val">'+it.val+'</span></div>'; });
    html += '</div><div class="ba-column after"><h4>After</h4>';
    after.forEach((it) => {
      const cls = it.change === 'up' ? 'increased' : (it.change === 'down' ? 'decreased' : '');
      html += '<div class="ba-item '+cls+'"><span class="ba-item-name">'+it.name+'</span><span class="ba-item-val">'+it.val+'</span></div>';
    });
    html += '</div></div>';
    dashBeforeAfter.innerHTML = html;
  }

  function resetDemo() {
    chatEl.innerHTML = ''; tapCount = 0; clickCountNum.textContent = '0';
    dashPlaceholder.style.display = ''; dashContent.style.display = 'none';
    dashSuccess.style.display = 'none'; dashBeforeAfter.style.display = 'none';
    phoneAction.style.display = 'none'; inputArea.style.display = 'flex';
    inputArea.innerHTML = '<div class="demo-phone-input-field" id="demo-input-text">Message BeanWealth...</div>';
    dashRisk.className = 'demo-dash-risk high'; dashRisk.innerHTML = '<span class="dot"></span> High';
    dashAlloc.innerHTML = ''; clickCounter.style.display = 'none';
    if (donut) { donut.destroy(); donut = null; }
    showChat();
  }

  // ═══════════════════════════════════════════
  // TRADITIONAL WAY DEMO
  // ═══════════════════════════════════════════
  async function startTraditional() {
    resetDemo();
    activeTab = 'traditional';
    dashTitle.textContent = 'Traditional Broker';
    dashboard.style.display = 'flex';
    dashPlaceholder.style.display = 'none';
    dashContent.style.display = 'flex'; dashContent.style.flexDirection = 'column';
    dashTotal.textContent = '$150,000,000';
    dashRisk.className = 'demo-dash-risk high';
    dashRisk.innerHTML = '<span class="dot"></span> High';
    makeDonut(['AAPL','Tech ETF'], [62,38], ['#ff3b30','#0071e3']);
    allocs([{name:'AAPL',val:'$93M (62%)'},{name:'Tech ETF',val:'$57M (38%)'}]);
    clickCounter.style.display = 'block';

    // AI gives advice
    await typeAI('Your portfolio is 62% concentrated in AAPL. Consider selling 50% and buying GOOGL and Samsung to diversify.');

    // Show "Switch to Trading App" button
    addActionButton('Switch to Trading App', async function() {
      tap();
      addSwitchIndicator('Switching to Trading App...');
      await wait(300);
      startRobinhoodFlow();
    });
  }

  // Helper: wait for button click
  function waitClick(id) {
    return new Promise(function(resolve) {
      var el = $(id);
      if (!el) return resolve();
      el.addEventListener('click', function handler() {
        el.removeEventListener('click', handler);
        resolve();
      });
    });
  }

  // Helper: show a trading app screen step
  function rhStep(headerHTML, bodyHTML, footerHTML) {
    rhHeader.innerHTML = headerHTML;
    rhBody.innerHTML = bodyHTML;
    rhFooter.innerHTML = footerHTML;
  }

  async function startRobinhoodFlow() {
    showRh();

    // ── STEP 1: Sell AAPL ──
    rhStep(
      '<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:20px;font-weight:700;">Markets</span><span style="font-size:12px;color:#86868b;">Portfolio</span></div>',
      '<div class="ta-portfolio-bar"><span class="ta-port-label">Portfolio Value</span><span class="ta-port-value">$150,000,000</span><span class="ta-port-change positive">+$1,240,000 (+0.83%)</span></div><div class="ta-watchlist"><div class="ta-watchlist-item"><div class="ta-wl-left"><span class="ta-wl-symbol">AAPL</span><span class="ta-wl-name">Apple Inc.</span></div><div class="ta-wl-right"><span class="ta-wl-price">$289.60</span><span class="ta-wl-pct negative">-1.2%</span></div></div></div>',
      '<button class="rh-btn rh-btn-sell" id="rh-next" style="background:#ff3b30;color:white;">Sell AAPL</button>'
    );
    await waitClick('rh-next'); tap();

    // AAPL stock detail → sell
    rhStep(
      '<button style="background:none;border:none;color:var(--apple-blue);font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;padding:0;">&#8249; Back</button>',
      '<div class="ta-stock-detail"><div class="ta-stock-symbol">AAPL</div><div class="ta-stock-company">Apple Inc.</div><div class="ta-stock-price">$289.60</div><div class="ta-stock-change negative">-$3.51 (-1.20%) today</div><div class="ta-stock-chart-bar"><div class="ta-chart-segment" style="width:55%;background:#ff3b30;"></div><div class="ta-chart-segment" style="width:30%;background:#ff9500;"></div><div class="ta-chart-segment" style="width:15%;background:#34c759;"></div></div><div class="ta-stock-stats"><div class="ta-stat-item"><span class="ta-stat-label">Open</span><span class="ta-stat-val">$293.11</span></div><div class="ta-stat-item"><span class="ta-stat-label">High</span><span class="ta-stat-val">$294.82</span></div><div class="ta-stat-item"><span class="ta-stat-label">Low</span><span class="ta-stat-val">$288.40</span></div><div class="ta-stat-item"><span class="ta-stat-label">Vol</span><span class="ta-stat-val">32.1M</span></div></div></div>',
      '<button class="rh-btn rh-btn-sell" id="rh-next" style="flex:1;background:#ff3b30;color:white;">Sell</button><button class="rh-btn rh-btn-buy" style="flex:1;">Buy</button>'
    );
    await waitClick('rh-next'); tap();

    // Sell form
    rhStep(
      '<button style="background:none;border:none;color:var(--apple-blue);font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;padding:0;">&#8249; Back</button><span style="font-size:17px;font-weight:600;position:absolute;left:50%;transform:translateX(-50%);">Sell AAPL</span>',
      '<div class="ta-buy-form"><div class="ta-buy-row"><span class="ta-buy-label">Order Type</span><span class="ta-buy-val">Market</span></div><div class="ta-buy-row"><span class="ta-buy-label">Shares</span><span class="ta-buy-val" style="font-weight:700;font-size:18px;">160,700</span></div><div class="ta-buy-divider"></div><div class="ta-buy-row"><span class="ta-buy-label">Price per share</span><span class="ta-buy-val">$289.60</span></div><div class="ta-buy-row"><span class="ta-buy-label">Estimated total</span><span class="ta-buy-val" style="font-weight:600;">$46,530,720</span></div></div>',
      '<button class="rh-btn rh-btn-sell" id="rh-next" style="background:#ff3b30;color:white;">Review Order</button>'
    );
    await waitClick('rh-next'); tap();

    // Review sell
    rhStep(
      '<span style="font-size:17px;font-weight:600;">Review Order</span>',
      '<div class="ta-order-review"><div class="ta-review-badge" style="background:rgba(255,59,48,0.1);color:#ff3b30;">Market Order</div><div class="ta-review-item"><span>Action</span><span style="color:#ff3b30;font-weight:600;">Sell</span></div><div class="ta-review-item"><span>Symbol</span><span style="font-weight:600;">AAPL</span></div><div class="ta-review-item"><span>Shares</span><span style="font-weight:600;">160,700</span></div><div class="ta-review-item"><span>Est. Total</span><span style="font-weight:600;">$46,530,720</span></div><div class="ta-review-divider"></div><div class="ta-review-item"><span>Commission</span><span>$0.00</span></div></div>',
      '<button class="rh-btn rh-btn-sell" id="rh-next" style="background:#ff3b30;color:white;">Submit Order</button>'
    );
    await waitClick('rh-next'); tap();

    // Sell confirmed — update chart
    rhStep(
      '<span style="font-size:17px;font-weight:600;">Order Confirmed</span>',
      '<div class="ta-confirm"><div class="ta-confirm-icon" style="background:rgba(255,59,48,0.1);"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ff3b30" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></div><div style="font-size:16px;font-weight:600;color:#ff3b30;margin-top:12px;">Sell Order Submitted</div><div style="font-size:13px;color:#86868b;margin-top:6px;">Sell 160,700 shares AAPL at market</div><div style="font-size:12px;color:#86868b;margin-top:4px;">Order ID: ORD-2026-48291</div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Next: Buy GOOGL</button>'
    );
    // Update dashboard chart after AAPL sell
    makeDonut(['AAPL','Tech ETF','Cash'], [31,38,31], ['#ff3b30','#0071e3','#34c759']);
    allocs([{name:'AAPL',val:'$46.5M (31%)'},{name:'Tech ETF',val:'$57M (38%)'},{name:'Cash',val:'$46.5M (31%)'}]);
    dashTotal.textContent = '$150,000,000';

    await waitClick('rh-next'); tap();

    // ── STEP 2: Buy GOOGL ──
    rhStep(
      '<button style="background:none;border:none;color:var(--apple-blue);font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;padding:0;">&#8249; Back</button>',
      '<div class="ta-stock-detail"><div class="ta-stock-symbol">GOOGL</div><div class="ta-stock-company">Alphabet Inc.</div><div class="ta-stock-price">$362.50</div><div class="ta-stock-change positive">+$4.35 (+1.20%) today</div><div class="ta-stock-chart-bar"><div class="ta-chart-segment" style="width:60%;background:#34c759;"></div><div class="ta-chart-segment" style="width:25%;background:#ff9500;"></div><div class="ta-chart-segment" style="width:15%;background:#ff3b30;"></div></div><div class="ta-stock-stats"><div class="ta-stat-item"><span class="ta-stat-label">Open</span><span class="ta-stat-val">$358.15</span></div><div class="ta-stat-item"><span class="ta-stat-label">High</span><span class="ta-stat-val">$364.82</span></div><div class="ta-stat-item"><span class="ta-stat-label">Low</span><span class="ta-stat-val">$357.40</span></div><div class="ta-stat-item"><span class="ta-stat-label">Vol</span><span class="ta-stat-val">18.7M</span></div></div></div>',
      '<button class="rh-btn rh-btn-sell" style="flex:1;background:#ff3b30;color:white;">Sell</button><button class="rh-btn rh-btn-buy" id="rh-next" style="flex:1;">Buy</button>'
    );
    await waitClick('rh-next'); tap();

    // Buy GOOGL form
    rhStep(
      '<button style="background:none;border:none;color:var(--apple-blue);font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;padding:0;">&#8249; Back</button><span style="font-size:17px;font-weight:600;position:absolute;left:50%;transform:translateX(-50%);">Buy GOOGL</span>',
      '<div class="ta-buy-form"><div class="ta-buy-row"><span class="ta-buy-label">Order Type</span><span class="ta-buy-val">Market</span></div><div class="ta-buy-row"><span class="ta-buy-label">Shares</span><span class="ta-buy-val" style="font-weight:700;font-size:18px;">41,095</span></div><div class="ta-buy-divider"></div><div class="ta-buy-row"><span class="ta-buy-label">Price per share</span><span class="ta-buy-val">$362.50</span></div><div class="ta-buy-row"><span class="ta-buy-label">Estimated total</span><span class="ta-buy-val" style="font-weight:600;">$14,896,937</span></div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Review Order</button>'
    );
    await waitClick('rh-next'); tap();

    // Review GOOGL buy
    rhStep(
      '<span style="font-size:17px;font-weight:600;">Review Order</span>',
      '<div class="ta-order-review"><div class="ta-review-badge">Market Order</div><div class="ta-review-item"><span>Action</span><span style="color:#34c759;font-weight:600;">Buy</span></div><div class="ta-review-item"><span>Symbol</span><span style="font-weight:600;">GOOGL</span></div><div class="ta-review-item"><span>Shares</span><span style="font-weight:600;">41,095</span></div><div class="ta-review-item"><span>Est. Total</span><span style="font-weight:600;">$14,896,937</span></div><div class="ta-review-divider"></div><div class="ta-review-item"><span>Commission</span><span>$0.00</span></div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Submit Order</button>'
    );
    await waitClick('rh-next'); tap();

    // GOOGL confirmed — update chart
    rhStep(
      '<span style="font-size:17px;font-weight:600;">Order Confirmed</span>',
      '<div class="ta-confirm"><div class="ta-confirm-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34c759" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></div><div style="font-size:16px;font-weight:600;color:#34c759;margin-top:12px;">Buy Order Submitted</div><div style="font-size:13px;color:#86868b;margin-top:6px;">Buy 41,095 shares GOOGL at market</div><div style="font-size:12px;color:#86868b;margin-top:4px;">Order ID: ORD-2026-48292</div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Next: Buy Samsung</button>'
    );
    // Update dashboard chart after GOOGL buy
    makeDonut(['AAPL','Tech ETF','GOOGL','Cash'], [31,38,10,21], ['#ff3b30','#0071e3','#34c759','#a3aaae']);
    allocs([{name:'AAPL',val:'$46.5M (31%)'},{name:'Tech ETF',val:'$57M (38%)'},{name:'GOOGL',val:'$14.9M (10%)'},{name:'Cash',val:'$31.6M (21%)'}]);
    dashTotal.textContent = '$150,000,000';

    await waitClick('rh-next'); tap();

    // ── STEP 3: Buy Samsung ──
    rhStep(
      '<button style="background:none;border:none;color:var(--apple-blue);font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;padding:0;">&#8249; Back</button>',
      '<div class="ta-stock-detail"><div class="ta-stock-symbol">005930.KS</div><div class="ta-stock-company">Samsung Electronics</div><div class="ta-stock-price">₩302,500</div><div class="ta-stock-change positive">₩+1,800 (+0.60%) today</div><div class="ta-stock-stats"><div class="ta-stat-item"><span class="ta-stat-label">Open</span><span class="ta-stat-val">₩300,700</span></div><div class="ta-stat-item"><span class="ta-stat-label">High</span><span class="ta-stat-val">₩303,400</span></div><div class="ta-stat-item"><span class="ta-stat-label">Low</span><span class="ta-stat-val">₩299,800</span></div><div class="ta-stat-item"><span class="ta-stat-label">Vol</span><span class="ta-stat-val">12.4M</span></div></div></div>',
      '<button class="rh-btn rh-btn-sell" style="flex:1;background:#ff3b30;color:white;">Sell</button><button class="rh-btn rh-btn-buy" id="rh-next" style="flex:1;">Buy</button>'
    );
    await waitClick('rh-next'); tap();

    // Buy Samsung form
    rhStep(
      '<button style="background:none;border:none;color:var(--apple-blue);font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;padding:0;">&#8249; Back</button><span style="font-size:17px;font-weight:600;position:absolute;left:50%;transform:translateX(-50%);">Buy Samsung</span>',
      '<div class="ta-buy-form"><div class="ta-buy-row"><span class="ta-buy-label">Order Type</span><span class="ta-buy-val">Market</span></div><div class="ta-buy-row"><span class="ta-buy-label">Shares</span><span class="ta-buy-val" style="font-weight:700;font-size:18px;">70,578</span></div><div class="ta-buy-divider"></div><div class="ta-buy-row"><span class="ta-buy-label">Price per share</span><span class="ta-buy-val">₩302,500</span></div><div class="ta-buy-row"><span class="ta-buy-label">Estimated total</span><span class="ta-buy-val" style="font-weight:600;">₩21,350,025,000 (~$15.5M)</span></div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Review Order</button>'
    );
    await waitClick('rh-next'); tap();

    // Review Samsung buy
    rhStep(
      '<span style="font-size:17px;font-weight:600;">Review Order</span>',
      '<div class="ta-order-review"><div class="ta-review-badge">Market Order</div><div class="ta-review-item"><span>Action</span><span style="color:#34c759;font-weight:600;">Buy</span></div><div class="ta-review-item"><span>Symbol</span><span style="font-weight:600;">005930.KS</span></div><div class="ta-review-item"><span>Shares</span><span style="font-weight:600;">70,578</span></div><div class="ta-review-item"><span>Est. Total</span><span style="font-weight:600;">~$15.5M</span></div><div class="ta-review-divider"></div><div class="ta-review-item"><span>Commission</span><span>$0.00</span></div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Submit Order</button>'
    );
    await waitClick('rh-next'); tap();

    // Samsung confirmed — update chart
    rhStep(
      '<span style="font-size:17px;font-weight:600;">Order Confirmed</span>',
      '<div class="ta-confirm"><div class="ta-confirm-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34c759" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></div><div style="font-size:16px;font-weight:600;color:#34c759;margin-top:12px;">Buy Order Submitted</div><div style="font-size:13px;color:#86868b;margin-top:6px;">Buy 70,578 shares Samsung at market</div><div style="font-size:12px;color:#86868b;margin-top:4px;">Order ID: ORD-2026-48293</div></div>',
      '<button class="rh-btn rh-btn-buy" id="rh-next">Switch back to AI</button>'
    );
    // Update dashboard chart after Samsung buy — final state
    makeDonut(['AAPL','Tech ETF','GOOGL','Samsung','Cash'], [31,38,10,10,11], ['#ff3b30','#0071e3','#34c759','#ff9500','#a3aaae']);
    allocs([{name:'AAPL',val:'$46.5M (31%)'},{name:'Tech ETF',val:'$57M (38%)'},{name:'GOOGL',val:'$14.9M (10%)'},{name:'Samsung',val:'$15.5M (10%)'},{name:'Cash',val:'$16.1M (11%)'}]);
    dashTotal.textContent = '$150,000,000';

    await waitClick('rh-next'); tap();
    addSwitchIndicator('Switching back to AI...');
    showChat();
    await wait(400);
    addBubble('[Screenshot of Trading App portfolio]', 'user');
    tap();
    await typeAI('I can see 3 orders went through. But your portfolio is still 31% AAPL and you have 11% uninvested cash. To properly diversify, you need to sell more AAPL and buy bonds, ETFs, and more stocks. That\'s at least 5 more round trips.');
    addBubble(tapCount + ' taps so far... and you\'re still not diversified.', 'ai');
    addActionButton('Start over', function() { startTraditional(); });
  }

  // ═══════════════════════════════════════════
  // AI x RWA WAY DEMO
  // ═══════════════════════════════════════════
  async function startAI() {
    resetDemo();
    activeTab = 'ai';
    dashTitle.textContent = 'BeanWealth Portfolio';
    dashboard.style.display = 'flex';
    dashPlaceholder.style.display = '';
    dashPlaceholder.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#86868b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span style="font-size:15px;color:#86868b;font-weight:500;">Connect wallet to view portfolio</span></div>';
    dashContent.style.display = 'none';
    clickCounter.style.display = 'none';

    await typeAI('Hello. I\'m BeanWealth AI. I can analyze and rebalance your portfolio in one conversation.');
    addActionButton('Connect wallet 0x04243435', async function() {
      inputArea.innerHTML = '<div class="demo-phone-input-field">Connecting wallet...</div>';
      await wait(1000);
      // Show dashboard
      dashPlaceholder.style.display = 'none';
      dashContent.style.display = 'flex'; dashContent.style.flexDirection = 'column';
      dashTotal.textContent = '$150,000,000';
      makeDonut(['BTC','ETH'], [80,20], ['#f7931a','#627eea']);
      allocs([{name:'BTC',val:'$120M (80%)'},{name:'ETH',val:'$30M (20%)'}]);
      await typeAI('Connected. Your total assets are $150,000,000 in BTC and ETH. Risk level is High. Would you like me to rebalance?');
      addActionButton('Rebalance to lower risk', async function() {
        inputArea.innerHTML = '<div class="demo-phone-input-field">Analyzing...</div>';
        addTyping(); await wait(1500);
        removeTyping();
        await typeAI('New allocation: 8 assets including tokenized S&P 500, stocks, and bonds. Risk drops to Moderate. Expected yield: 9.2% APY.');

        // Show before/after in dashboard FIRST (before signing)
        showBeforeAfter(
          [{name:'BTC',val:'80%'},{name:'ETH',val:'20%'}],
          [{name:'BTC',val:'20%',change:'down'},{name:'ETH',val:'10%',change:'down'},{name:'sSPY',val:'20%',change:'up'},{name:'tAAPL',val:'10%',change:'up'},{name:'tNVDA',val:'10%',change:'up'},{name:'tMSFT',val:'6.7%',change:'up'},{name:'T-BOND',val:'16.6%',change:'up'},{name:'BND',val:'6.7%',change:'up'}]
        );

        await typeAI('Review the changes above. Sign to execute the rebalance.');

        // Show sign button IN phone
        phoneAction.style.display = 'block';
        inputArea.style.display = 'none';
        phoneAction.innerHTML =
          '<div class="txn-in-phone">' +
          '<div class="txn-in-phone-detail"><span>Action</span><span>Rebalance</span></div>' +
          '<div class="txn-in-phone-detail"><span>Amount</span><span>$150M</span></div>' +
          '<div class="txn-in-phone-detail"><span>Assets</span><span>8 positions</span></div>' +
          '</div>' +
          '<button class="sign-btn" id="sign-btn">Sign Transaction</button>';
        $('sign-btn').addEventListener('click', async function() {
          this.classList.add('confirming');
          this.textContent = 'Confirming...';
          await wait(800);
          phoneAction.innerHTML = '<div class="txn-in-phone-check" id="phone-check">Confirmed</div>';
          setTimeout(function() { $('phone-check').classList.add('show'); }, 50);
          await wait(1200);
          phoneAction.style.display = 'none';
          inputArea.style.display = 'flex';
          inputArea.innerHTML = '<div class="demo-phone-input-field">Transaction complete</div>';

          // Show "Portfolio rebalanced" message first
          dashBeforeAfter.style.display = 'none';
          dashSuccess.style.display = 'flex';
          addBubble('Portfolio rebalanced. Risk: Moderate. Expected yield: 9.2% APY.', 'ai');

          // After 2 seconds, show the new portfolio pie chart
          await wait(2000);
          dashSuccess.style.display = 'none';
          dashContent.style.display = 'flex'; dashContent.style.flexDirection = 'column';
          dashTotal.textContent = '$150,000,000';
          dashRisk.className = 'demo-dash-risk moderate';
          dashRisk.innerHTML = '<span class="dot"></span> Moderate';
          makeDonut(['BTC','ETH','sSPY','tAAPL','tNVDA','tMSFT','T-BOND','BND'], [20,10,20,10,10,6.7,16.6,6.7], COLORS);
          allocs([{name:'BTC',val:'$30M (20%)'},{name:'ETH',val:'$15M (10%)'},{name:'sSPY',val:'$30M (20%)'},{name:'tAAPL',val:'$15M (10%)'},{name:'tNVDA',val:'$15M (10%)'},{name:'tMSFT',val:'$10M (6.7%)'},{name:'T-BOND',val:'$25M (16.6%)'},{name:'BND',val:'$10M (6.7%)'}]);

          addActionButton('Start over', function() { startAI(); });
        });
      });
    });
  }

  // ── Tab Switching ──
  tabTraditional.addEventListener('click', function() {
    tabTraditional.classList.add('active');
    tabAI.classList.remove('active');
    startTraditional();
  });
  tabAI.addEventListener('click', function() {
    tabAI.classList.add('active');
    tabTraditional.classList.remove('active');
    startAI();
  });

  // ── Auto-start traditional tab ──
  let demoStarted = false;
  const demoObs = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting && !demoStarted) { demoStarted = true; setTimeout(startTraditional, 400); }
    });
  }, { threshold: 0.15 });
  const demoSection = $('demo');
  if (demoSection) demoObs.observe(demoSection);

})();