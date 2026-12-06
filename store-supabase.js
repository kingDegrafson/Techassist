/* Live data store backed by Supabase Auth, Postgres, Storage and Edge Functions. */
(function (TA) {
  'use strict';

  const unwrap = ({ data, error }) => {
    if (error) throw error;
    return data;
  };

  TA.createLiveStore = function createLiveStore(cfg) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    let orgId = null;
    let userId = null;

    const sessionUser = (user) => (user ? { id: user.id, email: user.email } : null);

    return {
      mode: 'live',

      async init() {
        const {
          data: { session },
        } = await sb.auth.getSession();
        return sessionUser(session && session.user);
      },

      async signIn(email, password) {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return sessionUser(data.user);
      },

      async signUp({ name, org, email, password }) {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { full_name: name, org_name: org } },
        });
        if (error) throw error;
        return data.session ? sessionUser(data.user) : null; // null means "confirm your email first"
      },

      async signOut() {
        await sb.auth.signOut();
        orgId = null;
        userId = null;
      },

      async resetPassword(email) {
        const { error } = await sb.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + location.pathname,
        });
        if (error) throw error;
      },

      async updatePassword(password) {
        const { error } = await sb.auth.updateUser({ password });
        if (error) throw error;
      },

      async load() {
        const {
          data: { session },
        } = await sb.auth.getSession();
        if (!session) throw new Error('Your session expired. Please sign in again.');
        userId = session.user.id;
        const profile = unwrap(
          await sb
            .from('profiles')
            .select('user_id,org_id,full_name,email,role,department')
            .eq('user_id', userId)
            .single(),
        );
        orgId = profile.org_id;
        const [org, tickets, notifications, announcements, devices, people] = await Promise.all([
          sb.from('organizations').select('id,name,plan,created_at').eq('id', orgId).single(),
          sb
            .from('tickets')
            .select(
              'id,title,description,category,priority,status,requester_id,assignee_id,sla_due_at,created_at,resolved_at,channel,escalated',
            )
            .order('created_at', { ascending: false })
            .limit(250),
          sb
            .from('notifications')
            .select('id,message,read,created_at')
            .order('created_at', { ascending: false })
            .limit(30),
          sb
            .from('announcements')
            .select('id,body,created_at,author_id')
            .order('created_at', { ascending: false })
            .limit(30),
          sb
            .from('devices')
            .select('id,name,os,disk_free_gb,antivirus_ok,warranty_ends,antivirus_ends,next_service,last_seen,owner_id')
            .order('name'),
          sb.from('profiles').select('user_id,full_name,email,role,department,created_at').order('created_at'),
        ]);
        return {
          user: sessionUser(session.user),
          profile,
          org: unwrap(org),
          tickets: unwrap(tickets),
          notifications: unwrap(notifications),
          announcements: unwrap(announcements),
          devices: devices.error ? [] : devices.data,
          people: unwrap(people),
        };
      },

      async createTicket(payload, file) {
        const ticket = unwrap(
          await sb
            .from('tickets')
            .insert({ ...payload, org_id: orgId, requester_id: userId, channel: 'web' })
            .select()
            .single(),
        );
        if (file) {
          const safeName = file.name.replace(/[^\w.-]/g, '_').slice(0, 100);
          const path = `${orgId}/${ticket.id}/${crypto.randomUUID()}-${safeName}`;
          const upload = await sb.storage.from('attachments').upload(path, file, { upsert: false });
          if (upload.error) throw new Error('Request saved, but the attachment upload failed: ' + upload.error.message);
          const meta = await sb
            .from('attachments')
            .insert({ ticket_id: ticket.id, storage_path: path, file_name: file.name });
          if (meta.error) throw new Error('Request saved, but the attachment details could not be stored.');
        }
        return ticket;
      },

      async updateTicket(id, patch) {
        unwrap(await sb.from('tickets').update(patch).eq('id', id).select());
      },

      async comments(ticketId) {
        return unwrap(
          await sb
            .from('ticket_comments')
            .select('id,author_id,body,created_at')
            .eq('ticket_id', ticketId)
            .order('created_at'),
        );
      },

      async addComment(ticketId, body) {
        unwrap(await sb.from('ticket_comments').insert({ ticket_id: ticketId, author_id: userId, body }).select());
      },

      async attachments(ticketId) {
        const rows = unwrap(await sb.from('attachments').select('file_name,storage_path').eq('ticket_id', ticketId));
        return Promise.all(
          rows.map(async (row) => {
            const signed = await sb.storage.from('attachments').createSignedUrl(row.storage_path, 300);
            return { name: row.file_name, url: signed.data ? signed.data.signedUrl : null };
          }),
        );
      },

      async addDevice({ name, os }) {
        unwrap(await sb.from('devices').insert({ org_id: orgId, name, os }).select());
      },
      async updateDevice(id, patch) {
        unwrap(await sb.from('devices').update(patch).eq('id', id).select());
      },
      async addAnnouncement(body) {
        unwrap(await sb.from('announcements').insert({ org_id: orgId, author_id: userId, body }).select());
      },
      async createInvite(email, role) {
        unwrap(await sb.from('invites').insert({ org_id: orgId, email: email.toLowerCase(), role }).select());
      },
      async setRole(id, role) {
        unwrap(await sb.from('profiles').update({ role }).eq('user_id', id).select());
      },

      async markAllRead() {
        const rows = unwrap(await sb.from('notifications').select('id').eq('read', false));
        if (rows.length)
          unwrap(
            await sb
              .from('notifications')
              .update({ read: true })
              .in(
                'id',
                rows.map((r) => r.id),
              )
              .select(),
          );
      },

      async ask(message) {
        const {
          data: { session },
        } = await sb.auth.getSession();
        if (!session) throw new Error('Your session expired. Please sign in again.');
        const response = await fetch(`${cfg.SUPABASE_URL}/functions/v1/${cfg.AI_FUNCTION || 'ai-assistant'}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
            apikey: cfg.SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ message }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error || `The assistant returned status ${response.status}.`);
        return body.reply || 'I could not prepare an answer. Please raise a service request.';
      },

      async contact(entry) {
        unwrap(await sb.from('contact_messages').insert(entry));
      },

      subscribe(callback) {
        const channel = sb.channel('tech-assist-live');
        ['tickets', 'notifications', 'announcements'].forEach((table) => {
          channel.on('postgres_changes', { event: '*', schema: 'public', table }, callback);
        });
        channel.subscribe();
        return () => sb.removeChannel(channel);
      },
    };
  };
})((window.TA = window.TA || {}));
