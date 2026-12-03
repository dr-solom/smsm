/* Open version: local-only stand-in for the site API. No accounts, no backend calls. */
(function () {
  function chain() {
    var p = {
      select: function () { return p; }, eq: function () { return p; }, neq: function () { return p; },
      order: function () { return p; }, limit: function () { return p; }, in: function () { return p; },
      single: function () { return p; }, maybeSingle: function () { return p; },
      insert: function () { return p; }, update: function () { return p; }, upsert: function () { return p; },
      delete: function () { return p; }, match: function () { return p; }, range: function () { return p; },
      then: function (res, rej) { return Promise.resolve({ data: [], error: null }).then(res, rej); },
      catch: function (f) { return Promise.resolve({ data: [], error: null }).catch(f); }
    };
    return p;
  }
  window.__smsmApi = {
    sb: {
      from: function () { return chain(); },
      rpc: function () { return chain(); },
      auth: {
        getUser: function () { return Promise.resolve({ data: { user: null }, error: null }); },
        getSession: function () { return Promise.resolve({ data: { session: null }, error: null }); },
        onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
        signOut: function () { return Promise.resolve({ error: null }); }
      },
      storage: {
        from: function () {
          return {
            getPublicUrl: function (p) { return { data: { publicUrl: '' } }; },
            upload: function () { return Promise.resolve({ data: null, error: null }); },
            remove: function () { return Promise.resolve({ data: null, error: null }); }
          };
        }
      }
    },
    me: function () { return { id: 'open-local', email: '', name: 'زائر', approved: true, is_admin: false }; },
    ready: Promise.resolve()
  };
})();
