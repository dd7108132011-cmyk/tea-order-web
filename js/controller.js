/**
 * 輸入控制模組 (App Controller)
 * 負責綁定所有使用者互動事件、表單驗證與協調 Store / Renderer / API / Audio
 */
(function (ns) {
  'use strict';

  function AppController(store, renderer, api, sound) {
    this.store = store;
    this.renderer = renderer;
    this.api = api;
    this.sound = sound;
    this.draft = null;
  }

  AppController.prototype.init = function () {
    var self = this;

    this.store.subscribe(function (state, changeType) {
      if (changeType === 'menu') {
        self.renderer.initStaticIcons(state);
        self.renderer.renderConnectionStatus(state.gasUrl);
        self.renderer.renderCategories(state);
        self.renderer.renderMenuGrid(state, self.store.getFilteredDrinks());
        self.renderer.renderCart(state);
      } else if (changeType === 'filter') {
        self.renderer.renderCategories(state);
        self.renderer.renderMenuGrid(state, self.store.getFilteredDrinks());
      } else if (changeType === 'modal') {
        self.renderer.renderCustomizeModal(state.modalDrink, self.draft, state);
      } else if (changeType === 'cart' || changeType === 'submit') {
        self.renderer.renderCart(state);
      } else if (changeType === 'config') {
        self.renderer.renderConnectionStatus(state.gasUrl);
      } else if (changeType === 'sound') {
        self.renderer.renderSoundButton(state.soundMuted);
      }
    });

    this._bindEvents();

    return this.api.loadMenu().then(function (rawMenu) {
      self.store.loadMenu(rawMenu);
    });
  };

  AppController.prototype._bindEvents = function () {
    var self = this;
    var dom = this.renderer.dom;

    // 分類標籤切換
    dom.categoryTabs.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-category]');
      if (!btn) return;
      self.sound.playClick();
      self.store.setActiveCategory(btn.getAttribute('data-category'));
    });

    // 搜尋框
    dom.searchInput.addEventListener('input', function (e) {
      self.store.setSearchQuery(e.target.value);
    });

    // 快速篩選按鈕
    dom.coldFilterBtn.addEventListener('click', function () {
      self.sound.playOption();
      self.store.toggleColdOnly();
    });

    dom.caffeineFilterBtn.addEventListener('click', function () {
      self.sound.playOption();
      self.store.toggleCaffeineFree();
    });

    // 點擊菜單卡片或重設篩選
    dom.menuGrid.addEventListener('click', function (e) {
      var resetBtn = e.target.closest('[data-action="reset-filters"]');
      if (resetBtn) {
        self.sound.playClick();
        dom.searchInput.value = '';
        self.store.state.activeCategory = '全部';
        self.store.state.searchQuery = '';
        self.store.state.filterColdOnly = false;
        self.store.state.filterCaffeineFree = false;
        self.store._emit('filter');
        return;
      }

      var card = e.target.closest('[data-drink-id]');
      if (!card) return;
      var drinkId = Number(card.getAttribute('data-drink-id'));
      self._openNewModalById(drinkId);
    });

    dom.menuGrid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('[data-drink-id]');
      if (!card) return;
      e.preventDefault();
      self._openNewModalById(Number(card.getAttribute('data-drink-id')));
    });

    // 客製化彈窗選項點擊
    dom.customizeModal.addEventListener('click', function (e) {
      if (e.target === dom.customizeModal || e.target.closest('[data-close-modal="customize"]')) {
        self.sound.playClick();
        self.store.closeDrinkModal();
        return;
      }

      var optBtn = e.target.closest('[data-opt-type]');
      if (optBtn && !optBtn.disabled) {
        self._handleOptionClick(optBtn.getAttribute('data-opt-type'), optBtn.getAttribute('data-opt-value'));
        return;
      }
    });

    dom.modalQtyMinus.addEventListener('click', function () {
      if (!self.draft) return;
      if (self.draft.quantity > 1) {
        self.draft.quantity -= 1;
        self.sound.playOption();
        self.renderer.renderCustomizeModal(self.store.state.modalDrink, self.draft, self.store.state);
      }
    });

    dom.modalQtyPlus.addEventListener('click', function () {
      if (!self.draft) return;
      self.draft.quantity += 1;
      self.sound.playOption();
      self.renderer.renderCustomizeModal(self.store.state.modalDrink, self.draft, self.store.state);
    });

    dom.modalConfirmBtn.addEventListener('click', function () {
      self._confirmModalLine();
    });

    // 購物車操作
    dom.cartList.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-cart-action');
      var uid = btn.getAttribute('data-uid');

      if (action === 'inc') {
        self.sound.playOption();
        self.store.updateCartQuantity(uid, 1);
      } else if (action === 'dec') {
        self.sound.playOption();
        self.store.updateCartQuantity(uid, -1);
      } else if (action === 'remove') {
        self.sound.playRemove();
        self.store.removeCartLine(uid);
      } else if (action === 'edit') {
        self._openEditModal(uid);
      }
    });

    dom.clearCartBtn.addEventListener('click', function () {
      if (self.store.state.cart.length === 0) return;
      self.sound.playRemove();
      self.store.clearCart();
      self.renderer.showToast('已清空購物車', 'info');
    });

    // 訂購人與備註輸入
    dom.customerNameInput.addEventListener('input', function (e) {
      self.store.setCustomerInfo(e.target.value, undefined);
    });

    dom.customerNoteInput.addEventListener('input', function (e) {
      self.store.setCustomerInfo(undefined, e.target.value);
    });

    // 送出訂單表單
    dom.checkoutForm.addEventListener('submit', function (e) {
      e.preventDefault();
      self._handleCheckout();
    });

    // 音效開關
    dom.soundBtn.addEventListener('click', function () {
      var muted = self.store.toggleMute();
      if (!muted) self.sound.playClick();
    });

    // GAS 設定視窗
    dom.settingsBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.renderer.openSettingsModal(self.store.state.gasUrl);
    });

    dom.settingsModal.addEventListener('click', function (e) {
      if (e.target === dom.settingsModal || e.target.closest('[data-close-modal="settings"]')) {
        self.sound.playClick();
        self.renderer.closeSettingsModal();
      }
    });

    dom.testGasBtn.addEventListener('click', function () {
      var url = dom.gasUrlInput.value.trim();
      self.renderer.setGasTestResult(true, '連線測試中...');
      self.api.ping(url)
        .then(function (res) {
          self.sound.playSuccess();
          self.renderer.setGasTestResult(true, '連線成功！伺服器時間：' + res.timestamp);
        })
        .catch(function (err) {
          self.sound.playError();
          self.renderer.setGasTestResult(false, err.message);
        });
    });

    dom.saveGasBtn.addEventListener('click', function () {
      var url = dom.gasUrlInput.value.trim();
      if (url && !self.api.isValidGasUrl(url)) {
        self.sound.playError();
        self.renderer.setGasTestResult(false, '網址格式需為 https://script.google.com/macros/s/.../exec');
        return;
      }
      self.sound.playAddCart();
      self.store.setGasUrl(url);
      self.renderer.closeSettingsModal();
      self.renderer.showToast(url ? '已儲存 Google 試算表設定' : '已切換為單機體驗模式', 'success');
    });

    // 訂單紀錄視窗
    dom.historyBtn.addEventListener('click', function () {
      self.sound.playClick();
      var gasUrl = self.store.state.gasUrl;
      if (gasUrl && self.api.isValidGasUrl(gasUrl)) {
        self.renderer.openHistoryModal([], true);
        dom.historyList.innerHTML = '<div class="history-empty">正在從 Google 試算表載入訂單...</div>';
        self.api.fetchOrders(gasUrl)
          .then(function (res) {
            self.store.setRemoteOrders(res.orders);
            self.renderer.openHistoryModal(res.orders, true);
          })
          .catch(function (err) {
            self.sound.playError();
            self.renderer.showToast(err.message, 'error');
            self.renderer.openHistoryModal(self.store.state.localOrders, false);
          });
      } else {
        self.renderer.openHistoryModal(self.store.state.localOrders, false);
      }
    });

    dom.historyModal.addEventListener('click', function (e) {
      if (e.target === dom.historyModal || e.target.closest('[data-close-modal="history"]')) {
        self.sound.playClick();
        self.renderer.closeHistoryModal();
      }
    });

    // 訂單完成收據視窗
    dom.receiptModal.addEventListener('click', function (e) {
      if (e.target === dom.receiptModal || e.target.closest('[data-close-modal="receipt"]')) {
        self.sound.playClick();
        self.renderer.showReceiptModal(null);
      }
    });

    // 手機版購物車開關
    dom.mobileCartBtn.addEventListener('click', function () {
      self.sound.playClick();
      dom.cartPanel.classList.toggle('is-mobile-open');
    });

    dom.closeMobileCartBtn.addEventListener('click', function () {
      self.sound.playClick();
      dom.cartPanel.classList.remove('is-mobile-open');
    });

    // ESC 關閉所有彈窗
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      self.store.closeDrinkModal();
      self.renderer.closeSettingsModal();
      self.renderer.closeHistoryModal();
      self.renderer.showReceiptModal(null);
      dom.cartPanel.classList.remove('is-mobile-open');
    });
  };

  AppController.prototype._openNewModalById = function (drinkId) {
    var drinks = this.store.state.drinks;
    var drink = null;
    for (var i = 0; i < drinks.length; i++) {
      if (drinks[i].id === drinkId) {
        drink = drinks[i];
        break;
      }
    }
    if (!drink) return;

    var variants = drink.getVariants();
    this.draft = {
      size: drink.getDefaultSize(),
      variant: variants.length > 0 ? variants[0] : null,
      sugar: '微糖',
      ice: '微冰',
      toppingIds: [],
      quantity: 1
    };

    this.sound.playClick();
    this.store.openDrinkModal(drink, null);
  };

  AppController.prototype._openEditModal = function (uid) {
    var line = null;
    for (var i = 0; i < this.store.state.cart.length; i++) {
      if (this.store.state.cart[i].uid === uid) {
        line = this.store.state.cart[i];
        break;
      }
    }
    if (!line) return;

    this.draft = {
      size: line.size,
      variant: line.variant,
      sugar: line.sugar === '-' ? '微糖' : line.sugar,
      ice: line.ice === '-' ? '微冰' : line.ice,
      toppingIds: line.toppings.map(function (t) { return t.id; }),
      quantity: line.quantity
    };

    this.sound.playClick();
    this.store.openDrinkModal(line.drink, line.uid);
  };

  AppController.prototype._handleOptionClick = function (type, value) {
    if (!this.draft || !this.store.state.modalDrink) return;
    this.sound.playOption();

    if (type === 'size') {
      this.draft.size = value;
    } else if (type === 'variant') {
      this.draft.variant = value;
    } else if (type === 'sugar') {
      this.draft.sugar = value;
    } else if (type === 'ice') {
      this.draft.ice = value;
      if (ns.Models.isHotOrWarm(value)) {
        var coldRemoved = [];
        var toppings = this.store.state.toppings;
        this.draft.toppingIds = this.draft.toppingIds.filter(function (tid) {
          for (var i = 0; i < toppings.length; i++) {
            if (toppings[i].id === tid && toppings[i].coldOnly) {
              coldRemoved.push(toppings[i].name);
              return false;
            }
          }
          return true;
        });
        if (coldRemoved.length > 0) {
          this.renderer.showToast('溫／熱飲已自動取消冷飲限定加料：' + coldRemoved.join('、'), 'info');
        }
      }
    } else if (type === 'topping') {
      var id = Number(value);
      var idx = this.draft.toppingIds.indexOf(id);
      if (idx === -1) {
        this.draft.toppingIds.push(id);
      } else {
        this.draft.toppingIds.splice(idx, 1);
      }
    }

    this.renderer.renderCustomizeModal(this.store.state.modalDrink, this.draft, this.store.state);
  };

  AppController.prototype._confirmModalLine = function () {
    var drink = this.store.state.modalDrink;
    if (!drink || !this.draft) return;

    var selectedToppings = this.store.state.toppings.filter(function (tp) {
      return this.draft.toppingIds.indexOf(tp.id) !== -1;
    }.bind(this));

    var orderLine = new ns.Models.OrderLine({
      uid: this.store.state.editingLineUid || undefined,
      drink: drink,
      size: this.draft.size,
      variant: this.draft.variant,
      sugar: this.draft.sugar,
      ice: this.draft.ice,
      toppings: selectedToppings,
      quantity: this.draft.quantity
    });

    var err = orderLine.validate();
    if (err) {
      this.sound.playError();
      this.renderer.showToast(err, 'error');
      return;
    }

    this.sound.playAddCart();
    this.store.addOrUpdateCartLine(orderLine, this.store.state.editingLineUid);
    this.store.closeDrinkModal();
  };

  AppController.prototype._handleCheckout = function () {
    var self = this;
    var state = this.store.state;

    var payload = new ns.Models.OrderPayload(
      this.renderer.dom.customerNameInput.value,
      this.renderer.dom.customerNoteInput.value,
      state.cart
    );

    var err = payload.validate();
    if (err) {
      this.sound.playError();
      this.renderer.showToast(err, 'error');
      if (!payload.customerName) this.renderer.dom.customerNameInput.focus();
      return;
    }

    this.store.setSubmitting(true);

    this.api.submitOrder(state.gasUrl, payload)
      .then(function (receipt) {
        self.sound.playSuccess();
        self.store.clearCart();
        self.store.setCustomerInfo(payload.customerName, '');
        self.renderer.dom.customerNoteInput.value = '';
        self.store.recordReceipt(receipt, true);
        self.renderer.dom.cartPanel.classList.remove('is-mobile-open');
        self.renderer.showReceiptModal(receipt);
      })
      .catch(function (submitErr) {
        self.sound.playError();
        self.renderer.showToast(submitErr.message || '送出訂單失敗，請稍後再試', 'error');
      })
      .finally(function () {
        self.store.setSubmitting(false);
      });
  };

  ns.AppController = AppController;
})(window.TeaOrder = window.TeaOrder || {});
