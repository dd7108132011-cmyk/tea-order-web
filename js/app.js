/**
 * 應用程式進入點 (Bootstrap)
 */
(function (ns) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var dom = {
      brandCanvas: document.getElementById('brandCanvas'),
      connBadge: document.getElementById('connBadge'),
      soundBtn: document.getElementById('soundBtn'),
      historyBtn: document.getElementById('historyBtn'),
      historyBtnIcon: document.getElementById('historyBtnIcon'),
      settingsBtn: document.getElementById('settingsBtn'),
      settingsBtnIcon: document.getElementById('settingsBtnIcon'),
      searchInput: document.getElementById('searchInput'),
      searchIconSlot: document.getElementById('searchIconSlot'),
      categoryTabs: document.getElementById('categoryTabs'),
      coldFilterBtn: document.getElementById('coldFilterBtn'),
      caffeineFilterBtn: document.getElementById('caffeineFilterBtn'),
      menuGrid: document.getElementById('menuGrid'),
      cartPanel: document.getElementById('cartPanel'),
      cartBadgeCount: document.getElementById('cartBadgeCount'),
      cartList: document.getElementById('cartList'),
      cartTotalCups: document.getElementById('cartTotalCups'),
      cartTotalAmount: document.getElementById('cartTotalAmount'),
      checkoutForm: document.getElementById('checkoutForm'),
      customerNameInput: document.getElementById('customerNameInput'),
      customerNoteInput: document.getElementById('customerNoteInput'),
      clearCartBtn: document.getElementById('clearCartBtn'),
      submitOrderBtn: document.getElementById('submitOrderBtn'),
      mobileCartBtn: document.getElementById('mobileCartBtn'),
      mobileCartIcon: document.getElementById('mobileCartIcon'),
      mobileCartSummary: document.getElementById('mobileCartSummary'),
      closeMobileCartBtn: document.getElementById('closeMobileCartBtn'),

      customizeModal: document.getElementById('customizeModal'),
      cupPreviewCanvas: document.getElementById('cupPreviewCanvas'),
      modalCategory: document.getElementById('modalCategory'),
      modalTitle: document.getElementById('modalTitle'),
      modalTags: document.getElementById('modalTags'),
      modalSizeGroup: document.getElementById('modalSizeGroup'),
      modalVariantWrap: document.getElementById('modalVariantWrap'),
      modalVariantGroup: document.getElementById('modalVariantGroup'),
      modalCustomWrap: document.getElementById('modalCustomWrap'),
      modalFixedNote: document.getElementById('modalFixedNote'),
      modalSugarGroup: document.getElementById('modalSugarGroup'),
      modalIceGroup: document.getElementById('modalIceGroup'),
      modalToppingGroup: document.getElementById('modalToppingGroup'),
      modalQtyMinus: document.getElementById('modalQtyMinus'),
      modalQtyValue: document.getElementById('modalQtyValue'),
      modalQtyPlus: document.getElementById('modalQtyPlus'),
      modalConfirmBtn: document.getElementById('modalConfirmBtn'),

      receiptModal: document.getElementById('receiptModal'),
      celebrationCanvas: document.getElementById('celebrationCanvas'),
      receiptModeBadge: document.getElementById('receiptModeBadge'),
      receiptOrderId: document.getElementById('receiptOrderId'),
      receiptCustomer: document.getElementById('receiptCustomer'),
      receiptTime: document.getElementById('receiptTime'),
      receiptTotal: document.getElementById('receiptTotal'),
      receiptSummary: document.getElementById('receiptSummary'),

      settingsModal: document.getElementById('settingsModal'),
      gasUrlInput: document.getElementById('gasUrlInput'),
      testGasBtn: document.getElementById('testGasBtn'),
      saveGasBtn: document.getElementById('saveGasBtn'),
      gasTestResult: document.getElementById('gasTestResult'),

      historyModal: document.getElementById('historyModal'),
      historySourceLabel: document.getElementById('historySourceLabel'),
      historyList: document.getElementById('historyList'),

      toast: document.getElementById('toast')
    };

    var store = new ns.OrderStore();
    var sound = new ns.SoundEngine(function () { return store.state.soundMuted; });
    var api = new ns.GasApiClient();
    var renderer = new ns.MenuRenderer(dom);
    var controller = new ns.AppController(store, renderer, api, sound);

    controller.init();
  });
})(window.TeaOrder = window.TeaOrder || {});
