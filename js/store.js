/**
 * 狀態管理模組 (State Store)
 * 採用觀察者模式集中管理菜單資料、篩選條件、購物車與 Google Apps Script 連線設定
 */
(function (ns) {
  'use strict';

  var DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbyfjs-JermCstZoXM93H7BFiNb82sFkhKcp_I0wUa1upVwbCy0oz8G1_g7N2-VSeJN2/exec';

  var STORAGE_KEYS = {
    GAS_URL: 'tea_order_gas_url_v1',
    CUSTOMER_NAME: 'tea_order_customer_name_v1',
    LOCAL_ORDERS: 'tea_order_local_history_v1',
    MUTED: 'tea_order_sound_muted_v1'
  };

  function OrderStore() {
    var storedGasUrl = this._readStorage(STORAGE_KEYS.GAS_URL, null);
    var initialGasUrl = storedGasUrl === '__DEMO__'
      ? ''
      : (storedGasUrl ? storedGasUrl : DEFAULT_GAS_URL);

    this.listeners = [];
    this.state = {
      metadata: null,
      categories: [],
      drinks: [],
      toppings: [],
      sugarLevels: [],
      iceLevels: [],
      activeCategory: '全部',
      searchQuery: '',
      filterColdOnly: false,
      filterCaffeineFree: false,
      cart: [],
      customerName: this._readStorage(STORAGE_KEYS.CUSTOMER_NAME, ''),
      customerNote: '',
      gasUrl: initialGasUrl,
      isSubmitting: false,
      soundMuted: this._readStorage(STORAGE_KEYS.MUTED, 'false') === 'true',
      modalDrink: null,
      editingLineUid: null,
      lastReceipt: null,
      remoteOrders: [],
      localOrders: this._readJsonStorage(STORAGE_KEYS.LOCAL_ORDERS, [])
    };
  }

  OrderStore.prototype.subscribe = function (fn) {
    this.listeners.push(fn);
    return function () {
      this.listeners = this.listeners.filter(function (l) { return l !== fn; });
    }.bind(this);
  };

  OrderStore.prototype._emit = function (changeType) {
    for (var i = 0; i < this.listeners.length; i++) {
      this.listeners[i](this.state, changeType || 'update');
    }
  };

  OrderStore.prototype.loadMenu = function (rawMenu) {
    var DrinkItem = ns.Models.DrinkItem;
    var ToppingItem = ns.Models.ToppingItem;

    var drinks = (rawMenu.drinks || []).map(function (d) { return new DrinkItem(d); });
    var toppings = (rawMenu.toppings || []).map(function (t) { return new ToppingItem(t); });

    var categories = ['全部'];
    var seen = {};
    for (var i = 0; i < drinks.length; i++) {
      if (!seen[drinks[i].category]) {
        seen[drinks[i].category] = true;
        categories.push(drinks[i].category);
      }
    }

    this.state.metadata = rawMenu.metadata || {};
    this.state.drinks = drinks;
    this.state.toppings = toppings;
    this.state.categories = categories;
    this.state.sugarLevels = (rawMenu.options && rawMenu.options.sugar_levels) || [];
    this.state.iceLevels = (rawMenu.options && rawMenu.options.ice_levels) || [];
    this._emit('menu');
  };

  OrderStore.prototype.getFilteredDrinks = function () {
    var s = this.state;
    var q = s.searchQuery.trim().toLowerCase();
    return s.drinks.filter(function (drink) {
      if (s.activeCategory !== '全部' && drink.category !== s.activeCategory) return false;
      if (s.filterColdOnly && !drink.coldOnly) return false;
      if (s.filterCaffeineFree && !drink.caffeineFree) return false;
      if (q && drink.name.toLowerCase().indexOf(q) === -1 && drink.category.toLowerCase().indexOf(q) === -1) {
        return false;
      }
      return true;
    });
  };

  OrderStore.prototype.setActiveCategory = function (category) {
    this.state.activeCategory = category;
    this._emit('filter');
  };

  OrderStore.prototype.setSearchQuery = function (query) {
    this.state.searchQuery = query;
    this._emit('filter');
  };

  OrderStore.prototype.toggleColdOnly = function () {
    this.state.filterColdOnly = !this.state.filterColdOnly;
    this._emit('filter');
  };

  OrderStore.prototype.toggleCaffeineFree = function () {
    this.state.filterCaffeineFree = !this.state.filterCaffeineFree;
    this._emit('filter');
  };

  OrderStore.prototype.openDrinkModal = function (drink, editingLineUid) {
    this.state.modalDrink = drink;
    this.state.editingLineUid = editingLineUid || null;
    this._emit('modal');
  };

  OrderStore.prototype.closeDrinkModal = function () {
    this.state.modalDrink = null;
    this.state.editingLineUid = null;
    this._emit('modal');
  };

  OrderStore.prototype.addOrUpdateCartLine = function (orderLine, editingUid) {
    if (editingUid) {
      this.state.cart = this.state.cart.map(function (item) {
        return item.uid === editingUid ? orderLine : item;
      });
    } else {
      var sig = orderLine.getSignature();
      var merged = false;
      for (var i = 0; i < this.state.cart.length; i++) {
        if (this.state.cart[i].getSignature() === sig) {
          this.state.cart[i].quantity += orderLine.quantity;
          merged = true;
          break;
        }
      }
      if (!merged) {
        this.state.cart.push(orderLine);
      }
    }
    this._emit('cart');
  };

  OrderStore.prototype.updateCartQuantity = function (uid, delta) {
    var next = [];
    for (var i = 0; i < this.state.cart.length; i++) {
      var item = this.state.cart[i];
      if (item.uid === uid) {
        var newQty = item.quantity + delta;
        if (newQty > 0) {
          item.quantity = newQty;
          next.push(item);
        }
      } else {
        next.push(item);
      }
    }
    this.state.cart = next;
    this._emit('cart');
  };

  OrderStore.prototype.removeCartLine = function (uid) {
    this.state.cart = this.state.cart.filter(function (item) { return item.uid !== uid; });
    this._emit('cart');
  };

  OrderStore.prototype.clearCart = function () {
    this.state.cart = [];
    this._emit('cart');
  };

  OrderStore.prototype.getCartStats = function () {
    var cups = 0;
    var total = 0;
    for (var i = 0; i < this.state.cart.length; i++) {
      cups += this.state.cart[i].quantity;
      total += this.state.cart[i].getLineTotal();
    }
    return { cups: cups, total: total };
  };

  OrderStore.prototype.setCustomerInfo = function (name, note) {
    if (name !== undefined) {
      this.state.customerName = name;
      this._writeStorage(STORAGE_KEYS.CUSTOMER_NAME, name);
    }
    if (note !== undefined) {
      this.state.customerNote = note;
    }
  };

  OrderStore.prototype.setGasUrl = function (url) {
    var trimmed = String(url || '').trim();
    this.state.gasUrl = trimmed;
    this._writeStorage(STORAGE_KEYS.GAS_URL, trimmed || '__DEMO__');
    this._emit('config');
  };

  OrderStore.prototype.setSubmitting = function (flag) {
    this.state.isSubmitting = Boolean(flag);
    this._emit('submit');
  };

  OrderStore.prototype.toggleMute = function () {
    this.state.soundMuted = !this.state.soundMuted;
    this._writeStorage(STORAGE_KEYS.MUTED, String(this.state.soundMuted));
    this._emit('sound');
    return this.state.soundMuted;
  };

  OrderStore.prototype.recordReceipt = function (receipt, saveLocal) {
    this.state.lastReceipt = receipt;
    if (saveLocal) {
      this.state.localOrders = [receipt].concat(this.state.localOrders).slice(0, 30);
      this._writeStorage(STORAGE_KEYS.LOCAL_ORDERS, JSON.stringify(this.state.localOrders));
    }
    this._emit('receipt');
  };

  OrderStore.prototype.setRemoteOrders = function (orders) {
    this.state.remoteOrders = Array.isArray(orders) ? orders : [];
    this._emit('orders');
  };

  OrderStore.prototype._readStorage = function (key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  };

  OrderStore.prototype._writeStorage = function (key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {}
  };

  OrderStore.prototype._readJsonStorage = function (key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  };

  ns.OrderStore = OrderStore;
})(window.TeaOrder = window.TeaOrder || {});
