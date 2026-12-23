/**
 * 後端 API 通訊模組 (Google Apps Script Client)
 * 負責與 Google 試算表 Apps Script 部署的 Web App 進行前後端分離通訊
 */
(function (ns) {
  'use strict';

  function GasApiClient() {}

  /**
   * 優先從靜態 JSON 載入菜單（HTTP 模式），若在 file:// 本機開啟則無縫退回內建 MENU_DATA
   */
  GasApiClient.prototype.loadMenu = function () {
    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
      return Promise.resolve(ns.MENU_DATA);
    }
    return window.fetch('./data/menu.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .catch(function () {
        return ns.MENU_DATA;
      });
  };

  GasApiClient.prototype.isValidGasUrl = function (url) {
    if (!url) return false;
    return /^https:\/\/script\.google\.com\/macros\/(u\/\d+\/)?s\/[A-Za-z0-9_-]+\/exec(\?.*)?$/.test(String(url).trim());
  };

  /**
   * 測試 Google Apps Script 連線 (doGet?action=ping)
   */
  GasApiClient.prototype.ping = function (gasUrl) {
    var cleanUrl = String(gasUrl || '').trim();
    if (!this.isValidGasUrl(cleanUrl)) {
      return Promise.reject(new Error('請輸入正確的 Apps Script Web App 網址（需以 /exec 結尾）'));
    }
    var sep = cleanUrl.indexOf('?') === -1 ? '?' : '&';
    return window.fetch(cleanUrl + sep + 'action=ping', {
      method: 'GET',
      redirect: 'follow'
    })
      .then(function (res) {
        if (!res.ok) throw new Error('連線失敗（HTTP ' + res.status + '）');
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok) {
          throw new Error((data && data.error) || 'Apps Script 回傳錯誤');
        }
        return data;
      });
  };

  /**
   * 讀取 Google 試算表近期訂單 (doGet?action=orders)
   */
  GasApiClient.prototype.fetchOrders = function (gasUrl) {
    var cleanUrl = String(gasUrl || '').trim();
    if (!this.isValidGasUrl(cleanUrl)) {
      return Promise.resolve({ ok: true, orders: [], mode: 'local-demo' });
    }
    var sep = cleanUrl.indexOf('?') === -1 ? '?' : '&';
    return window.fetch(cleanUrl + sep + 'action=orders', {
      method: 'GET',
      redirect: 'follow'
    })
      .then(function (res) {
        if (!res.ok) throw new Error('讀取訂單失敗（HTTP ' + res.status + '）');
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok) {
          throw new Error((data && data.error) || '無法讀取試算表訂單');
        }
        return { ok: true, orders: data.orders || [], mode: 'gas' };
      });
  };

  /**
   * 送出訂單至 Google Apps Script (doPost)
   * 使用 text/plain;charset=utf-8 以符合 CORS Simple Request，避免預檢 OPTIONS 被 GAS 阻擋
   */
  GasApiClient.prototype.submitOrder = function (gasUrl, orderPayload) {
    var cleanUrl = String(gasUrl || '').trim();
    var bodyData = orderPayload.toJSON();

    if (!cleanUrl) {
      var now = new Date();
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      var ts = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' +
        pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
      var demoReceipt = {
        ok: true,
        mode: 'local-demo',
        orderId: 'DEMO-' + Date.now().toString().slice(-6),
        createdAt: ts,
        customerName: bodyData.customerName,
        note: bodyData.customerNote,
        totalCups: bodyData.totalCups,
        totalAmount: bodyData.totalAmount,
        summaryText: bodyData.items.map(function (it) {
          return it.name + '(' + it.size + '/' + it.sugar + '/' + it.ice + ') x' + it.quantity;
        }).join('；')
      };
      return Promise.resolve(demoReceipt);
    }

    if (!this.isValidGasUrl(cleanUrl)) {
      return Promise.reject(new Error('Apps Script 網址格式不正確，請檢查設定'));
    }

    return window.fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(bodyData),
      redirect: 'follow'
    })
      .then(function (res) {
        if (!res.ok) throw new Error('伺服器回應異常（HTTP ' + res.status + '）');
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok) {
          throw new Error((data && data.error) || '寫入試算表失敗');
        }
        data.mode = 'gas';
        return data;
      });
  };

  ns.GasApiClient = GasApiClient;
})(window.TeaOrder = window.TeaOrder || {});
