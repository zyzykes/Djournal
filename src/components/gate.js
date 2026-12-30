import { isDemoMode, isSupabaseConfigured, signIn, signInDemo } from '../lib/auth.js';
import { MONTHS } from '../lib/data.js';
import { esc } from '../lib/dom.js';
import { asterisk, arrowRight, lock } from '../lib/icons.js';

export function renderSplash(root) {
  root.innerHTML = `
  <div class="splash" role="status" aria-live="polite">
    <div class="splash__inner">
      <div class="splash__mark">${asterisk}</div>
      <p class="mono splash__label">OPENING THE YEARBOOK</p>
    </div>
  </div>`;
}

function friendlyAuthError(error) {
  const message = String(error?.message || '');
  if (/invalid login credentials/i.test(message)) {
    return 'That email or password doesn’t match. Try again.';
  }
  if (/email not confirmed/i.test(message)) {
    return 'This email hasn’t been confirmed in Supabase yet.';
  }
  if (/rate limit|too many/i.test(message)) {
    return 'Too many attempts. Wait a moment, then try again.';
  }
  if (/failed to fetch|network/i.test(message)) {
    return 'Couldn’t reach the sign-in service. Check your connection and try again.';
  }
  return 'Couldn’t sign in. Please try again.';
}

function artChips() {
  const picks = [0, 1, 2, 4, 8, 9];
  const rotations = [-7, 4, -3, 6, -4, 5];
  return picks
    .map((index, slot) => {
      const month = MONTHS[index];
      return `
      <span class="gate__chip" style="background:${month.bg};color:${month.text};rotate:${rotations[slot]}deg">
        <span class="mono">${month.short}</span>
        <strong>${String(index + 1).padStart(2, '0')}</strong>
      </span>`;
    })
    .join('');
}

export function renderGate(root, { notice = '', onAuthenticated } = {}) {
  const loginEnabled = isSupabaseConfigured;

  root.innerHTML = `
  <div class="gate">
    <div class="gate__art" aria-hidden="true">
      <div class="gate__art-top mono">
        <span>MY YEAR, DAY BY DAY</span>
        <span>PRIVATE EDITION</span>
      </div>
      <div class="gate__art-stage">
        <span class="gate__ghost">ORDINARY DAYS</span>
        <div class="gate__wordmark">
          <strong class="gate__wordmark-main">MY YEAR,</strong>
          <span class="gate__wordmark-sub">DAY BY DAY.</span>
        </div>
        <span class="gate__asterisk">${asterisk}</span>
        <div class="gate__chips">${artChips()}</div>
      </div>
      <p class="gate__tagline">“Little things, ordinary days, unforgettable memories.”</p>
    </div>

    <div class="gate__panel">
      <div class="gate__panel-inner">
        <p class="eyebrow"><span class="eyebrow__dot"></span>PRIVATE YEARBOOK</p>
        <h1 class="gate__title">Welcome<br>back.</h1>
        <p class="gate__copy">This yearbook belongs to one person. Sign in to open your yearbook — day by day.</p>

        ${notice ? `<p class="auth-notice" role="alert">${esc(notice)}</p>` : ''}

        ${
          loginEnabled
            ? `
        <form class="auth-form" id="login-form" novalidate>
          <label class="field">
            <span class="field__label mono">EMAIL</span>
            <input class="field__input" id="login-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required />
          </label>
          <label class="field">
            <span class="field__label mono">PASSWORD</span>
            <input class="field__input" id="login-password" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required />
          </label>
          <p class="auth-form__error" id="login-error" role="alert" hidden></p>
          <button class="btn btn--yellow btn--full" id="login-submit" type="submit">Open the yearbook ${arrowRight}</button>
        </form>`
            : isDemoMode
              ? ''
              : `
        <div class="auth-notice auth-notice--info">
          <strong>Sign-in isn’t connected yet.</strong>
          <p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your environment, or enable local demo mode for a design preview. See <code>README.md</code>.</p>
        </div>`
        }

        ${
          isDemoMode
            ? `
        <div class="gate__demo">
          <div class="gate__demo-divider mono"><span>LOCAL PREVIEW</span></div>
          <button class="btn btn--ghost btn--full" id="demo-btn" type="button">Preview with sample notes ${arrowRight}</button>
          <p class="gate__hint mono">DEMO MODE · 10 SAMPLE JANUARY NOTES</p>
        </div>`
            : ''
        }

        <p class="gate__foot mono">${lock} PRIVATE · ONE ACCOUNT ONLY</p>
      </div>
    </div>
  </div>`;

  const form = root.querySelector('#login-form');
  if (form) {
    const emailInput = root.querySelector('#login-email');
    const passwordInput = root.querySelector('#login-password');
    const submitButton = root.querySelector('#login-submit');
    const errorBox = root.querySelector('#login-error');

    const showError = (message) => {
      errorBox.textContent = message;
      errorBox.hidden = false;
    };
    const hideError = () => {
      errorBox.hidden = true;
      errorBox.textContent = '';
    };
    const setBusy = (busy) => {
      submitButton.disabled = busy;
      submitButton.textContent = busy ? 'Opening…' : 'Open the yearbook';
      if (!busy) {
        submitButton.insertAdjacentHTML('beforeend', ` ${arrowRight}`);
      }
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideError();

      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (!email || !password) {
        showError('Enter both your email and password.');
        (email ? passwordInput : emailInput).focus();
        return;
      }

      setBusy(true);
      try {
        const { session, error } = await signIn(email, password);
        if (error) {
          setBusy(false);
          showError(friendlyAuthError(error));
          return;
        }
        if (session) onAuthenticated?.(session);
        setBusy(false);
      } catch {
        setBusy(false);
        showError('Couldn’t sign in. Please try again.');
      }
    });
  }

  const demoButton = root.querySelector('#demo-btn');
  if (demoButton) {
    demoButton.addEventListener('click', () => {
      const session = signInDemo();
      onAuthenticated?.(session);
    });
  }
}
