/****************************************************************
 *  BE.  —  db.js   (the ONLY file that knows where data lives)
 *
 *  Today: data is saved in your Google Sheet through Apps Script.
 *  Someday (BE for everyone): replace just this file with a real
 *  database (e.g. Firebase / Supabase). The screens stay the same.
 ****************************************************************/
(function () {
  const KEY_URL = 'be_api_url';
  const KEY_PIN = 'be_pin';
  const KEY_CACHE = 'be_day_';

  function store(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  async function call(action, payload) {
    const url = read(KEY_URL);
    if (!url) throw new Error('NOT_CONNECTED');
    const body = Object.assign({ action: action, pin: read(KEY_PIN) || '' }, payload || {});
    let res;
    try {
      // text/plain avoids a CORS pre-flight, which Apps Script does not support
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        redirect: 'follow'
      });
    } catch (e) {
      throw new Error('OFFLINE');
    }
    let json;
    try { json = await res.json(); } catch (e) { throw new Error('Server reply could not be read. Check the Web App URL.'); }
    if (!json.ok) throw new Error(json.error || 'Unknown error');
    return json.data !== undefined ? json.data : json;
  }

  window.BEDB = {
    isConnected() { return !!read(KEY_URL) && !!read(KEY_PIN); },

    async connect(url, pin) {
      store(KEY_URL, String(url).trim());
      store(KEY_PIN, String(pin).trim());
      try { return await call('ping'); }
      catch (e) { store(KEY_PIN, null); throw e; }
    },

    disconnect() { store(KEY_URL, null); store(KEY_PIN, null); },

    /** One day: prayers, quran, mood, gratitude… plus that day's meals */
    async getDay(date) {
      const day = await call('getDay', { date: date });
      store(KEY_CACHE + date, JSON.stringify(day));
      return day;
    },
    cachedDay(date) {
      try { return JSON.parse(read(KEY_CACHE + date) || 'null'); } catch (e) { return null; }
    },
    cacheDay(date, day) { store(KEY_CACHE + date, JSON.stringify(day)); },

    saveDay(date, fields) { return call('saveDay', { date: date, fields: fields }); },

    addMeal(meal) { return call('addMeal', { meal: meal }); },
    updateMeal(meal) { return call('updateMeal', { meal: meal }); },
    deleteMeal(id) { return call('deleteMeal', { id: id }); },
    getPhoto(id) { return call('getPhoto', { id: id }); },

    /** AI calorie guess: { name, description, photo(dataURL) } */
    estimateCalories(info) { return call('estimate', info); },

    /** Dashboard: the day + the to-do list in one trip */
    async getHome(date) {
      const h = await call('getHome', { date: date });
      store(KEY_CACHE + date, JSON.stringify(h.day));
      store('be_todos', JSON.stringify(h.todos || []));
      return h;
    },

    /** To do list */
    cachedTodos() { try { return JSON.parse(read('be_todos') || '[]'); } catch (e) { return []; } },
    cacheTodos(list) { store('be_todos', JSON.stringify(list || [])); },
    addTodo(title, due) { return call('addTodo', { title: title, due: due || '' }); },
    updateTodo(todo) { return call('updateTodo', { todo: todo }); },
    deleteTodo(id) { return call('deleteTodo', { id: id }); },

    /** Vision Board & Calendar reminders */
    cached(key) { try { return JSON.parse(read('be_' + key) || '[]'); } catch (e) { return []; } },
    cacheList(key, list) {
      list = list || [];
      try { localStorage.setItem('be_' + key, JSON.stringify(list)); }
      catch (e) { try { localStorage.setItem('be_' + key, JSON.stringify(list.map(b => Object.assign({}, b, { Thumb: '' })))); } catch (e2) {} }
    },
    async getVision() { const l = await call('getVision'); this.cacheList('vision', l); return l; },
    saveVision(item) { return call('saveVision', { item: item }); },
    deleteVision(id) { return call('deleteVision', { id: id }); },
    async getReminders() { const l = await call('getReminders'); this.cacheList('reminders', l); return l; },
    saveReminder(item) { return call('saveReminder', { item: item }); },
    deleteReminder(id) { return call('deleteReminder', { id: id }); },

    /** My Prayer Board */
    cachedBoard() { try { return JSON.parse(read('be_board') || '[]'); } catch (e) { return []; } },
    cacheBoard(list) {
      list = list || [];
      try { localStorage.setItem('be_board', JSON.stringify(list)); }
      catch (e) { // phone storage full: keep the text, drop the small pictures
        try { localStorage.setItem('be_board', JSON.stringify(list.map(b => Object.assign({}, b, { Thumb: '' })))); } catch (e2) {}
      }
    },
    /** Maidah */
    async getDiary() { const l = await call('getDiary'); this.cacheList('diary', l); return l; },
    saveDiary(item) { return call('saveDiary', { item: item }); },
    deleteDiary(id) { return call('deleteDiary', { id: id }); },
    async getGroceries() { const l = await call('getGroceries'); this.cacheList('groceries', l); return l; },
    saveGroceries(items) { return call('saveGroceries', { items: items }); },
    deleteGroceries(ids) { return call('deleteGroceries', { ids: ids }); },
    async getRecipes() { const l = await call('getRecipes'); this.cacheList('recipes', l); return l; },
    saveRecipe(item) { return call('saveRecipe', { item: item }); },
    deleteRecipe(id) { return call('deleteRecipe', { id: id }); },
    async getWell() { const w = await call('getWell'); try { localStorage.setItem('be_well', JSON.stringify(w)); } catch (e) { try { const s = Object.assign({}, w, { inspire: (w.inspire || []).map(x => Object.assign({}, x, { Thumb: '' })) }); localStorage.setItem('be_well', JSON.stringify(s)); } catch (e2) {} } return w; },
    saveWellLog(item) { return call('saveWellLog', { item: item }); },
    deleteWellLog(id) { return call('deleteWellLog', { id: id }); },
    saveWellSettings(settings) { return call('saveWellSettings', { settings: settings }); },
    saveManual(item) { return call('saveManual', { item: item }); },
    deleteManual(id) { return call('deleteManual', { id: id }); },
    saveInspire(item) { return call('saveInspire', { item: item }); },
    deleteInspire(id) { return call('deleteInspire', { id: id }); },
    async getMealPlan(from, to) { const l = await call('getMealPlan', { from: from, to: to }); this.cacheList('mplan_' + from, l); return l; },
    saveMealPlans(items) { return call('saveMealPlans', { items: items }); },
    deleteMealPlan(id) { return call('deleteMealPlan', { id: id }); },
    getMealWeek(from, to) { return call('getMealWeek', { from: from, to: to }); },

    /** Finance */
    async getFinance(from, to) { const f = await call('getFinance', { from: from, to: to }); return f; },
    saveFinTx(item) { return call('saveFinTx', { item: item }); },
    deleteFinTx(id) { return call('deleteFinTx', { id: id }); },
    saveFinCat(item) { return call('saveFinCat', { item: item }); },
    deleteFinCat(id) { return call('deleteFinCat', { id: id }); },
    saveFund(item) { return call('saveFund', { item: item }); },
    deleteFund(id) { return call('deleteFund', { id: id }); },
    saveFinSettings(settings) { return call('saveFinSettings', { settings: settings }); },
    saveDebt(item) { return call('saveDebt', { item: item }); },
    deleteDebt(id) { return call('deleteDebt', { id: id }); },

    /** Plan My Day */
    async getPlans() { const l = await call('getPlans'); this.cacheList('plans', l); return l; },
    savePlan(item) { return call('savePlan', { item: item }); },
    deletePlan(id) { return call('deletePlan', { id: id }); },
    donePlan(id, date, done) { return call('donePlan', { id: id, date: date, done: !!done }); },

    async getBoard() { const b = await call('getBoard'); this.cacheBoard(b); return b; },
    saveBoard(item) { return call('saveBoard', { item: item }); },
    deleteBoard(id) { return call('deleteBoard', { id: id }); },

    /** Official JAKIM prayer times for a zone (whole month), cached on this phone */
    cachedPrayerTimes(zone) { try { return JSON.parse(read('be_pt_' + zone) || 'null'); } catch (e) { return null; } },
    async getPrayerTimes(zone) {
      const pt = await call('prayerTimes', { zone: zone });
      store('be_pt_' + zone, JSON.stringify(pt));
      return pt;
    },

    /** Profile photo (kept on this phone too, so it shows instantly) */
    cachedProfilePhoto() { return read('be_photo') || ''; },
    async setProfilePhoto(dataUrl) { store('be_photo', dataUrl); return call('setProfilePhoto', { photo: dataUrl }); },
    async getProfilePhoto() { const p = await call('getProfilePhoto'); if (p) store('be_photo', p); return p; }
  };
})();
