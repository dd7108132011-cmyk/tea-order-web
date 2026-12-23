/**
 * 實體類別模組 (Entity Models)
 * 封裝飲品、加料、訂單明細與整筆訂單的資料結構與商業規則驗證
 */
(function (ns) {
  'use strict';

  var VARIANT_OPTIONS_MAP = {
    '伯爵/大正紅茶': ['伯爵紅茶', '大正紅茶'],
    '珍珠紅茶拿鐵 (伯爵/大正)': ['伯爵', '大正'],
    '冬瓜檸檬/麥茶': ['冬瓜檸檬', '冬瓜麥茶'],
    '柳丁綠茶/青茶': ['柳丁綠茶', '柳丁青茶'],
    '冰萃柳丁/檸檬': ['冰萃柳丁', '冰萃檸檬']
  };

  var HOT_OR_WARM_ICE = { '溫': true, '熱': true };

  /**
   * 飲品實體
   */
  function DrinkItem(raw) {
    this.id = Number(raw.id);
    this.category = String(raw.category || '');
    this.name = String(raw.name || '');
    this.priceM = raw.price_m !== null && raw.price_m !== undefined ? Number(raw.price_m) : null;
    this.priceL = raw.price_l !== null && raw.price_l !== undefined ? Number(raw.price_l) : null;
    this.priceSingle = raw.price_single !== null && raw.price_single !== undefined ? Number(raw.price_single) : null;
    this.coldOnly = Boolean(raw.cold_only);
    this.caffeineFree = Boolean(raw.caffeine_free);
  }

  DrinkItem.prototype.availableSizes = function () {
    var sizes = [];
    if (this.priceM !== null) sizes.push('M');
    if (this.priceL !== null) sizes.push('L');
    if (this.priceSingle !== null) sizes.push(this.getSingleSizeLabel());
    return sizes;
  };

  DrinkItem.prototype.getSingleSizeLabel = function () {
    if (this.name.indexOf('家庭號') !== -1) return '家庭號';
    if (this.category === '牧場鮮奶冰') return '單支';
    return '單一規格';
  };

  DrinkItem.prototype.getDefaultSize = function () {
    var sizes = this.availableSizes();
    if (sizes.indexOf('L') !== -1) return 'L';
    return sizes[0] || '單一規格';
  };

  DrinkItem.prototype.getPriceForSize = function (size) {
    if (size === 'M' && this.priceM !== null) return this.priceM;
    if (size === 'L' && this.priceL !== null) return this.priceL;
    if (this.priceSingle !== null) return this.priceSingle;
    return 0;
  };

  DrinkItem.prototype.isCustomizable = function () {
    return this.category !== '牧場鮮奶冰' && this.name.indexOf('家庭號') === -1;
  };

  DrinkItem.prototype.getVariants = function () {
    return VARIANT_OPTIONS_MAP[this.name] ? VARIANT_OPTIONS_MAP[this.name].slice() : [];
  };

  DrinkItem.prototype.isIceAllowed = function (iceLevel) {
    if (!this.isCustomizable()) return true;
    if (this.coldOnly && HOT_OR_WARM_ICE[iceLevel]) return false;
    return true;
  };

  DrinkItem.prototype.getPriceRangeText = function () {
    if (this.priceM !== null && this.priceL !== null) {
      return 'M $' + this.priceM + ' / L $' + this.priceL;
    }
    if (this.priceL !== null) {
      return 'L $' + this.priceL;
    }
    if (this.priceM !== null) {
      return 'M $' + this.priceM;
    }
    if (this.priceSingle !== null) {
      return '$' + this.priceSingle;
    }
    return '-';
  };

  /**
   * 加料實體
   */
  function ToppingItem(raw) {
    this.id = Number(raw.id);
    this.name = String(raw.name || '');
    this.price = Number(raw.price || 0);
    this.coldOnly = Boolean(raw.cold_only);
  }

  ToppingItem.prototype.isCompatibleWithIce = function (iceLevel) {
    if (this.coldOnly && HOT_OR_WARM_ICE[iceLevel]) return false;
    return true;
  };

  /**
   * 購物車單筆明細實體
   */
  function OrderLine(params) {
    this.uid = params.uid || ('line_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
    this.drink = params.drink instanceof DrinkItem ? params.drink : new DrinkItem(params.drink);
    this.size = params.size || this.drink.getDefaultSize();
    this.variant = params.variant || null;
    this.sugar = this.drink.isCustomizable() ? (params.sugar || '微糖') : '-';
    this.ice = this.drink.isCustomizable() ? (params.ice || '微冰') : '-';
    this.toppings = Array.isArray(params.toppings)
      ? params.toppings.map(function (t) { return t instanceof ToppingItem ? t : new ToppingItem(t); })
      : [];
    this.quantity = Math.max(1, Math.floor(Number(params.quantity) || 1));
  }

  OrderLine.prototype.getToppingsPrice = function () {
    return this.toppings.reduce(function (sum, t) {
      return sum + t.price;
    }, 0);
  };

  OrderLine.prototype.getUnitPrice = function () {
    return this.drink.getPriceForSize(this.size) + this.getToppingsPrice();
  };

  OrderLine.prototype.getLineTotal = function () {
    return this.getUnitPrice() * this.quantity;
  };

  OrderLine.prototype.getSignature = function () {
    var toppingIds = this.toppings.map(function (t) { return t.id; }).sort().join(',');
    return [this.drink.id, this.size, this.variant || '', this.sugar, this.ice, toppingIds].join('|');
  };

  OrderLine.prototype.validate = function () {
    if (!this.drink.isIceAllowed(this.ice)) {
      return '「' + this.drink.name + '」為冷飲限定，不可選擇溫或熱';
    }
    for (var i = 0; i < this.toppings.length; i++) {
      if (!this.toppings[i].isCompatibleWithIce(this.ice)) {
        return '加料「' + this.toppings[i].name + '」為冷飲限定，不可搭配溫或熱飲';
      }
    }
    var variants = this.drink.getVariants();
    if (variants.length > 0 && !this.variant) {
      return '請選擇「' + this.drink.name + '」的口味／茶底';
    }
    return null;
  };

  OrderLine.prototype.toApiItem = function () {
    return {
      drinkId: this.drink.id,
      category: this.drink.category,
      name: this.drink.name,
      size: this.size,
      variant: this.variant || '',
      sugar: this.sugar,
      ice: this.ice,
      toppings: this.toppings.map(function (t) { return t.name; }),
      unitPrice: this.getUnitPrice(),
      quantity: this.quantity,
      lineTotal: this.getLineTotal()
    };
  };

  /**
   * 整筆訂單請求實體
   */
  function OrderPayload(customerName, customerNote, lines) {
    this.customerName = String(customerName || '').trim();
    this.customerNote = String(customerNote || '').trim();
    this.lines = Array.isArray(lines) ? lines : [];
  }

  OrderPayload.prototype.getTotalCups = function () {
    return this.lines.reduce(function (sum, line) { return sum + line.quantity; }, 0);
  };

  OrderPayload.prototype.getTotalAmount = function () {
    return this.lines.reduce(function (sum, line) { return sum + line.getLineTotal(); }, 0);
  };

  OrderPayload.prototype.validate = function () {
    if (!this.customerName) return '請輸入訂購人姓名';
    if (this.lines.length === 0) return '購物車目前是空的，請先選購飲品';
    for (var i = 0; i < this.lines.length; i++) {
      var err = this.lines[i].validate();
      if (err) return err;
    }
    return null;
  };

  OrderPayload.prototype.toJSON = function () {
    return {
      customerName: this.customerName,
      customerNote: this.customerNote,
      totalCups: this.getTotalCups(),
      totalAmount: this.getTotalAmount(),
      items: this.lines.map(function (line) { return line.toApiItem(); })
    };
  };

  ns.Models = {
    DrinkItem: DrinkItem,
    ToppingItem: ToppingItem,
    OrderLine: OrderLine,
    OrderPayload: OrderPayload,
    isHotOrWarm: function (iceLevel) { return Boolean(HOT_OR_WARM_ICE[iceLevel]); }
  };
})(window.TeaOrder = window.TeaOrder || {});
