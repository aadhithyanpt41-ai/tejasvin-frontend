// ============================================================
// TEJASVIN — auth.js  v27.07-stable
// Global auth module: modal (sign in / create account / Google),
// header chip, presence tracking, cross-page auth state.
// ============================================================
(function () {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyA_AHloj4DZbbm5QKEu6k9jTfXQwS44y-0",
    authDomain: "tejasvin-227ee.firebaseapp.com",
    databaseURL: "https://tejasvin-227ee-default-rtdb.firebaseio.com",
    projectId: "tejasvin-227ee",
    storageBucket: "tejasvin-227ee.firebasestorage.app",
    messagingSenderId: "692780185552",
    appId: "1:692780185552:web:ee5c9b0a02d7d50d8d6bd5"
  };

  let auth, db, _presenceRef, _presenceInterval;

  // ── Boot ────────────────────────────────────────────────────────
  function boot() {
    if (typeof firebase === 'undefined') return;
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth();
    db   = firebase.database();
    auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});

    // Persistent "Total Visits" Counter (Senior Engineer Implementation)
    const hasIncremented = sessionStorage.getItem('tj_inc');
    if (!hasIncremented && db) {
      db.ref('stats/total_visits').transaction(current => (current || 0) + 1).catch(() => {});
      sessionStorage.setItem('tj_inc', 'true');
    }

    injectStyles();
    injectModal();
    wireAccountIcon();
    listenAuth();
  }

  // Wait for Firebase SDK then boot
  function tryBoot(attempts = 0) {
    if (typeof firebase !== 'undefined' && typeof firebase.auth !== 'undefined') {
      
      // Dynamic loader for Database SDK if missing from HTML
      if (typeof firebase.database === 'undefined') {
        if (attempts === 0) {
          const s = document.createElement('script');
          s.src = "https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js";
          s.onload = () => tryBoot(attempts + 1);
          document.head.appendChild(s);
        } else if (attempts < 25) {
          setTimeout(() => tryBoot(attempts + 1), 200);
        }
        return;
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    } else if (attempts < 25) {
      setTimeout(() => tryBoot(attempts + 1), 200);
    }
  }
  tryBoot();

  // ── Modal HTML ──────────────────────────────────────────────────
  function injectModal() {
    if (document.getElementById('tejAuthModal')) return;

    const GOOGLE_SVG = `<svg viewBox="0 0 48 48" width="20" height="20" style="flex-shrink:0"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

    const modal = document.createElement('div');
    modal.id = 'tejAuthModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Sign in to TEJASVIN');
    modal.innerHTML = `
      <div class="tej-overlay" id="tejAuthOverlay"></div>
      <div class="tej-card">
        <button class="tej-close" id="tejAuthClose" aria-label="Close">✕</button>

        <div class="tej-brand">
          <img src="/orders/logo.jpeg" alt="TEJASVIN" width="42" height="42" onerror="this.style.display='none'">
          <span>TEJASVIN</span>
        </div>

        <div class="tej-tabs" role="tablist">
          <button class="tej-tab tej-tab--active" data-tab="signin" role="tab" id="tab-signin">Sign In</button>
          <button class="tej-tab" data-tab="signup" role="tab" id="tab-signup">Create Account</button>
        </div>

        <!-- ── Sign In ── -->
        <div class="tej-pane tej-pane--active" id="pane-signin" role="tabpanel">
          <div class="tej-field">
            <label for="tejEmail">Email</label>
            <input type="email" id="tejEmail" placeholder="you@example.com" autocomplete="email">
          </div>
          <div class="tej-field">
            <label for="tejPassword">Password</label>
            <div class="tej-pass-wrap">
              <input type="password" id="tejPassword" placeholder="••••••••" autocomplete="current-password">
              <button type="button" class="tej-pass-toggle" data-target="tejPassword" aria-label="Toggle password">👁</button>
            </div>
          </div>
          <div id="tejSigninErr" class="tej-err" style="display:none;"></div>
          <button class="tej-btn-gold" id="tejSigninBtn">
            <span id="tejSigninTxt">Sign In</span>
            <div class="tej-spin" id="tejSigninSpin" style="display:none;"></div>
          </button>
          <div class="tej-sep"><span>or continue with</span></div>
          <button class="tej-btn-google" id="tejGoogleSignin">
            ${GOOGLE_SVG} Sign in with Google
          </button>
          <p class="tej-auth-switch">Don't have an account? <button class="tej-link-btn" id="tejSwitchToSignup">Create a new one →</button></p>
        </div>

        <!-- ── Create Account ── -->
        <div class="tej-pane" id="pane-signup" role="tabpanel">
          <div class="tej-field">
            <label for="tejSignupName">Full Name</label>
            <input type="text" id="tejSignupName" placeholder="Your name" autocomplete="name">
          </div>
          <div class="tej-field">
            <label for="tejSignupEmail">Email</label>
            <input type="email" id="tejSignupEmail" placeholder="you@example.com" autocomplete="email">
          </div>
          <div class="tej-field">
            <label for="tejSignupPass">Password</label>
            <div class="tej-pass-wrap">
              <input type="password" id="tejSignupPass" placeholder="Min. 6 characters" autocomplete="new-password">
              <button type="button" class="tej-pass-toggle" data-target="tejSignupPass" aria-label="Toggle password">👁</button>
            </div>
          </div>
          <div id="tejSignupErr" class="tej-err" style="display:none;"></div>
          <button class="tej-btn-gold" id="tejSignupBtn">
            <span id="tejSignupTxt">Create Account</span>
            <div class="tej-spin" id="tejSignupSpin" style="display:none;"></div>
          </button>
          <div class="tej-sep"><span>or continue with</span></div>
          <button class="tej-btn-google" id="tejGoogleSignup">
            ${GOOGLE_SVG} Sign up with Google
          </button>
          <p class="tej-auth-switch">Already have an account? <button class="tej-link-btn" id="tejSwitchToSignin">Sign in →</button></p>
        </div>

      </div>`;

    document.body.appendChild(modal);
    bindModal();
  }

  // ── Modal Bindings ───────────────────────────────────────────────
  function bindModal() {
    // Tab switching
    document.querySelectorAll('.tej-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tej-tab').forEach(t => t.classList.remove('tej-tab--active'));
        document.querySelectorAll('.tej-pane').forEach(p => p.classList.remove('tej-pane--active'));
        tab.classList.add('tej-tab--active');
        document.getElementById(`pane-${tab.dataset.tab}`).classList.add('tej-pane--active');
      });
    });

    // Close
    document.getElementById('tejAuthClose').onclick = closeModal;
    document.getElementById('tejAuthOverlay').onclick = closeModal;
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    // Switch between tabs via "Don't have an account" links
    document.getElementById('tejSwitchToSignup')?.addEventListener('click', () => {
      document.querySelectorAll('.tej-tab').forEach(t => t.classList.remove('tej-tab--active'));
      document.querySelectorAll('.tej-pane').forEach(p => p.classList.remove('tej-pane--active'));
      document.getElementById('tab-signup').classList.add('tej-tab--active');
      document.getElementById('pane-signup').classList.add('tej-pane--active');
    });
    document.getElementById('tejSwitchToSignin')?.addEventListener('click', () => {
      document.querySelectorAll('.tej-tab').forEach(t => t.classList.remove('tej-tab--active'));
      document.querySelectorAll('.tej-pane').forEach(p => p.classList.remove('tej-pane--active'));
      document.getElementById('tab-signin').classList.add('tej-tab--active');
      document.getElementById('pane-signin').classList.add('tej-pane--active');
    });

    // Password toggle
    document.querySelectorAll('.tej-pass-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById(btn.dataset.target);
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
        btn.textContent = inp.type === 'password' ? '👁' : '🙈';
      });
    });

    // Enter key on sign-in fields
    ['tejEmail','tejPassword'].forEach(id => {
      document.getElementById(id)?.addEventListener('keydown', e => {
        if (e.key === 'Enter') document.getElementById('tejSigninBtn').click();
      });
    });
    ['tejSignupName','tejSignupEmail','tejSignupPass'].forEach(id => {
      document.getElementById(id)?.addEventListener('keydown', e => {
        if (e.key === 'Enter') document.getElementById('tejSignupBtn').click();
      });
    });

    // Sign In
    document.getElementById('tejSigninBtn').onclick = async () => {
      const email = document.getElementById('tejEmail').value.trim();
      const pass  = document.getElementById('tejPassword').value;
      const errEl = document.getElementById('tejSigninErr');
      errEl.style.display = 'none';
      if (!email || !pass) { errEl.textContent = 'Please fill in all fields.'; errEl.style.display = 'block'; return; }
      setLoading('tejSigninBtn','tejSigninTxt','tejSigninSpin',true,'Sign In','Signing in…');
      try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        const cred = await auth.signInWithEmailAndPassword(email, pass);
        saveUserLocally(cred.user);
        closeModal();
      } catch (e) {
        errEl.textContent = friendlyErr(e.code);
        errEl.style.display = 'block';
      } finally {
        setLoading('tejSigninBtn','tejSigninTxt','tejSigninSpin',false,'Sign In','');
      }
    };

    // Create Account
    document.getElementById('tejSignupBtn').onclick = async () => {
      const name  = document.getElementById('tejSignupName').value.trim();
      const email = document.getElementById('tejSignupEmail').value.trim();
      const pass  = document.getElementById('tejSignupPass').value;
      const errEl = document.getElementById('tejSignupErr');
      errEl.style.display = 'none';
      if (!email || !pass) { errEl.textContent = 'Please fill in all fields.'; errEl.style.display = 'block'; return; }
      if (pass.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; errEl.style.display = 'block'; return; }
      setLoading('tejSignupBtn','tejSignupTxt','tejSignupSpin',true,'Create Account','Creating…');
      try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        if (cred.user && name) await cred.user.updateProfile({ displayName: name });
        saveUserLocally(cred.user, name);
        closeModal();
      } catch (e) {
        errEl.textContent = friendlyErr(e.code);
        errEl.style.display = 'block';
      } finally {
        setLoading('tejSignupBtn','tejSignupTxt','tejSignupSpin',false,'Create Account','');
      }
    };

    // Google sign-in (both buttons)
    ['tejGoogleSignin','tejGoogleSignup'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', async () => {
        try {
          const provider = new firebase.auth.GoogleAuthProvider();
          provider.addScope('profile');
          provider.addScope('email');
          const cred = await auth.signInWithPopup(provider);
          
          const msgEl = document.getElementById('messages');
          if (msgEl && msgEl.children.length === 0) {
            // Greet user by name if signed in
            let greeting = '✦ Namaste! I am Tejasvin AI. Ask me anything about this product — sizing, fabric, shipping, or the brand story!';
            try {
              const savedUser = JSON.parse(localStorage.getItem('tejasvin_user') || 'null');
              const userName = savedUser?.name || savedUser?.email?.split('@')[0];
              if (userName) {
                greeting = `✦ Welcome back, ${userName}! I am Tejasvin AI. Ask me anything about sizing, fabric, shipping, or the brand story!`;
              }
            } catch(_) {}
            if (typeof appendMessage === 'function') appendMessage('ai', greeting);
          }
          saveUserLocally(cred.user);
          closeModal();
        } catch (e) {
          const errId = id === 'tejGoogleSignin' ? 'tejSigninErr' : 'tejSignupErr';
          const errEl = document.getElementById(errId);
          if (errEl) { errEl.textContent = friendlyErr(e.code); errEl.style.display = 'block'; }
        }
      });
    });
  }

  // ── Auth State ──────────────────────────────────────────────────
  function listenAuth() {
    auth.onAuthStateChanged(user => {
      updateHeaderChip(user);
      if (user) {
        saveUserLocally(user);
        // Write to active_users in Firebase for admin live view (Signed-in specifically)
        db.ref(`active_users/${user.uid}`).set({
          email: user.email,
          name: user.displayName || user.email?.split('@')[0],
          photoURL: user.photoURL || null,
          lastSeen: firebase.database.ServerValue.TIMESTAMP,
          page: window.location.pathname
        }).catch(() => {});
      } else {
        localStorage.removeItem('tejasvin_user');
      }
      
      // Start/Update tracking for EVERYONE (Guest or Signed-in)
      startTracking(user);
    });
  }

  function saveUserLocally(user, name) {
    if (!user) return;
    const n = name || user.displayName || '';
    localStorage.setItem('tejasvin_user', JSON.stringify({
      email: user.email, uid: user.uid, name: n, photo: user.photoURL || null
    }));
  }

  // ── Header Chip ─────────────────────────────────────────────────
  function updateHeaderChip(user) {
    const btn = document.getElementById('accountBtn');
    if (!btn) return;

    if (user) {
      const name    = user.displayName || user.email?.split('@')[0] || 'User';
      const initial = name[0].toUpperCase();
      const photo   = user.photoURL;
      btn.innerHTML = `
        <div class="tej-header-chip" title="Signed in as ${user.email}">
          ${photo
            ? `<img src="${photo}" class="tej-chip-img" alt="${name}" onerror="this.outerHTML='<div class=\\'tej-chip-av\\'>${initial}</div>'">`
            : `<div class="tej-chip-av">${initial}</div>`}
          <span class="tej-chip-name small-hide">${name.split(' ')[0]}</span>
        </div>`;
      btn.onclick = e => { 
        e.preventDefault(); 
        window.location.href = '/profile/'; 
      };
      btn.title = 'My Profile';
    } else {
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" class="icon icon-account" viewBox="0 0 18 19">
          <path fill="currentColor" fill-rule="evenodd"
            d="M6 4.5a3 3 0 1 1 6 0 3 3 0 0 1-6 0m3-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8m5.58 12.15c1.12.82 1.83 2.24 1.91 4.85H1.51c.08-2.6.79-4.03 1.9-4.85C4.66 11.75 6.5 11.5 9 11.5s4.35.26 5.58 1.15M9 10.5c-2.5 0-4.65.24-6.17 1.35C1.27 12.98.5 14.93.5 18v.5h17V18c0-3.07-.77-5.02-2.33-6.15-1.52-1.1-3.67-1.35-6.17-1.35"
            clip-rule="evenodd"/>
        </svg>`;
      btn.title = 'Sign In';
      btn.onclick = e => { 
        e.preventDefault(); 
        window.location.href = '/login/?redirect=' + encodeURIComponent(window.location.pathname); 
      };
    }
  }

  // ── Presence Tracking ───────────────────────────────────────────
  function startTracking(user) {
    if (!db) return;
    // Don't stop tracking — we just want to update the session info
    // if the user signed in/out mid-session.
    
    let sid = sessionStorage.getItem('tj_sid');
    if (!sid) {
      sid = 's' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem('tj_sid', sid);
    }

    _presenceRef = db.ref(`presence/${sid}`);
    const payload = () => ({
      uid: user?.uid || null,
      email: user?.email || null,
      name: user?.displayName || null,
      page: window.location.pathname,
      url: window.location.href,
      ts: firebase.database.ServerValue.TIMESTAMP,
      online: true
    });

    _presenceRef.set(payload()).catch(() => {});
    _presenceRef.onDisconnect().remove().catch(() => {});

    if (!_presenceInterval) {
      _presenceInterval = setInterval(() => {
        _presenceRef?.update({ 
          page: window.location.pathname, 
          url: window.location.href, 
          ts: firebase.database.ServerValue.TIMESTAMP 
        }).catch(() => {});
      }, 25000);
    }

    window.removeEventListener('beforeunload', stopTracking);
    window.addEventListener('beforeunload', stopTracking);
  }

  function stopTracking() {
    clearInterval(_presenceInterval);
    _presenceInterval = null;
    _presenceRef?.remove().catch(() => {});
    _presenceRef = null;
  }

  // ── Wire Account Icon ───────────────────────────────────────────
  function wireAccountIcon() {
    const btn = document.getElementById('accountBtn');
    if (!btn) return;
    // Initial state before auth resolves — intercept click
    btn.onclick = e => { 
      e.preventDefault(); 
      window.location.href = '/login/?redirect=' + encodeURIComponent(window.location.pathname); 
    };
  }

  // ── Helpers ─────────────────────────────────────────────────────
  function openModal()  {
    const m = document.getElementById('tejAuthModal');
    if (m) { m.classList.add('is-open'); document.body.style.overflow = 'hidden'; }
  }
  function closeModal() {
    const m = document.getElementById('tejAuthModal');
    if (m) { m.classList.remove('is-open'); document.body.style.overflow = ''; }
  }

  function setLoading(btnId, textId, spinId, on, off, onTxt) {
    const btn  = document.getElementById(btnId);
    const text = document.getElementById(textId);
    const spin = document.getElementById(spinId);
    if (btn)  btn.disabled = on;
    if (text) text.textContent = on ? onTxt : off;
    if (spin) spin.style.display = on ? 'inline-block' : 'none';
  }

  function friendlyErr(code) {
    const map = {
      'auth/email-already-in-use': 'This email is already registered.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/wrong-password': 'Incorrect password. Try again.',
      'auth/invalid-credential': 'Incorrect email or password.',
      'auth/user-not-found': 'No account found with this email.',
      'auth/weak-password': 'Password must be at least 6 characters.',
      'auth/popup-closed-by-user': 'Sign-in popup was closed.',
      'auth/popup-blocked': 'Pop-up blocked. Please allow pop-ups for this site.',
      'auth/unauthorized-domain': 'This domain is not yet authorized for sign-in.',
      'auth/too-many-requests': 'Too many attempts. Please wait a moment.'
    };
    return map[code] || 'Something went wrong. Please try again.';
  }

  // ── Styles ──────────────────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById('tej-auth-css')) return;
    const s = document.createElement('style');
    s.id = 'tej-auth-css';
    s.textContent = `
/* ══ TEJASVIN AUTH MODAL ══════════════════════════════════════════ */
#tejAuthModal {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center;
  padding: 1.6rem;
  opacity: 0; pointer-events: none;
  transition: opacity 0.25s ease;
}
#tejAuthModal.is-open { opacity: 1; pointer-events: all; }

.tej-overlay {
  position: absolute; inset: 0;
  background: rgba(0,0,0,0.78);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.tej-card {
  position: relative; z-index: 1;
  background: linear-gradient(160deg, rgba(16,14,9,0.99) 0%, rgba(10,9,6,0.99) 100%);
  border: 1px solid rgba(201,162,77,0.3);
  border-radius: 22px;
  width: 100%; max-width: 44rem;
  padding: 3rem 3rem 2.8rem;
  box-shadow: 0 40px 100px rgba(0,0,0,0.9), 0 0 0 1px rgba(201,162,77,0.08);
  transform: translateY(28px) scale(0.96);
  transition: transform 0.35s cubic-bezier(0.34,1.4,0.64,1);
}
#tejAuthModal.is-open .tej-card { transform: translateY(0) scale(1); }

.tej-close {
  position: absolute; top: 1.8rem; right: 2rem;
  background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);
  color: rgba(245,239,230,0.5); font-size: 1.5rem;
  cursor: pointer; width: 3.2rem; height: 3.2rem; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.2s ease;
}
.tej-close:hover { color: rgba(245,239,230,0.9); background: rgba(255,255,255,0.1); }

.tej-brand {
  display: flex; align-items: center; gap: 1.2rem;
  margin-bottom: 2.4rem;
}
.tej-brand img {
  width: 3.8rem; height: 3.8rem; border-radius: 50%;
  border: 1.5px solid rgba(201,162,77,0.4); object-fit: cover;
}
.tej-brand span {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 2.2rem; font-weight: 700;
  color: rgb(245,239,230); letter-spacing: 0.04em;
}

.tej-tabs {
  display: flex; gap: 0.4rem;
  background: rgba(255,255,255,0.04);
  border-radius: 12px; padding: 0.4rem;
  margin-bottom: 2.4rem;
}
.tej-tab {
  flex: 1; padding: 0.9rem 1.2rem;
  font-size: 1.3rem; font-weight: 600;
  font-family: 'Inter', sans-serif;
  background: none; border: 1px solid transparent;
  color: rgba(245,239,230,0.45);
  cursor: pointer; border-radius: 9px;
  transition: all 0.22s ease;
}
.tej-tab--active {
  background: rgba(201,162,77,0.14);
  color: rgb(201,162,77);
  border-color: rgba(201,162,77,0.28);
}

.tej-pane { display: none; }
.tej-pane--active { display: block; }

.tej-field { margin-bottom: 1.6rem; }
.tej-field label {
  display: block; font-size: 1.15rem; font-weight: 600;
  color: rgba(245,239,230,0.5);
  margin-bottom: 0.6rem; font-family: 'Inter',sans-serif;
  text-transform: uppercase; letter-spacing: 0.07em;
}
.tej-pass-wrap { position: relative; }
.tej-pass-toggle {
  position: absolute; right: 1.2rem; top: 50%; transform: translateY(-50%);
  background: none; border: none; cursor: pointer; font-size: 1.4rem; opacity: 0.5;
  transition: opacity 0.2s;
}
.tej-pass-toggle:hover { opacity: 0.9; }
.tej-field input {
  width: 100%; background: rgba(255,255,255,0.05);
  border: 1.5px solid rgba(201,162,77,0.18);
  border-radius: 11px; padding: 1.1rem 1.4rem;
  color: rgb(245,239,230); font-size: 1.4rem;
  font-family: 'Inter',sans-serif; outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.tej-field input::placeholder { color: rgba(245,239,230,0.22); }
.tej-field input:focus {
  border-color: rgba(201,162,77,0.6);
  box-shadow: 0 0 0 3px rgba(201,162,77,0.1);
}

.tej-err {
  color: #ff6b6b; font-size: 1.25rem;
  background: rgba(255,107,107,0.08);
  border: 1px solid rgba(255,107,107,0.2);
  border-radius: 9px; padding: 0.9rem 1.2rem;
  margin-bottom: 1.4rem; font-family: 'Inter',sans-serif;
  line-height: 1.5;
}

.tej-btn-gold {
  width: 100%; padding: 1.35rem;
  background: linear-gradient(135deg, rgb(201,162,77) 0%, rgb(175,136,46) 100%);
  border: none; border-radius: 11px;
  color: #080808; font-size: 1.45rem; font-weight: 700;
  font-family: 'Inter',sans-serif; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 0.9rem;
  transition: transform 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease;
  box-shadow: 0 4px 20px rgba(201,162,77,0.3);
}
.tej-btn-gold:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(201,162,77,0.45); }
.tej-btn-gold:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }

.tej-spin {
  width: 1.7rem; height: 1.7rem;
  border: 2.5px solid rgba(8,8,8,0.25);
  border-top-color: #080808; border-radius: 50%;
  animation: tej-rotate 0.7s linear infinite;
}
@keyframes tej-rotate { to { transform: rotate(360deg); } }

.tej-sep {
  display: flex; align-items: center; gap: 1rem;
  margin: 1.8rem 0; color: rgba(245,239,230,0.2);
  font-size: 1.2rem; font-family: 'Inter',sans-serif;
}
.tej-sep::before, .tej-sep::after {
  content: ''; flex: 1; height: 1px;
  background: rgba(245,239,230,0.1);
}

.tej-auth-switch {
  text-align: center; margin-top: 1.6rem;
  font-size: 1.2rem; color: rgba(245,239,230,0.4);
  font-family: 'Inter',sans-serif;
}
.tej-link-btn {
  background: none; border: none; cursor: pointer;
  color: rgb(201,162,77); font-size: 1.2rem;
  font-family: 'Inter',sans-serif; font-weight: 600;
  padding: 0; text-decoration: underline;
  transition: opacity 0.2s;
}
.tej-link-btn:hover { opacity: 0.75; }

.tej-btn-google {
  width: 100%; padding: 1.2rem;
  background: rgba(255,255,255,0.05);
  border: 1.5px solid rgba(255,255,255,0.1);
  border-radius: 11px;
  color: rgb(245,239,230); font-size: 1.35rem; font-weight: 600;
  font-family: 'Inter',sans-serif; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 1rem;
  transition: background 0.2s, border-color 0.2s, transform 0.2s;
}
.tej-btn-google:hover {
  background: rgba(255,255,255,0.09);
  border-color: rgba(255,255,255,0.22);
  transform: translateY(-1px);
}

/* ── Header auth chip ── */
.tej-header-chip {
  display: inline-flex; align-items: center; gap: 0.6rem;
  padding: 0.3rem 1rem 0.3rem 0.3rem;
  background: rgba(201,162,77,0.12);
  border: 1px solid rgba(201,162,77,0.3);
  border-radius: 20px; cursor: pointer;
  text-decoration: none; max-width: 14rem; overflow: hidden;
  transition: background 0.2s, box-shadow 0.2s;
}
.tej-header-chip:hover {
  background: rgba(201,162,77,0.2);
  box-shadow: 0 0 0 2px rgba(201,162,77,0.2);
}
.tej-chip-av {
  width: 2.6rem; height: 2.6rem; border-radius: 50%;
  background: rgb(201,162,77); color: #080808;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.15rem; font-weight: 800; flex-shrink: 0;
  font-family: 'Inter',sans-serif;
}
.tej-chip-img {
  width: 2.6rem; height: 2.6rem; border-radius: 50%; object-fit: cover; flex-shrink: 0;
}
.tej-chip-name {
  font-size: 1.2rem; font-weight: 600;
  color: rgb(245,239,230); white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis;
  font-family: 'Inter',sans-serif;
}

@media (max-width: 480px) {
  .tej-card { padding: 2.4rem 2rem; border-radius: 18px 18px 0 0; }
  #tejAuthModal { align-items: flex-end; padding: 0; }
  #tejAuthModal.is-open .tej-card { transform: translateY(0); border-radius: 18px 18px 0 0; }
  .tej-card { transform: translateY(100%); }
}
    `;
    document.head.appendChild(s);
  }

  // ── Public API ──────────────────────────────────────────────────
  window.TejAuth = {
    open: openModal,
    close: closeModal,
    signOut: () => auth?.signOut().then(() => { localStorage.removeItem('tejasvin_user'); stopTracking(); })
  };

})();
