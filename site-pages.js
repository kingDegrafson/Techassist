/* Public website pages. Each function returns { title, html } for one route. */
(function (TA) {
  'use strict';

  const { esc } = TA.ui;
  const C = TA.content;

  const button = (href, label, cls = 'secondary') => `<a class="btn ${cls}" href="${href}">${label}</a>`;
  const section = (inner, cls = '') => `<section class="section ${cls}"><div class="wrap">${inner}</div></section>`;
  const sectionHead = (kicker, title, lead = '') =>
    `<div class="section-head"><span class="eyebrow">${kicker}</span><h2>${title}</h2>${lead ? `<p>${lead}</p>` : ''}</div>`;
  const pageHero = (kicker, title, lead) =>
    `<section class="page-hero"><div class="wrap"><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${lead}</p></div></section>`;
  const featureCard = ([icon, title, text]) =>
    `<article class="feature-card"><span class="feature-icon">${icon}</span><h3>${title}</h3><p>${text}</p></article>`;
  const crumbs = (items) =>
    `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([href, label]) => (href ? `<a href="${href}">${label}</a>` : `<span>${label}</span>`)).join(' / ')}</nav>`;

  const ctaBand = () =>
    section(
      `<div class="cta-band"><div><h2>Ready to run technology with confidence?</h2><p>Create a free workspace in minutes and bring every request into one place.</p></div><div class="cta-actions">${button('#/signup', 'Start free', 'primary')}${button('#/contact', 'Talk to us', 'ghost')}</div></div>`,
    );

  const guideCard = (g) =>
    `<a class="card-link" href="#/knowledge/${g.slug}"><span class="eyebrow">${g.category}</span><h3>${g.title}</h3><p>${g.summary}</p><span class="more">Read guide →</span></a>`;
  const pulseCard = (p) =>
    `<a class="card-link" href="#/pulse/${p.slug}"><span class="eyebrow">${p.tag} · ${p.minutes} min</span><h3>${p.title}</h3><p>${p.summary}</p><span class="more">Read briefing →</span></a>`;

  const home = () => ({
    title: `${C.brand.name} | ${C.brand.tagline}`,
    html: `
      <section class="hero"><div class="wrap hero-grid">
        <div>
          <span class="eyebrow">REPORT · TRACK · RESOLVE</span>
          <h1>Technology that looks after itself, and the people who rely on it.</h1>
          <p class="lead">Tech Assist is the intelligent service layer for modern organisations: one place to raise requests, follow progress, manage devices and prevent the next problem.</p>
          <div class="hero-actions">${button('#/signup', 'Start free', 'primary')}${button('#/platform', 'Explore the platform', 'ghost')}</div>
          <p class="hero-note">${C.brand.slogan}</p>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <img src="assets/logo.jpg" alt="">
          <div class="mini-card"><b>Request #4</b><span>Suspicious email reported</span><i class="pill high">High</i></div>
          <div class="mini-card second"><b>Request #2</b><span>Printer back online</span><i class="pill resolved">Resolved</i></div>
        </div>
      </div></section>
      ${section(
        sectionHead(
          'HOW IT WORKS',
          'Three words. One calm service desk.',
          'Every part of Tech Assist is built around a simple loop.',
        ) + `<div class="grid grid-3">${C.pillars.map(featureCard).join('')}</div>`,
      )}
      ${section(
        sectionHead('THE PLATFORM', 'Everything your technology team needs, nothing it does not.') +
          `<div class="grid grid-4">${C.capabilities.slice(0, 4).map(featureCard).join('')}</div><p class="center">${button('#/platform', 'See all capabilities')}</p>`,
        'alt',
      )}
      ${section(`<div class="vision"><span class="eyebrow">OUR VISION</span><blockquote>Every organisation should be able to rely on its technology as easily as it relies on electricity.</blockquote>${button('#/about', 'Read our story', 'ghost')}</div>`)}
      ${section(
        sectionHead('SOLUTIONS', 'Support for the whole technology journey') +
          `<div class="grid grid-4">${C.services.slice(0, 4).map(featureCard).join('')}</div><p class="center">${button('#/solutions', 'Browse all solutions')}</p>`,
        'alt',
      )}
      ${section(
        sectionHead('TECH ASSIST PULSE', 'Short briefings that keep your team ahead') +
          `<div class="grid grid-3">${C.pulse.slice(0, 3).map(pulseCard).join('')}</div>`,
      )}
      ${ctaBand()}`,
  });

  const platform = () => ({
    title: 'Platform | Tech Assist',
    html:
      pageHero(
        'THE PLATFORM',
        'One platform for requests, devices, people and insight.',
        'Tech Assist brings the whole technology service lifecycle into a single, secure workspace.',
      ) +
      section(`<div class="grid grid-4">${C.capabilities.map(featureCard).join('')}</div>`) +
      section(
        sectionHead('ROLES', 'A workspace that fits each person') +
          `<div class="grid grid-3">
          <article class="feature-card"><h3>Employees</h3><p>Report problems, follow progress, get guidance and read announcements.</p></article>
          <article class="feature-card"><h3>IT support</h3><p>Work the queue, assign technicians, manage devices and schedule maintenance.</p></article>
          <article class="feature-card"><h3>Administrators</h3><p>Manage people and roles, publish updates and review organisation-wide analytics.</p></article>
        </div>`,
        'alt',
      ) +
      ctaBand(),
  });

  const solutions = () => ({
    title: 'Solutions | Tech Assist',
    html:
      pageHero(
        'SOLUTIONS',
        'Expert help across the full technology stack.',
        'Choose a service to start a request. Your team follows up through a tracked ticket.',
      ) +
      section(
        `<div class="grid grid-3">${C.services
          .map(
            ([icon, name, text]) =>
              `<article class="feature-card"><span class="feature-icon">${icon}</span><h3>${name}</h3><p>${text}</p><button class="link-button" type="button" data-action="new-ticket" data-service="${esc(name)}">Request this service →</button></article>`,
          )
          .join('')}</div>`,
      ) +
      ctaBand(),
  });

  const pulse = () => ({
    title: 'Pulse | Tech Assist',
    html:
      pageHero(
        'TECH ASSIST PULSE',
        'Briefings for people who run on technology.',
        'Short, practical reads on security, operations and digital skills.',
      ) + section(`<div class="grid grid-2">${C.pulse.map(pulseCard).join('')}</div>`),
  });

  const pulsePost = (slug) => {
    const p = C.pulse.find((x) => x.slug === slug);
    if (!p) return notFound();
    const others = C.pulse.filter((x) => x.slug !== slug).slice(0, 2);
    return {
      title: `${p.title} | Pulse`,
      html:
        section(
          `${crumbs([
            ['#/', 'Home'],
            ['#/pulse', 'Pulse'],
            [null, p.tag],
          ])}<article class="article"><span class="eyebrow">${p.tag} · ${p.minutes} min read</span><h1>${p.title}</h1><p class="lead">${p.summary}</p>${p.body.map((t) => `<p>${t}</p>`).join('')}<p class="article-cta">${button('#/signup', 'Bring this discipline to your team', 'primary')}</p></article>`,
        ) +
        section(
          sectionHead('KEEP READING', 'More briefings') +
            `<div class="grid grid-2">${others.map(pulseCard).join('')}</div>`,
          'alt',
        ),
    };
  };

  const knowledge = () => ({
    title: 'Knowledge | Tech Assist',
    html:
      pageHero(
        'KNOWLEDGE HUB',
        'Fix it yourself, safely.',
        'Practical guides for common technology and security problems.',
      ) +
      section(`<div class="grid grid-3">${C.guides.map(guideCard).join('')}</div>`) +
      ctaBand(),
  });

  const guide = (slug, inApp = false) => {
    const g = C.guides.find((x) => x.slug === slug);
    if (!g) return notFound();
    const base = inApp ? '#/app/knowledge' : '#/knowledge';
    const body = `${
      inApp
        ? crumbs([
            ['#/app/knowledge', 'Knowledge hub'],
            [null, g.category],
          ])
        : crumbs([
            ['#/', 'Home'],
            ['#/knowledge', 'Knowledge'],
            [null, g.category],
          ])
    }
      <article class="article"><span class="eyebrow">${g.category}</span><h1>${g.title}</h1><p class="lead">${g.summary}</p>
      <ol class="steps">${g.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <div class="notice"><b>When to escalate.</b> ${g.escalate}</div>
      <p class="article-cta">${inApp ? `<button class="btn primary" type="button" data-action="new-ticket">Raise a service request</button>` : button('#/signup', 'Get help from our team', 'primary')} ${button(base, 'All guides')}</p></article>`;
    return { title: `${g.title} | Knowledge`, html: inApp ? body : section(body) };
  };

  const pricing = () => ({
    title: 'Pricing | Tech Assist',
    html:
      pageHero(
        'PRICING',
        'Start free. Grow when you are ready.',
        `Prices are shown in ${C.currency}. Basic reporting and tracking always stay free.`,
      ) +
      section(
        `<div class="grid grid-3">${C.plans
          .map(
            (p) => `
        <article class="plan ${p.featured ? 'featured' : ''}">
          ${p.featured ? '<span class="pill in_progress">Most popular</span>' : ''}
          <h3>${p.name}</h3><p class="muted">${p.note}</p>
          <div class="price">${/^\d/.test(p.price) ? C.currency + ' ' : ''}${p.price}<small>${p.unit}</small></div>
          <ul>${p.features.map((f) => `<li>${f}</li>`).join('')}</ul>
          ${button(p.cta[1], p.cta[0], p.featured ? 'primary' : 'secondary')}
        </article>`,
          )
          .join('')}</div>`,
      ) +
      section(
        sectionHead('QUESTIONS', 'Frequently asked') +
          `<div class="faq">${C.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`,
        'alt',
      ),
  });

  const about = () => ({
    title: 'About | Tech Assist',
    html:
      pageHero(
        'ABOUT TECH ASSIST',
        'Making dependable technology the default.',
        'We are building the intelligent service layer that keeps organisations running, learning and secure.',
      ) +
      section(
        sectionHead('OUR PRINCIPLES', 'What we stand for') +
          `<div class="grid grid-4">${C.principles.map(([t, d]) => `<article class="feature-card"><h3>${t}</h3><p>${d}</p></article>`).join('')}</div>`,
      ) +
      section(
        sectionHead('ROADMAP', 'Where we are heading') +
          `<div class="grid grid-3">${C.roadmap.map(([when, items]) => `<article class="feature-card"><span class="eyebrow">${when.toUpperCase()}</span><ul class="tick">${items.map((i) => `<li>${i}</li>`).join('')}</ul></article>`).join('')}</div>`,
        'alt',
      ) +
      ctaBand(),
  });

  const contact = () => ({
    title: 'Contact | Tech Assist',
    html:
      pageHero(
        'CONTACT',
        'Tell us what you are building.',
        'Questions, demos or partnerships: we read every message.',
      ) +
      section(`<div class="contact-grid">
        <form id="contact-form" class="panel">
          <label for="contact-name">Your name</label><input id="contact-name" required minlength="2" maxlength="120" autocomplete="name">
          <label for="contact-email">Email</label><input id="contact-email" type="email" required maxlength="200" autocomplete="email">
          <label for="contact-topic">Topic</label>
          <select id="contact-topic"><option>General</option><option>Product demo</option><option>Pricing</option><option>Partnership</option><option>Support</option></select>
          <label for="contact-message">Message</label><textarea id="contact-message" rows="5" required minlength="10" maxlength="3000"></textarea>
          <p id="contact-status" class="form-message" aria-live="polite"></p>
          <button class="btn primary" type="submit">Send message</button>
        </form>
        <aside class="panel"><h3>Other ways to reach us</h3><p class="muted">Email <a href="mailto:${C.contact.email}">${C.contact.email}</a></p>
          <p class="muted">Already a customer? ${button('#/login', 'Sign in to raise a request', 'secondary')}</p></aside>
      </div>`),
  });

  const legal = (kind) => {
    const isPrivacy = kind === 'privacy';
    return {
      title: `${isPrivacy ? 'Privacy policy' : 'Terms of service'} | Tech Assist`,
      html: section(`<article class="article"><span class="eyebrow">LEGAL</span><h1>${isPrivacy ? 'Privacy policy' : 'Terms of service'}</h1>
        <div class="notice">${C.legal.draftNotice}</div>
        ${C.legal[kind].map(([h, t]) => `<h3>${h}</h3><p>${t}</p>`).join('')}
        <p class="article-cta">${button(isPrivacy ? '#/terms' : '#/privacy', isPrivacy ? 'Terms of service' : 'Privacy policy')} ${button('#/contact', 'Contact us')}</p></article>`),
    };
  };

  function notFound() {
    return {
      title: 'Page not found | Tech Assist',
      html: section(
        `<div class="center"><span class="eyebrow">404</span><h1>We could not find that page</h1><p class="muted">It may have moved. Try one of these instead.</p><p>${button('#/', 'Home', 'primary')} ${button('#/platform', 'Platform')} ${button('#/contact', 'Contact')}</p></div>`,
      ),
    };
  }

  function passwordField(id, label, autocomplete, placeholder, minlength = 0) {
    return `<label for="${id}">${label}</label>
      <div class="password-field"><input id="${id}" type="password" autocomplete="${autocomplete}" placeholder="${placeholder}" required ${minlength ? `minlength="${minlength}"` : ''}>
      <button class="toggle-pw" type="button" data-action="toggle-password" data-target="${id}" aria-label="Show password">Show</button></div>`;
  }

  const connectBox = () => `
    <form id="connect-form" class="connect-box">
      <b>One-time setup: connect your backend</b>
      <p class="muted">Accounts are stored in your own Supabase project. Run the SQL files in the <code>sql</code> folder, then paste the project details here (Project Settings → API). The anon key is designed to be public.</p>
      <label for="connect-url">Project URL</label><input id="connect-url" placeholder="https://your-project.supabase.co" required>
      <label for="connect-key">Anon (public) key</label><input id="connect-key" required autocomplete="off">
      <p id="connect-message" class="form-message" aria-live="polite"></p>
      <button class="btn primary" type="submit">Save and connect</button>
    </form>`;

  function authPage(tab, options = {}) {
    const configured = options.configured !== false;
    const forms = {
      login: `
        <form id="login-form" class="auth-form">
          <span class="eyebrow">WELCOME BACK</span><h2>Sign in to Tech Assist</h2><p class="muted">Access your organisation’s support workspace.</p>
          <label for="login-email">Work email</label><input id="login-email" type="email" autocomplete="email" placeholder="you@company.com" required>
          ${passwordField('login-password', 'Password', 'current-password', 'Your password')}
          <button class="btn primary full" type="submit">Sign in <span>→</span></button>
          <button class="text-button" type="button" data-action="forgot-password">Forgot password?</button>
          <p class="form-message" id="login-message" aria-live="polite"></p>
          <p class="switch-line">New to Tech Assist? <a href="#/signup">Create an account</a></p>
        </form>`,
      signup: `
        <form id="signup-form" class="auth-form">
          <span class="eyebrow">GET STARTED</span><h2>Create your account</h2><p class="muted">Set up your organisation in a minute. Invite your team afterwards.</p>
          <div class="form-grid">
            <div><label for="signup-name">Your full name</label><input id="signup-name" autocomplete="name" placeholder="e.g. Ama Mensah" required minlength="2"></div>
            <div><label for="signup-org">Organisation</label><input id="signup-org" autocomplete="organization" placeholder="e.g. Acme Services" required minlength="2"></div>
          </div>
          <label for="signup-email">Work email</label><input id="signup-email" type="email" autocomplete="email" placeholder="you@company.com" required>
          ${passwordField('signup-password', 'Create password', 'new-password', 'At least 8 characters', 8)}
          <p id="password-strength" class="strength" aria-live="polite"></p>
          ${passwordField('signup-confirm', 'Confirm password', 'new-password', 'Repeat your password', 8)}
          <label class="check-row"><input id="signup-terms" type="checkbox" required> <span>I agree to the <a href="#/terms">Terms</a> and <a href="#/privacy">Privacy policy</a>.</span></label>
          <small class="muted">Your first account becomes the organisation administrator. Invited teammates join with the role they were given.</small>
          <button class="btn primary full" type="submit">Create account <span>→</span></button>
          <p class="form-message" id="signup-message" aria-live="polite"></p>
          <p class="switch-line">Already registered? <a href="#/login">Sign in</a></p>
        </form>`,
      reset: `
        <form id="reset-form" class="auth-form">
          <span class="eyebrow">ACCOUNT RECOVERY</span><h2>Set a new password</h2><p class="muted">Choose a strong password you have not used elsewhere.</p>
          ${passwordField('reset-password', 'New password', 'new-password', 'At least 8 characters', 8)}
          <p id="password-strength" class="strength" aria-live="polite"></p>
          ${passwordField('reset-confirm', 'Confirm new password', 'new-password', 'Repeat your password', 8)}
          <button class="btn primary full" type="submit">Update password <span>→</span></button>
          <p class="form-message" id="reset-message" aria-live="polite"></p>
        </form>`,
    };
    return `
      <section class="auth-brand">
        <a class="brand-lockup" href="#/" aria-label="Tech Assist home"><img src="assets/logo.jpg" alt="Tech Assist logo"></a>
        <span class="eyebrow">REPORT · TRACK · RESOLVE</span>
        <h1>Your IT support.<br><em>Our priority.</em></h1>
        <p>One place to request technical help, work with trusted technicians and keep your organisation running.</p>
        <div class="auth-points"><span>✓ Secure organisation workspaces</span><span>✓ Live service request tracking</span><span>✓ Guided troubleshooting</span></div>
      </section>
      <section class="auth-panel">
        <a class="back-link" href="#/">← Back to website</a>
        ${configured ? '' : connectBox()}
        ${tab === 'reset' ? '' : `<div class="auth-tabs" role="tablist"><a class="tab ${tab === 'login' ? 'active' : ''}" href="#/login">Sign in</a><a class="tab ${tab === 'signup' ? 'active' : ''}" href="#/signup">Create account</a></div>`}
        ${forms[tab] || forms.login}
        <p class="auth-foot">Protected by encrypted connections and role-based access.</p>
      </section>`;
  }

  TA.sitePages = {
    home,
    platform,
    solutions,
    pulse,
    pulsePost,
    knowledge,
    guide,
    pricing,
    about,
    contact,
    legal,
    notFound,
    authPage,
  };
})((window.TA = window.TA || {}));
