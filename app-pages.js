/* Signed-in workspace pages. Each page returns { kicker, title, html }. */
(function (TA) {
  'use strict';

  const { esc, titleCase, formatDate } = TA.ui;
  const C = TA.content;
  const ALL = ['employee', 'it', 'admin'];
  const STAFF = ['it', 'admin'];

  // [route, icon, label, roles that can see it]
  const NAV = [
    ['dashboard', '◫', 'Overview', ALL],
    ['new-ticket', '＋', 'New request', ALL],
    ['tickets', '▤', 'Service requests', ALL],
    ['assistant', '✧', 'Assistant', ALL],
    ['devices', '▣', 'Assets & maintenance', STAFF],
    ['knowledge', '▧', 'Knowledge hub', ALL],
    ['announcements', '◉', 'Announcements', ALL],
    ['team', '♙', 'Team', ['admin']],
    ['analytics', '▥', 'Analytics', STAFF],
    ['settings', '⚙', 'Plan & settings', ALL],
  ];
  const EXTRA_ROUTES = { notifications: ALL };

  const isDone = (t) => ['resolved', 'closed'].includes(t.status);
  const isOverdue = (t) => !isDone(t) && t.sla_due_at && new Date(t.sla_due_at) < new Date();
  const nameFor = (S, id) => {
    const p = S.people.find((x) => x.user_id === id);
    return (p && (p.full_name || p.email)) || 'Unassigned';
  };
  const isStaff = (S) => STAFF.includes(S.profile.role);

  function canOpen(page, role) {
    const entry = NAV.find((n) => n[0] === page);
    return entry ? entry[3].includes(role) : Boolean(EXTRA_ROUTES[page] && EXTRA_ROUTES[page].includes(role));
  }

  const statCard = (label, value, note, icon) =>
    `<article class="stat-card"><div class="stat-head"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></article>`;
  const heading = (title, text, action = '') =>
    `<div class="welcome-row"><div><h2>${title}</h2><p>${text}</p></div>${action}</div>`;
  const newRequestButton = (label = '＋ New request') =>
    `<button class="btn primary" type="button" data-action="new-ticket">${label}</button>`;
  const empty = (title, text) => `<div class="empty-state"><b>${title}</b>${text}</div>`;

  function ticketTable(S, items) {
    if (!items.length) return empty('No service requests', 'Requests and updates will appear here.');
    const staff = isStaff(S);
    const technicians = S.people.filter((p) => STAFF.includes(p.role));
    const rows = items
      .map(
        (t) => `
      <tr>
        <td><a class="row-link" href="#/app/tickets/${t.id}"><strong>#${t.id} · ${esc(t.title)}</strong></a><br><span class="muted">${esc(t.description.slice(0, 75))}${t.description.length > 75 ? '…' : ''}</span></td>
        <td>${esc(t.category)}</td>
        <td><span class="pill ${t.priority}">${titleCase(t.priority)}</span></td>
        <td><span class="pill ${t.status}">${titleCase(t.status)}</span></td>
        <td>${esc(nameFor(S, staff ? t.requester_id : t.assignee_id))}</td>
        ${staff ? `<td><select aria-label="Technician for request ${t.id}" data-assignee-ticket="${t.id}"><option value="">Unassigned</option>${technicians.map((p) => `<option value="${p.user_id}" ${t.assignee_id === p.user_id ? 'selected' : ''}>${esc(p.full_name || p.email)}</option>`).join('')}</select></td>` : ''}
        <td>${formatDate(t.created_at)}</td>
        ${staff ? `<td>${statusSelect(t)}</td>` : ''}
      </tr>`,
      )
      .join('');
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Request</th><th>Category</th><th>Priority</th><th>Status</th><th>${staff ? 'Requester' : 'Assigned to'}</th>${staff ? '<th>Technician</th>' : ''}<th>Created</th>${staff ? '<th>Update</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  const statusSelect = (t) =>
    `<select aria-label="Status for request ${t.id}" data-status-ticket="${t.id}">${['open', 'in_progress', 'resolved', 'closed'].map((s) => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${titleCase(s)}</option>`).join('')}</select>`;

  function dashboard(S) {
    const mine = S.tickets;
    const first = (S.profile.full_name || S.user.email).split(' ')[0];
    const announcements = S.announcements
      .slice(0, 3)
      .map(
        (a) =>
          `<div class="ticket-row"><div><b>${esc(a.body)}</b><small>${formatDate(a.created_at)}</small></div></div>`,
      )
      .join('');
    return {
      kicker: 'OVERVIEW',
      title: 'Overview',
      html: `${heading(`Hello, ${esc(first)}`, 'Here is what is happening in your support workspace.', newRequestButton('＋ New service request'))}
        <div class="stats-grid">
          ${statCard('Open requests', mine.filter((t) => t.status === 'open').length, 'Awaiting support', '◷')}
          ${statCard('In progress', mine.filter((t) => t.status === 'in_progress').length, 'Being worked on', '⚙')}
          ${statCard('Resolved', mine.filter(isDone).length, 'Completed requests', '✓')}
          ${statCard('Overdue', mine.filter(isOverdue).length, 'Past service deadline', '!')}
        </div>
        <div class="content-grid">
          <section class="panel"><div class="panel-head"><div><h3>Recent service requests</h3><p>Latest activity in your workspace</p></div><a class="link-button" href="#/app/tickets">View all →</a></div>${ticketTable(S, mine.slice(0, 5))}</section>
          <section class="panel"><div class="panel-head"><div><h3>Quick actions</h3><p>Get support without the wait</p></div></div>
            <div class="quick-grid">
              <button class="quick-action" type="button" data-action="new-ticket"><span>＋</span><strong>Report an issue</strong><small>Submit a request</small></button>
              <a class="quick-action" href="#/app/assistant"><span>✧</span><strong>Ask the assistant</strong><small>Guided troubleshooting</small></a>
              <a class="quick-action" href="#/app/knowledge"><span>▧</span><strong>Knowledge hub</strong><small>Self-service guides</small></a>
              <a class="quick-action" href="#/app/tickets"><span>▤</span><strong>Track requests</strong><small>Check progress</small></a>
            </div></section>
        </div>
        ${announcements ? `<section class="panel"><div class="panel-head"><h3>Latest announcements</h3><a class="link-button" href="#/app/announcements">All announcements →</a></div>${announcements}</section>` : ''}`,
    };
  }

  function serviceCatalogue() {
    return {
      kicker: 'SERVICES',
      title: 'New request',
      html: `${heading('What can we help you with?', 'Choose a service to start a request. Our team follows up through your ticket.')}
        <div class="service-grid">${C.services.map(([icon, name, text]) => `<article class="feature-card"><span class="feature-icon">${icon}</span><h3>${name}</h3><p>${text}</p><button class="link-button" type="button" data-action="new-ticket" data-service="${esc(name)}">Request service →</button></article>`).join('')}</div>`,
    };
  }

  function tickets(S, params) {
    const search = (params.q || '').toLowerCase();
    const filter = params.status || 'all';
    return {
      kicker: 'REQUEST CENTRE',
      title: 'Service requests',
      html: `${heading(isStaff(S) ? 'Organisation service queue' : 'Your service requests', 'Search, filter and follow every request from submission to resolution.', newRequestButton())}
        <div class="toolbar"><input id="ticket-search" class="field" placeholder="Search requests…" value="${esc(params.q || '')}" aria-label="Search requests">
          <select id="ticket-filter" class="field" aria-label="Filter by status"><option value="all">All statuses</option>${['open', 'in_progress', 'resolved', 'closed'].map((s) => `<option value="${s}" ${filter === s ? 'selected' : ''}>${titleCase(s)}</option>`).join('')}</select>
          ${isStaff(S) ? '<button class="btn secondary" type="button" data-action="export">Export CSV</button>' : ''}</div>
        <section class="panel" id="ticket-table">${ticketTable(S, filterTickets(S.tickets, search, filter))}</section>`,
    };
  }

  const filterTickets = (list, search, status) =>
    list.filter(
      (t) =>
        (status === 'all' || t.status === status) &&
        `${t.title} ${t.description} ${t.category}`.toLowerCase().includes(search),
    );

  async function ticketDetail(S, id, store) {
    const t = S.tickets.find((x) => String(x.id) === String(id));
    if (!t)
      return {
        kicker: 'REQUEST',
        title: 'Request not found',
        html: `${heading('Request not found', 'It may have been removed, or you may not have access to it.')}<a class="btn primary" href="#/app/tickets">Back to service requests</a>`,
      };
    const [comments, files] = await Promise.all([store.comments(t.id), store.attachments(t.id)]);
    const staff = isStaff(S);
    const technicians = S.people.filter((p) => STAFF.includes(p.role));
    return {
      kicker: `REQUEST #${t.id}`,
      title: esc(t.title),
      html: `<nav class="crumbs"><a href="#/app/tickets">Service requests</a> / <span>#${t.id}</span></nav>
        <div class="content-grid">
          <div>
            <section class="panel"><div class="panel-head"><h3>Description</h3><span><span class="pill ${t.priority}">${titleCase(t.priority)}</span> <span class="pill ${t.status}">${titleCase(t.status)}</span></span></div>
              <p class="prose">${esc(t.description)}</p>
              ${files.length ? `<h4>Attachments</h4>${files.map((f) => (f.url ? `<a class="link-button" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a>` : `<span class="pill">${esc(f.name)}</span>`)).join(' ')}` : ''}</section>
            <section class="panel"><div class="panel-head"><h3>Conversation</h3></div>
              ${comments.length ? comments.map((c) => `<div class="comment"><b>${esc(nameFor(S, c.author_id))}</b><small>${formatDate(c.created_at)}</small><p>${esc(c.body)}</p></div>`).join('') : empty('No messages yet', 'Add a note to keep everyone informed.')}
              <form id="comment-form" data-ticket="${t.id}"><label for="comment-body">Add a message</label><textarea id="comment-body" class="field" rows="3" required maxlength="2000"></textarea><button class="btn primary" type="submit" style="margin-top:10px">Send message</button></form></section>
          </div>
          <section class="panel"><div class="panel-head"><h3>Details</h3></div>
            <dl class="details"><dt>Category</dt><dd>${esc(t.category)}</dd><dt>Requester</dt><dd>${esc(nameFor(S, t.requester_id))}</dd>
              <dt>Technician</dt><dd>${staff ? `<select aria-label="Technician" data-assignee-ticket="${t.id}"><option value="">Unassigned</option>${technicians.map((p) => `<option value="${p.user_id}" ${t.assignee_id === p.user_id ? 'selected' : ''}>${esc(p.full_name || p.email)}</option>`).join('')}</select>` : esc(nameFor(S, t.assignee_id))}</dd>
              <dt>Status</dt><dd>${staff ? statusSelect(t) : titleCase(t.status)}</dd>
              <dt>Created</dt><dd>${formatDate(t.created_at)}</dd><dt>Service deadline</dt><dd>${formatDate(t.sla_due_at)}${isOverdue(t) ? ' <span class="pill high">Overdue</span>' : ''}</dd><dt>Channel</dt><dd>${esc(titleCase(t.channel || 'web'))}</dd></dl></section>
        </div>`,
    };
  }

  function assistant() {
    return {
      kicker: 'GUIDED SUPPORT',
      title: 'Assistant',
      html: `${heading('Your support assistant', 'Get first-step troubleshooting guidance. Serious incidents should always be raised with your IT team.')}
        <div class="notice">This assistant is an AI system and can make mistakes. Do not share passwords, verification codes, payment details or confidential personal information. For security incidents, raise a request immediately.</div>
        <section class="panel chat-box" style="margin-top:15px"><div id="chat-history" class="chat-history"><div class="chat-message">Hello! Tell me which device, app and error message you are seeing. I can suggest safe first steps and help you decide when to escalate.</div></div>
          <form id="chat-form" class="chat-compose"><input id="chat-input" class="field" required maxlength="2000" placeholder="Describe your technical issue…" aria-label="Your question"><button class="btn primary" type="submit">Send</button></form>
          <p class="muted">Not solved? ${'<button class="link-button" type="button" data-action="new-ticket">Raise a service request →</button>'}</p></section>`,
    };
  }

  function devices(S) {
    const rows = S.devices
      .map(
        (
          d,
        ) => `<tr><td><strong>${esc(d.name)}</strong></td><td>${esc(d.os || '—')}</td><td>${d.disk_free_gb ?? '—'}${d.disk_free_gb != null ? ' GB' : ''}</td>
      <td>${d.antivirus_ok == null ? '<span class="pill">n/a</span>' : `<span class="pill ${d.antivirus_ok ? 'resolved' : 'high'}">${d.antivirus_ok ? 'Protected' : 'Attention'}</span>`}</td>
      <td>${d.warranty_ends || '—'}</td><td>${formatDate(d.last_seen)}</td><td>${d.next_service || 'Not scheduled'} <button class="link-button" type="button" data-action="schedule-device" data-id="${d.id}">Schedule</button></td></tr>`,
      )
      .join('');
    return {
      kicker: 'ASSET MANAGEMENT',
      title: 'Assets & maintenance',
      html: `${heading('Device and asset management', 'Monitor equipment, security health and upcoming maintenance.', '<button class="btn primary" type="button" data-action="add-device">＋ Add device</button>')}
        <section class="panel">${S.devices.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Device</th><th>System</th><th>Disk free</th><th>Antivirus</th><th>Warranty</th><th>Last seen</th><th>Maintenance</th></tr></thead><tbody>${rows}</tbody></table></div>` : empty('No devices registered', 'Add computers and equipment to start tracking maintenance.')}</section>`,
    };
  }

  function knowledge() {
    return {
      kicker: 'SELF SERVICE',
      title: 'Knowledge hub',
      html: `${heading('Knowledge and cybersecurity hub', 'Practical guides for common technology and security problems.')}
        <div class="knowledge-grid">${C.guides.map((g) => `<a class="feature-card card-anchor" href="#/app/knowledge/${g.slug}"><span class="eyebrow">${g.category}</span><h3>${g.title}</h3><p>${g.summary}</p><span class="more">Read guide →</span></a>`).join('')}</div>`,
    };
  }

  function announcements(S) {
    const admin = S.profile.role === 'admin';
    return {
      kicker: 'COMMUNICATIONS',
      title: 'Announcements',
      html: `${heading('Organisation announcements', 'Updates and important notices from your administrators.')}
        ${admin ? `<section class="panel"><form id="announcement-form"><label for="announcement-body">Publish an announcement</label><textarea id="announcement-body" class="field" rows="3" required minlength="5" maxlength="1500" placeholder="Share an update with your organisation…"></textarea><button class="btn primary" style="margin-top:10px" type="submit">Publish announcement</button><p id="announcement-message" class="form-message"></p></form></section>` : ''}
        <section class="panel">${S.announcements.length ? S.announcements.map((a) => `<div class="ticket-row"><div><b>${esc(a.body)}</b><small>Published ${formatDate(a.created_at)}</small></div></div>`).join('') : empty('No announcements', 'Nothing has been published yet.')}</section>`,
    };
  }

  function team(S) {
    return {
      kicker: 'ADMINISTRATION',
      title: 'Team',
      html: `${heading('Team management', 'Invite teammates and manage access roles.')}
        <section class="panel"><form id="invite-form" class="form-grid"><div><label for="invite-email">Teammate email</label><input id="invite-email" class="field" type="email" required placeholder="colleague@company.com"></div>
          <div><label for="invite-role">Access role</label><select id="invite-role" class="field"><option value="employee">Employee</option><option value="it">IT support</option></select></div>
          <div><button class="btn primary" type="submit">Create invitation</button></div><p id="invite-message" class="form-message"></p></form></section>
        <section class="panel"><div class="panel-head"><h3>Organisation members</h3><span class="pill">${S.people.length} members</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th></tr></thead><tbody>
          ${S.people.map((p) => `<tr><td><strong>${esc(p.full_name || '—')}</strong></td><td>${esc(p.email || '—')}</td><td>${esc(p.department || '—')}</td><td>${p.user_id === S.user.id ? `<span class="pill">${titleCase(p.role)}</span>` : `<select aria-label="Role for ${esc(p.full_name || p.email)}" data-role-user="${p.user_id}">${['employee', 'it', 'admin'].map((r) => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${titleCase(r === 'it' ? 'IT support' : r)}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></div></section>`,
    };
  }

  function analytics(S) {
    const list = S.tickets;
    const total = list.length;
    const done = list.filter(isDone).length;
    const resolved = list.filter((t) => t.resolved_at);
    const avgHours = resolved.length
      ? (
          resolved.reduce((sum, t) => sum + (new Date(t.resolved_at) - new Date(t.created_at)), 0) /
          resolved.length /
          3600e3
        ).toFixed(1)
      : '—';
    const categories = [...new Set(list.map((t) => t.category))];
    return {
      kicker: 'REPORTING',
      title: 'Analytics',
      html: `${heading('Service performance', 'A live view of how your organisation’s requests are going.', '<button class="btn secondary" type="button" data-action="export">Export CSV</button>')}
        <div class="stats-grid">${statCard('Total requests', total, 'All recorded requests', '▤')}${statCard('Resolution rate', total ? Math.round((done / total) * 100) + '%' : '0%', 'Resolved or closed', '✓')}${statCard('Average resolution', avgHours === '—' ? '—' : avgHours + ' h', 'For resolved requests', '⏱')}${statCard('Overdue', list.filter(isOverdue).length, 'Past service deadline', '!')}</div>
        <section class="panel"><div class="panel-head"><h3>Requests by category</h3></div>${
          categories.length
            ? categories
                .map((c) => {
                  const n = list.filter((t) => t.category === c).length;
                  return `<div class="metric-line"><span>${esc(c)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round((n / Math.max(total, 1)) * 100)}%"></div></div><b>${n}</b></div>`;
                })
                .join('')
            : empty('No data yet', 'Category analytics appear once requests are submitted.')
        }</section>`,
    };
  }

  function settings(S) {
    const plan = S.org.plan;
    return {
      kicker: 'ACCOUNT',
      title: 'Plan & settings',
      html: `${heading('Plan and settings', 'Your profile, organisation and subscription.')}
        <div class="content-grid">
          <section class="panel"><div class="panel-head"><h3>Your profile</h3></div><dl class="details"><dt>Name</dt><dd>${esc(S.profile.full_name || '—')}</dd><dt>Email</dt><dd>${esc(S.user.email)}</dd><dt>Role</dt><dd>${titleCase(S.profile.role === 'it' ? 'IT support' : S.profile.role)}</dd><dt>Department</dt><dd>${esc(S.profile.department || '—')}</dd></dl>
            <p><button class="btn secondary" type="button" data-action="signout">Sign out</button></p></section>
          <section class="panel"><div class="panel-head"><h3>${esc(S.org.name)}</h3><span class="pill in_progress">${titleCase(plan)} plan</span></div>
            <p class="muted">${S.people.length} members · created ${formatDate(S.org.created_at)}</p>
            ${plan === 'free' && S.profile.role === 'admin' ? `<p>Unlock the assistant, device management and advanced analytics.</p><button class="btn primary" type="button" data-action="upgrade-request">Request Business upgrade</button><p class="muted">Our team will contact you to complete the upgrade.</p>` : '<p class="muted">Contact your administrator to change plans.</p>'}</section>
        </div>`,
    };
  }

  function notifications(S) {
    return {
      kicker: 'ACTIVITY',
      title: 'Notifications',
      html: `${heading('Notifications', 'Recent request updates and organisation activity.', '<button class="btn secondary" type="button" data-action="read-all">Mark all as read</button>')}
        <section class="panel">${S.notifications.length ? S.notifications.map((n) => `<div class="notification-item"><b>${esc(n.message)}</b>${n.read ? '' : ' <span class="pill in_progress">New</span>'}<small>${formatDate(n.created_at)}</small></div>`).join('') : empty('You are all caught up', 'New activity will appear here.')}</section>`,
    };
  }

  async function render(page, arg, S, store, params = {}) {
    if (page === 'tickets' && arg) return ticketDetail(S, arg, store);
    switch (page) {
      case 'new-ticket':
        return serviceCatalogue();
      case 'tickets':
        return tickets(S, params);
      case 'assistant':
        return assistant();
      case 'devices':
        return devices(S);
      case 'knowledge':
        return arg
          ? { kicker: 'SELF SERVICE', title: 'Knowledge hub', html: TA.sitePages.guide(arg, true).html }
          : knowledge();
      case 'announcements':
        return announcements(S);
      case 'team':
        return team(S);
      case 'analytics':
        return analytics(S);
      case 'settings':
        return settings(S);
      case 'notifications':
        return notifications(S);
      default:
        return dashboard(S);
    }
  }

  TA.appPages = { NAV, canOpen, render, filterTickets, ticketTable };
})((window.TA = window.TA || {}));
