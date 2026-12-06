/* Application entry: hash router, session handling and event wiring. */
(function (TA) {
  'use strict';

  const { $, esc, initials, titleCase, toast, setMessage, downloadCsv } = TA.ui;
  const C = TA.content;
  const CONFIG_KEY = 'techassist.connection';
  const landingHash = location.hash; // captured before the auth library rewrites it
  const NEEDS_BACKEND = 'Connect your Supabase project first using the setup box on this page.';

  function storedConnection() {
    try {
      return JSON.parse(localStorage.getItem(CONFIG_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  // js/config.js provides defaults; a connection saved from the sign-in page overrides them.
  const cfg = { ...(window.TA_CONFIG || {}), ...storedConnection() };
  const liveConfigured =
    /^https:\/\/[\w.-]+\.supabase\.co$/.test(cfg.SUPABASE_URL || '') && (cfg.SUPABASE_ANON_KEY || '').length > 20;
  const store = liveConfigured && window.supabase ? TA.createLiveStore(cfg) : null;

  let S = null; // workspace data for the signed-in user
  let stopRealtime = null;
  let routeToken = 0;
  const SKIP_LIVE_REFRESH = ['assistant', 'new-ticket'];

  // ---------- helpers ----------
  const go = (hash) => {
    if (location.hash === hash) route();
    else location.hash = hash;
  };
  const showView = (name) =>
    ['site', 'auth', 'workspace'].forEach((id) => $(id).classList.toggle('hidden', id !== name));
  const parseRoute = () => location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  const isFormField = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');

  async function refresh() {
    S = await store.load();
  }

  function startRealtime() {
    if (stopRealtime) stopRealtime();
    let timer = null;
    stopRealtime = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!S) return;
        try {
          await refresh();
          updateChrome();
          const page = parseRoute()[1] || 'dashboard';
          if (parseRoute()[0] === 'app' && !SKIP_LIVE_REFRESH.includes(page) && !isFormField()) await route(true);
        } catch (e) {
          /* keep showing the last good data */
        }
      }, 400);
    });
  }

  async function guarded(task, successMessage) {
    try {
      await task();
      if (successMessage) toast(successMessage);
    } catch (err) {
      toast(err.message || 'Something went wrong.');
    }
    await refresh().catch(() => {});
    await route(true);
  }

  // ---------- routing ----------
  async function route(keepScroll = false) {
    const parts = parseRoute();
    const token = ++routeToken;
    $('site-nav').classList.remove('open');
    try {
      if (parts[0] === 'app' && !store) return go('#/login');
      if (parts[0] === 'app') return await renderWorkspace(parts[1] || 'dashboard', parts[2], token, keepScroll);
      if (['login', 'signup', 'reset-password'].includes(parts[0]))
        return renderAuth(parts[0] === 'reset-password' ? 'reset' : parts[0]);
      return renderSite(parts);
    } catch (err) {
      toast(err.message || 'Something went wrong.');
    }
  }

  function renderSite(parts) {
    const P = TA.sitePages;
    const [a, b] = parts;
    const pages = {
      '': () => P.home(),
      platform: () => P.platform(),
      solutions: () => P.solutions(),
      pricing: () => P.pricing(),
      about: () => P.about(),
      contact: () => P.contact(),
      privacy: () => P.legal('privacy'),
      terms: () => P.legal('terms'),
      pulse: () => (b ? P.pulsePost(b) : P.pulse()),
      knowledge: () => (b ? P.guide(b) : P.knowledge()),
    };
    const page = (pages[a || ''] || P.notFound)();
    showView('site');
    $('site-main').innerHTML = page.html;
    document.title = page.title;
    renderSiteChrome(a || '');
    window.scrollTo(0, 0);
  }

  function renderSiteChrome(active) {
    $('site-nav').innerHTML = C.nav
      .map(([id, label]) => `<a href="#/${id}" class="${active === id ? 'active' : ''}">${label}</a>`)
      .join('');
    $('site-cta').innerHTML = S
      ? '<a class="btn primary" href="#/app/dashboard">Open workspace</a>'
      : '<a class="btn ghost" href="#/login">Sign in</a><a class="btn primary" href="#/signup">Get started</a>';
    $('site-footer').innerHTML = `
      <div class="wrap footer-grid">
        <div><a class="site-brand" href="#/"><img src="assets/logo-mark.jpg" alt="" /><span>TECH <b>ASSIST</b></span></a><p class="muted">${C.brand.slogan}<br>${C.brand.tagline}</p></div>
        <div><h4>Product</h4><a href="#/platform">Platform</a><a href="#/solutions">Solutions</a><a href="#/pricing">Pricing</a></div>
        <div><h4>Learn</h4><a href="#/pulse">Pulse</a><a href="#/knowledge">Knowledge</a></div>
        <div><h4>Company</h4><a href="#/about">About</a><a href="#/contact">Contact</a><a href="#/login">Sign in</a></div>
        <div><h4>Legal</h4><a href="#/privacy">Privacy policy</a><a href="#/terms">Terms of service</a></div>
      </div>
      <div class="wrap footer-base">© ${new Date().getFullYear()} ${C.brand.name}. All rights reserved.</div>`;
  }

  function renderAuth(tab) {
    if (S && tab !== 'reset') return go('#/app/dashboard');
    if (tab === 'reset' && !S) return go('#/login');
    showView('auth');
    $('auth').innerHTML = TA.sitePages.authPage(tab, { configured: Boolean(store) });
    const titles = { login: 'Sign in', signup: 'Create account', reset: 'Set a new password' };
    document.title = `${titles[tab]} | Tech Assist`;
    window.scrollTo(0, 0);
  }

  async function renderWorkspace(page, arg, token, keepScroll) {
    if (!S) {
      sessionStorage.setItem('ta.next', location.hash);
      return go('#/login');
    }
    if (!TA.appPages.canOpen(page, S.profile.role)) return go('#/app/dashboard');
    const y = window.scrollY;
    const view = await TA.appPages.render(page, arg, S, store);
    if (token !== routeToken) return; // a newer navigation replaced this one
    showView('workspace');
    $('page-kicker').textContent = view.kicker;
    $('page-title').innerHTML = view.title;
    $('page-content').innerHTML = view.html;
    document.title = `${$('page-title').textContent} | Tech Assist`;
    updateChrome(page);
    window.scrollTo(0, keepScroll ? y : 0);
  }

  function updateChrome(activePage) {
    if (!S) return;
    const page = activePage || parseRoute()[1] || 'dashboard';
    const role = S.profile.role;
    $('navigation').innerHTML = TA.appPages.NAV.filter((n) => n[3].includes(role))
      .map(
        ([id, icon, label]) =>
          `<a class="nav-link ${page === id ? 'active' : ''}" href="#/app/${id}"><span class="nav-icon">${icon}</span><span>${label}</span></a>`,
      )
      .join('');
    const name = S.profile.full_name || S.user.email;
    $('user-name').textContent = name;
    $('user-role').textContent = role === 'it' ? 'IT support' : role;
    $('user-avatar').textContent = initials(name);
    $('org-name').textContent = (S.org && S.org.name) || 'Workspace';
    const unread = S.notifications.filter((n) => !n.read).length;
    $('notification-count').textContent = unread > 9 ? '9+' : unread;
    $('notification-count').classList.toggle('hidden', !unread);
  }

  // ---------- authentication ----------
  async function afterAuth() {
    await refresh();
    startRealtime();
    const next = sessionStorage.getItem('ta.next');
    sessionStorage.removeItem('ta.next');
    go(next && next.startsWith('#/app') ? next : '#/app/dashboard');
  }

  async function signInWith(email, password, messageId) {
    setMessage(messageId, 'Signing in…');
    try {
      await store.signIn(email, password);
      await afterAuth();
    } catch (err) {
      setMessage(messageId, err.message || 'Could not sign in.');
    }
  }

  async function signOut() {
    if (stopRealtime) stopRealtime();
    stopRealtime = null;
    await store.signOut();
    S = null;
    go('#/');
    toast('You have signed out.');
  }

  // ---------- dialogs ----------
  function openTicketDialog(service = '') {
    if (!S) {
      sessionStorage.setItem('ta.next', '#/app/new-ticket');
      toast('Sign in to start a request.');
      return go('#/login');
    }
    $('ticket-form').reset();
    $('ticket-message').textContent = '';
    if (service) {
      const word = service.toLowerCase().split(' ')[0];
      const option = [...$('ticket-category').options].find((o) => o.text.toLowerCase().includes(word));
      if (option) $('ticket-category').value = option.value;
    }
    $('ticket-dialog').showModal();
  }

  // ---------- click actions ----------
  const actions = {
    'toggle-menu'(el) {
      const open = $('site-nav').classList.toggle('open');
      el.setAttribute('aria-expanded', String(open));
    },
    'new-ticket': (el) => openTicketDialog(el.dataset.service),
    'close-dialog': (el) => el.closest('dialog').close(),
    signout: signOut,
    'toggle-password'(el) {
      const input = $(el.dataset.target);
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      el.textContent = reveal ? 'Hide' : 'Show';
      el.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
    },
    async refresh() {
      await refresh();
      await route(true);
      toast('Workspace refreshed.');
    },
    export: () =>
      downloadCsv('tech-assist-service-requests.csv', [
        ['ID', 'Title', 'Category', 'Priority', 'Status', 'Requester', 'Assignee', 'Created', 'Service deadline'],
        ...S.tickets.map((t) => [
          t.id,
          t.title,
          t.category,
          t.priority,
          t.status,
          nameFor(t.requester_id),
          nameFor(t.assignee_id),
          t.created_at,
          t.sla_due_at,
        ]),
      ]),
    'add-device'() {
      $('device-form').reset();
      $('device-message').textContent = '';
      $('device-dialog').showModal();
    },
    'schedule-device'(el) {
      const date = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      return guarded(
        () => store.updateDevice(el.dataset.id, { next_service: date }),
        `Maintenance scheduled for ${date}.`,
      );
    },
    'read-all': () => guarded(() => store.markAllRead()),
    async 'forgot-password'() {
      if (!store) return setMessage('login-message', NEEDS_BACKEND);
      const email = $('login-email').value.trim();
      if (!email) return setMessage('login-message', 'Enter your email address first.');
      try {
        await store.resetPassword(email);
        setMessage('login-message', 'If the account exists, reset instructions have been sent.', true);
      } catch (err) {
        setMessage('login-message', err.message);
      }
    },
    'upgrade-request': () =>
      guarded(
        () =>
          store.createTicket({
            title: 'Plan upgrade request: Business',
            description: `Please contact ${S.profile.full_name || S.user.email} about upgrading ${S.org.name} to the Business plan.`,
            category: 'Other',
            priority: 'medium',
          }),
        'Upgrade request sent. We will be in touch.',
      ),
  };

  const nameFor = (id) => {
    const p = S.people.find((x) => x.user_id === id);
    return (p && (p.full_name || p.email)) || 'Unassigned';
  };

  // ---------- form handlers ----------
  const forms = {
    'login-form'() {
      if (!store) return setMessage('login-message', NEEDS_BACKEND);
      return signInWith($('login-email').value.trim(), $('login-password').value, 'login-message');
    },

    'connect-form'() {
      const url = $('connect-url').value.trim().replace(/\/$/, '');
      const key = $('connect-key').value.trim();
      if (!/^https:\/\/[\w.-]+\.supabase\.co$/.test(url) || key.length < 20) {
        return setMessage(
          'connect-message',
          'Enter a valid project URL (https://your-project.supabase.co) and the anon key.',
        );
      }
      try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify({ SUPABASE_URL: url, SUPABASE_ANON_KEY: key }));
      } catch (e) {
        return setMessage(
          'connect-message',
          'Your browser blocked local storage. Put the values in js/config.js instead.',
        );
      }
      setMessage('connect-message', 'Connected. Reloading…', true);
      location.reload();
    },

    async 'reset-form'() {
      const password = $('reset-password').value;
      if (password !== $('reset-confirm').value) return setMessage('reset-message', 'The two passwords do not match.');
      setMessage('reset-message', 'Saving…');
      try {
        await store.updatePassword(password);
        await afterAuth();
        toast('Your password has been updated.');
      } catch (err) {
        setMessage('reset-message', err.message || 'Could not update the password.');
      }
    },

    async 'signup-form'() {
      if (!store) return setMessage('signup-message', NEEDS_BACKEND);
      const password = $('signup-password').value;
      if (password !== $('signup-confirm').value)
        return setMessage('signup-message', 'The two passwords do not match.');
      if (!$('signup-terms').checked)
        return setMessage('signup-message', 'Please accept the Terms and Privacy policy.');
      setMessage('signup-message', 'Creating your secure account…');
      try {
        const email = $('signup-email').value.trim();
        const user = await store.signUp({
          name: $('signup-name').value.trim(),
          org: $('signup-org').value.trim(),
          email,
          password,
        });
        if (!user) {
          return setMessage(
            'signup-message',
            `Account created. We sent a confirmation link to ${email}. Open it, then sign in.`,
            true,
          );
        }
        await afterAuth();
      } catch (err) {
        setMessage('signup-message', err.message || 'Could not create the account.');
      }
    },

    async 'ticket-form'() {
      const file = $('ticket-file').files[0];
      if (file && file.size > (cfg.MAX_UPLOAD_BYTES || 5242880))
        return setMessage('ticket-message', 'Attachment must be 5 MB or smaller.');
      setMessage('ticket-message', 'Submitting request…');
      try {
        await store.createTicket(
          {
            title: $('ticket-title').value.trim(),
            description: $('ticket-description').value.trim(),
            category: $('ticket-category').value,
            priority: $('ticket-priority').value,
          },
          file,
        );
      } catch (err) {
        if (!/^Request saved/.test(err.message)) return setMessage('ticket-message', err.message);
        toast(err.message);
      }
      $('ticket-dialog').close();
      toast('Your service request has been submitted.');
      await refresh();
      go('#/app/tickets');
    },

    async 'device-form'() {
      try {
        await store.addDevice({ name: $('device-name').value.trim(), os: $('device-os').value.trim() || null });
        $('device-dialog').close();
        await guarded(async () => {}, 'Device added.');
      } catch (err) {
        setMessage('device-message', err.message);
      }
    },

    async 'chat-form'() {
      const input = $('chat-input');
      const question = input.value.trim();
      if (!question) return;
      const history = $('chat-history');
      const add = (text, cls) => {
        const bubble = document.createElement('div');
        bubble.className = 'chat-message ' + cls;
        bubble.textContent = text;
        history.appendChild(bubble);
        history.scrollTop = history.scrollHeight;
        return bubble;
      };
      add(question, 'user');
      input.value = '';
      const pending = add('Thinking…', '');
      try {
        pending.textContent = await store.ask(question);
      } catch (err) {
        pending.textContent = `The assistant is unavailable right now: ${err.message} You can still raise a service request.`;
      }
      history.scrollTop = history.scrollHeight;
    },

    async 'announcement-form'() {
      try {
        await store.addAnnouncement($('announcement-body').value.trim());
        await guarded(async () => {}, 'Announcement published.');
      } catch (err) {
        setMessage('announcement-message', err.message);
      }
    },

    async 'invite-form'() {
      const email = $('invite-email').value.trim().toLowerCase();
      try {
        await store.createInvite(email, $('invite-role').value);
        $('invite-email').value = '';
        setMessage(
          'invite-message',
          `Invitation created for ${email}. Ask them to register with this exact email address.`,
          true,
        );
      } catch (err) {
        setMessage('invite-message', err.message);
      }
    },

    async 'contact-form'(form) {
      if (!store)
        return setMessage('contact-status', `Messages are not connected yet. Please email us at ${C.contact.email}.`);
      setMessage('contact-status', 'Sending…');
      try {
        await store.contact({
          name: $('contact-name').value.trim(),
          email: $('contact-email').value.trim(),
          topic: $('contact-topic').value,
          message: $('contact-message').value.trim(),
        });
        form.reset();
        setMessage('contact-status', 'Thank you. Your message has been received and we will reply soon.', true);
      } catch (err) {
        setMessage('contact-status', 'Your message could not be sent. Please try again or email us directly.');
      }
    },

    'comment-form': (form) =>
      guarded(() => store.addComment(form.dataset.ticket, $('comment-body').value.trim()), 'Message sent.'),
  };

  function applyTicketFilter() {
    const list = TA.appPages.filterTickets(
      S.tickets,
      ($('ticket-search').value || '').toLowerCase(),
      $('ticket-filter').value,
    );
    $('ticket-table').innerHTML = TA.appPages.ticketTable(S, list);
  }

  function updateStrength(value) {
    const el = $('password-strength');
    if (!el) return;
    let score = 0;
    if (value.length >= 8) score++;
    if (value.length >= 12) score++;
    if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;
    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];
    el.textContent = value ? `Password strength: ${labels[score]}` : '';
    el.dataset.level = String(score);
  }

  function bindEvents() {
    window.addEventListener('hashchange', () => route());

    document.addEventListener('click', async (event) => {
      const el = event.target.closest('[data-action]');
      if (!el || !actions[el.dataset.action]) return;
      try {
        await actions[el.dataset.action](el, event);
      } catch (err) {
        toast(err.message || 'Something went wrong.');
      }
    });

    document.addEventListener('submit', async (event) => {
      const handler = forms[event.target.id];
      if (!handler) return;
      event.preventDefault();
      try {
        await handler(event.target);
      } catch (err) {
        toast(err.message || 'Something went wrong.');
      }
    });

    document.addEventListener('change', (event) => {
      const t = event.target;
      if (t.matches('[data-status-ticket]'))
        guarded(() => store.updateTicket(t.dataset.statusTicket, { status: t.value }), 'Request status updated.');
      else if (t.matches('[data-assignee-ticket]'))
        guarded(
          () => store.updateTicket(t.dataset.assigneeTicket, { assignee_id: t.value || null }),
          'Technician updated.',
        );
      else if (t.matches('[data-role-user]'))
        guarded(() => store.setRole(t.dataset.roleUser, t.value), 'Member role updated.');
      else if (t.id === 'ticket-filter') applyTicketFilter();
    });

    document.addEventListener('input', (event) => {
      if (event.target.id === 'signup-password' || event.target.id === 'reset-password')
        updateStrength(event.target.value);
      if (event.target.id === 'ticket-search') applyTicketFilter();
    });
  }

  let started = false;

  async function init() {
    if (started) return;
    started = true;
    bindEvents();
    // Email confirmation and password-reset links return here with tokens in the URL.
    const params = new URLSearchParams(landingHash.replace(/^#\/?/, ''));
    const isCallback = Boolean(store) && (params.has('access_token') || params.has('error_description'));
    if (store) {
      try {
        if (await store.init()) {
          await refresh();
          startRealtime();
        }
      } catch (err) {
        S = null;
      }
    }
    if (isCallback) {
      history.replaceState(null, '', location.pathname + location.search);
      if (params.get('error_description')) {
        toast(params.get('error_description'));
        return go('#/login');
      }
      return go(params.get('type') === 'recovery' ? '#/reset-password' : S ? '#/app/dashboard' : '#/login');
    }
    await route();
  }

  document.addEventListener('DOMContentLoaded', init);
})((window.TA = window.TA || {}));
