/**
 * 渲染邏輯模組 (DOM Renderer)
 * 負責將狀態資料渲染為扁平化綠白黃風格介面，並隔離資料狀態與事件控制
 */
(function (ns) {
  'use strict';

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function MenuRenderer(dom) {
    this.dom = dom;
    this.cupPreview = new ns.Graphics.CupPreviewCanvas(dom.cupPreviewCanvas);
  }

  MenuRenderer.prototype.initStaticIcons = function (state) {
    ns.Graphics.drawBrandLogo(this.dom.brandCanvas);
    this.dom.searchIconSlot.innerHTML = ns.Graphics.getSvgIcon('search', 'icon-sm');
    this.dom.historyBtnIcon.innerHTML = ns.Graphics.getSvgIcon('history', 'icon-sm');
    this.dom.settingsBtnIcon.innerHTML = ns.Graphics.getSvgIcon('settings', 'icon-sm');
    this.dom.mobileCartIcon.innerHTML = ns.Graphics.getSvgIcon('cart', 'icon-sm');
    this.renderSoundButton(state.soundMuted);
  };

  MenuRenderer.prototype.renderSoundButton = function (muted) {
    this.dom.soundBtn.innerHTML = ns.Graphics.getSvgIcon(muted ? 'soundOff' : 'soundOn', 'icon-sm');
    this.dom.soundBtn.setAttribute('aria-label', muted ? '開啟音效' : '靜音');
    this.dom.soundBtn.title = muted ? '音效已關閉（點擊開啟）' : '音效已開啟（點擊靜音）';
    this.dom.soundBtn.classList.toggle('is-muted', muted);
  };

  MenuRenderer.prototype.renderConnectionStatus = function (gasUrl) {
    var connected = Boolean(gasUrl && gasUrl.trim());
    var badge = this.dom.connBadge;
    badge.className = 'conn-badge ' + (connected ? 'is-connected' : 'is-demo');
    badge.innerHTML = connected
      ? '<span class="dot"></span>已連接 Google 試算表'
      : '<span class="dot"></span>單機體驗模式（未設定試算表網址）';
  };

  MenuRenderer.prototype.renderCategories = function (state) {
    var counts = { '全部': state.drinks.length };
    for (var i = 0; i < state.drinks.length; i++) {
      var cat = state.drinks[i].category;
      counts[cat] = (counts[cat] || 0) + 1;
    }

    var html = '';
    for (var j = 0; j < state.categories.length; j++) {
      var c = state.categories[j];
      var active = state.activeCategory === c ? ' is-active' : '';
      var iconName = c === '全部' ? 'cup' : ns.Graphics.getCategoryIconName(c);
      html += '<button type="button" class="cat-pill' + active + '" data-category="' + escapeHtml(c) + '">' +
        '<span class="cat-icon">' + ns.Graphics.getSvgIcon(iconName, 'icon-xs') + '</span>' +
        '<span>' + escapeHtml(c) + '</span>' +
        '<span class="cat-count">' + (counts[c] || 0) + '</span>' +
        '</button>';
    }
    this.dom.categoryTabs.innerHTML = html;

    this.dom.coldFilterBtn.classList.toggle('is-active', state.filterColdOnly);
    this.dom.caffeineFilterBtn.classList.toggle('is-active', state.filterCaffeineFree);
  };

  MenuRenderer.prototype.renderMenuGrid = function (state, filteredDrinks) {
    if (filteredDrinks.length === 0) {
      this.dom.menuGrid.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-icon">' + ns.Graphics.getSvgIcon('search', 'icon-lg') + '</div>' +
        '<p>找不到符合條件的飲品</p>' +
        '<button type="button" class="btn btn-outline" data-action="reset-filters">清除篩選條件</button>' +
        '</div>';
      return;
    }

    var groups = {};
    var order = [];
    for (var i = 0; i < filteredDrinks.length; i++) {
      var d = filteredDrinks[i];
      if (!groups[d.category]) {
        groups[d.category] = [];
        order.push(d.category);
      }
      groups[d.category].push(d);
    }

    var html = '';
    for (var g = 0; g < order.length; g++) {
      var catName = order[g];
      var items = groups[catName];
      var iconSvg = ns.Graphics.getSvgIcon(ns.Graphics.getCategoryIconName(catName), 'icon-sm');

      html += '<section class="menu-section">';
      html += '<div class="section-head">' +
        '<div class="section-title-wrap"><span class="section-icon">' + iconSvg + '</span><h2>' + escapeHtml(catName) + '</h2></div>' +
        '<span class="section-meta">' + items.length + ' 項</span>' +
        '</div>';
      html += '<div class="drink-grid">';

      for (var k = 0; k < items.length; k++) {
        var drink = items[k];
        var badges = '';
        if (drink.coldOnly) {
          badges += '<span class="tag tag-cold">' + ns.Graphics.getSvgIcon('snowflake', 'icon-xxs') + ' 冷飲限定</span>';
        }
        if (drink.caffeineFree) {
          badges += '<span class="tag tag-caffeine-free">' + ns.Graphics.getSvgIcon('leaf', 'icon-xxs') + ' 無咖啡因</span>';
        }

        var pricesHtml = '';
        if (drink.priceM !== null) {
          pricesHtml += '<span class="price-pill"><em>M</em> $' + drink.priceM + '</span>';
        }
        if (drink.priceL !== null) {
          pricesHtml += '<span class="price-pill is-primary"><em>L</em> $' + drink.priceL + '</span>';
        }
        if (drink.priceSingle !== null) {
          pricesHtml += '<span class="price-pill is-primary"><em>' + escapeHtml(drink.getSingleSizeLabel()) + '</em> $' + drink.priceSingle + '</span>';
        }

        var fallbackTag = drink.isCustomizable()
          ? '<span class="tag tag-neutral">冷熱皆宜</span>'
          : '<span class="tag tag-neutral">固定規格</span>';

        html += '<article class="drink-card" data-drink-id="' + drink.id + '" tabindex="0" role="button" aria-label="選購 ' + escapeHtml(drink.name) + '">' +
          '<div class="drink-card-top">' +
            '<h3 class="drink-name">' + escapeHtml(drink.name) + '</h3>' +
            '<span class="add-chip">+ 點選</span>' +
          '</div>' +
          '<div class="drink-tags">' + (badges || fallbackTag) + '</div>' +
          '<div class="drink-prices">' + pricesHtml + '</div>' +
          '</article>';
      }

      html += '</div></section>';
    }

    this.dom.menuGrid.innerHTML = html;
  };

  MenuRenderer.prototype.renderCustomizeModal = function (drink, draft, state) {
    var modal = this.dom.customizeModal;
    if (!drink) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      return;
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');

    this.dom.modalCategory.textContent = drink.category;
    this.dom.modalTitle.textContent = drink.name;

    var tagsHtml = '';
    if (drink.coldOnly) {
      tagsHtml += '<span class="tag tag-cold">' + ns.Graphics.getSvgIcon('snowflake', 'icon-xxs') + ' 冷飲限定</span>';
    }
    if (drink.caffeineFree) {
      tagsHtml += '<span class="tag tag-caffeine-free">' + ns.Graphics.getSvgIcon('leaf', 'icon-xxs') + ' 無咖啡因</span>';
    }
    this.dom.modalTags.innerHTML = tagsHtml;

    // 規格尺寸
    var sizes = drink.availableSizes();
    var sizeHtml = '';
    for (var i = 0; i < sizes.length; i++) {
      var sz = sizes[i];
      var price = drink.getPriceForSize(sz);
      var active = draft.size === sz ? ' is-selected' : '';
      sizeHtml += '<button type="button" class="opt-btn' + active + '" data-opt-type="size" data-opt-value="' + escapeHtml(sz) + '">' +
        escapeHtml(sz) + ' <span class="opt-price">$' + price + '</span></button>';
    }
    this.dom.modalSizeGroup.innerHTML = sizeHtml;

    // 口味/茶底選擇（若有 / 選項）
    var variants = drink.getVariants();
    if (variants.length > 0) {
      this.dom.modalVariantWrap.classList.remove('is-hidden');
      var varHtml = '';
      for (var v = 0; v < variants.length; v++) {
        var vn = variants[v];
        var vActive = draft.variant === vn ? ' is-selected' : '';
        varHtml += '<button type="button" class="opt-btn' + vActive + '" data-opt-type="variant" data-opt-value="' + escapeHtml(vn) + '">' +
          escapeHtml(vn) + '</button>';
      }
      this.dom.modalVariantGroup.innerHTML = varHtml;
    } else {
      this.dom.modalVariantWrap.classList.add('is-hidden');
      this.dom.modalVariantGroup.innerHTML = '';
    }

    // 甜度與冰量（冰品與家庭號鮮奶不顯示甜度冰塊加料）
    if (drink.isCustomizable()) {
      this.dom.modalCustomWrap.classList.remove('is-hidden');
      this.dom.modalFixedNote.classList.add('is-hidden');

      var sugarHtml = '';
      for (var s = 0; s < state.sugarLevels.length; s++) {
        var sg = state.sugarLevels[s];
        var sActive = draft.sugar === sg ? ' is-selected' : '';
        sugarHtml += '<button type="button" class="opt-btn' + sActive + '" data-opt-type="sugar" data-opt-value="' + escapeHtml(sg) + '">' +
          escapeHtml(sg) + '</button>';
      }
      this.dom.modalSugarGroup.innerHTML = sugarHtml;

      var iceHtml = '';
      for (var ic = 0; ic < state.iceLevels.length; ic++) {
        var iceVal = state.iceLevels[ic];
        var allowed = drink.isIceAllowed(iceVal);
        var iActive = draft.ice === iceVal ? ' is-selected' : '';
        var disabledAttr = allowed ? '' : ' disabled title="此飲品為冷飲限定"';
        iceHtml += '<button type="button" class="opt-btn' + iActive + '"' + disabledAttr +
          ' data-opt-type="ice" data-opt-value="' + escapeHtml(iceVal) + '">' +
          escapeHtml(iceVal) + '</button>';
      }
      this.dom.modalIceGroup.innerHTML = iceHtml;

      var isHotWarm = ns.Models.isHotOrWarm(draft.ice);
      var topHtml = '';
      for (var t = 0; t < state.toppings.length; t++) {
        var topItem = state.toppings[t];
        var checked = draft.toppingIds.indexOf(topItem.id) !== -1;
        var topDisabled = isHotWarm && topItem.coldOnly;
        var tClass = 'opt-btn topping-btn' + (checked ? ' is-selected' : '') + (topDisabled ? ' is-disabled' : '');
        topHtml += '<button type="button" class="' + tClass + '"' +
          (topDisabled ? ' disabled title="此加料僅限冷飲"' : '') +
          ' data-opt-type="topping" data-opt-value="' + topItem.id + '">' +
          '<span>' + escapeHtml(topItem.name) + '</span>' +
          '<span class="opt-price">+$' + topItem.price + '</span>' +
          (topItem.coldOnly ? '<span class="mini-cold">冷飲</span>' : '') +
          '</button>';
      }
      this.dom.modalToppingGroup.innerHTML = topHtml;
    } else {
      this.dom.modalCustomWrap.classList.add('is-hidden');
      this.dom.modalFixedNote.classList.remove('is-hidden');
    }

    this.dom.modalQtyValue.textContent = String(draft.quantity);

    var selectedToppings = state.toppings.filter(function (tp) {
      return draft.toppingIds.indexOf(tp.id) !== -1;
    });
    var unitPrice = drink.getPriceForSize(draft.size) + selectedToppings.reduce(function (a, b) { return a + b.price; }, 0);
    var total = unitPrice * draft.quantity;

    this.dom.modalConfirmBtn.textContent = (state.editingLineUid ? '更新品項' : '加入購物車') + ' · $' + total;

    this.cupPreview.render(drink, {
      size: draft.size,
      sugar: draft.sugar,
      ice: draft.ice,
      toppings: selectedToppings
    });
  };

  MenuRenderer.prototype.renderCart = function (state) {
    var stats = { cups: 0, total: 0 };
    for (var i = 0; i < state.cart.length; i++) {
      stats.cups += state.cart[i].quantity;
      stats.total += state.cart[i].getLineTotal();
    }

    this.dom.cartBadgeCount.textContent = String(stats.cups);
    this.dom.mobileCartSummary.textContent = stats.cups + ' 杯 · $' + stats.total;
    this.dom.cartTotalCups.textContent = stats.cups + ' 杯';
    this.dom.cartTotalAmount.textContent = '$' + stats.total;

    if (this.dom.customerNameInput.value !== state.customerName) {
      this.dom.customerNameInput.value = state.customerName;
    }

    if (state.cart.length === 0) {
      this.dom.cartList.innerHTML =
        '<div class="cart-empty">' +
        '<div class="cart-empty-icon">' + ns.Graphics.getSvgIcon('cart', 'icon-lg') + '</div>' +
        '<p>尚未選擇任何飲品</p>' +
        '<span>點選左側菜單品項即可客製化加入</span>' +
        '</div>';
      this.dom.submitOrderBtn.disabled = true;
      this.dom.clearCartBtn.disabled = true;
    } else {
      var html = '';
      for (var k = 0; k < state.cart.length; k++) {
        var line = state.cart[k];
        var specs = [line.size];
        if (line.variant) specs.push(line.variant);
        if (line.drink.isCustomizable()) {
          specs.push(line.sugar);
          specs.push(line.ice);
        }
        if (line.toppings.length > 0) {
          specs.push('+' + line.toppings.map(function (t) { return t.name; }).join('、'));
        }

        html += '<div class="cart-item" data-line-uid="' + escapeHtml(line.uid) + '">' +
          '<div class="cart-item-main">' +
            '<div class="cart-item-title">' +
              '<strong>' + escapeHtml(line.drink.name) + '</strong>' +
              '<span class="cart-item-price">$' + line.getLineTotal() + '</span>' +
            '</div>' +
            '<p class="cart-item-specs">' + escapeHtml(specs.join(' · ')) + '</p>' +
            '<div class="cart-item-actions">' +
              '<div class="qty-mini">' +
                '<button type="button" data-cart-action="dec" data-uid="' + escapeHtml(line.uid) + '" aria-label="減少數量">-</button>' +
                '<span>' + line.quantity + '</span>' +
                '<button type="button" data-cart-action="inc" data-uid="' + escapeHtml(line.uid) + '" aria-label="增加數量">+</button>' +
              '</div>' +
              '<div class="item-icon-btns">' +
                '<button type="button" class="icon-btn-sm" data-cart-action="edit" data-uid="' + escapeHtml(line.uid) + '" title="修改規格">' +
                  ns.Graphics.getSvgIcon('edit', 'icon-xs') +
                '</button>' +
                '<button type="button" class="icon-btn-sm is-danger" data-cart-action="remove" data-uid="' + escapeHtml(line.uid) + '" title="移除">' +
                  ns.Graphics.getSvgIcon('trash', 'icon-xs') +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }
      this.dom.cartList.innerHTML = html;
      this.dom.submitOrderBtn.disabled = state.isSubmitting;
      this.dom.clearCartBtn.disabled = state.isSubmitting;
    }

    this.dom.submitOrderBtn.textContent = state.isSubmitting ? '送出訂單中...' : '送出訂單至試算表';
  };

  MenuRenderer.prototype.showReceiptModal = function (receipt) {
    if (!receipt) {
      this.dom.receiptModal.classList.remove('is-open');
      this.dom.receiptModal.setAttribute('aria-hidden', 'true');
      return;
    }

    var isGas = receipt.mode === 'gas';
    this.dom.receiptModeBadge.textContent = isGas ? '已寫入 Google 試算表' : '單機體驗模式（尚未連接試算表）';
    this.dom.receiptModeBadge.className = 'receipt-badge ' + (isGas ? 'is-gas' : 'is-demo');
    this.dom.receiptOrderId.textContent = receipt.orderId;
    this.dom.receiptCustomer.textContent = receipt.customerName;
    this.dom.receiptTime.textContent = receipt.createdAt;
    this.dom.receiptTotal.textContent = receipt.totalCups + ' 杯 · $' + receipt.totalAmount;
    this.dom.receiptSummary.textContent = receipt.summaryText;

    this.dom.receiptModal.classList.add('is-open');
    this.dom.receiptModal.setAttribute('aria-hidden', 'false');
    ns.Graphics.playCelebration(this.dom.celebrationCanvas);
  };

  MenuRenderer.prototype.openSettingsModal = function (gasUrl) {
    this.dom.gasUrlInput.value = gasUrl || '';
    this.dom.gasTestResult.textContent = '';
    this.dom.gasTestResult.className = 'test-result';
    this.dom.settingsModal.classList.add('is-open');
    this.dom.settingsModal.setAttribute('aria-hidden', 'false');
  };

  MenuRenderer.prototype.closeSettingsModal = function () {
    this.dom.settingsModal.classList.remove('is-open');
    this.dom.settingsModal.setAttribute('aria-hidden', 'true');
  };

  MenuRenderer.prototype.setGasTestResult = function (ok, message) {
    this.dom.gasTestResult.textContent = message;
    this.dom.gasTestResult.className = 'test-result ' + (ok ? 'is-ok' : 'is-err');
  };

  MenuRenderer.prototype.openHistoryModal = function (orders, isRemote) {
    this.dom.historySourceLabel.textContent = isRemote ? '資料來源：Google 試算表即時紀錄' : '資料來源：本機暫存紀錄（尚未連接試算表）';
    if (!orders || orders.length === 0) {
      this.dom.historyList.innerHTML = '<div class="history-empty">目前尚無訂單紀錄</div>';
    } else {
      var html = '';
      for (var i = 0; i < orders.length; i++) {
        var o = orders[i];
        html += '<div class="history-card">' +
          '<div class="history-head">' +
            '<strong>' + escapeHtml(o.customerName) + '</strong>' +
            '<span class="history-amount">' + o.totalCups + ' 杯 · $' + o.totalAmount + '</span>' +
          '</div>' +
          '<div class="history-meta">' + escapeHtml(o.orderId) + ' · ' + escapeHtml(o.createdAt) +
            (o.note && o.note !== '-' ? ' · ' + escapeHtml(o.note) : '') + '</div>' +
          '<p class="history-items">' + escapeHtml(o.summaryText) + '</p>' +
        '</div>';
      }
      this.dom.historyList.innerHTML = html;
    }
    this.dom.historyModal.classList.add('is-open');
    this.dom.historyModal.setAttribute('aria-hidden', 'false');
  };

  MenuRenderer.prototype.closeHistoryModal = function () {
    this.dom.historyModal.classList.remove('is-open');
    this.dom.historyModal.setAttribute('aria-hidden', 'true');
  };

  MenuRenderer.prototype.showToast = function (message, type) {
    var toast = this.dom.toast;
    toast.textContent = message;
    toast.className = 'toast is-visible ' + (type === 'error' ? 'is-error' : (type === 'success' ? 'is-success' : 'is-info'));
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3200);
  };

  ns.MenuRenderer = MenuRenderer;
})(window.TeaOrder = window.TeaOrder || {});
