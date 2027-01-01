// Связь с Supabase: вход через Google, чтение, запись через функции базы, живые обновления.
window.backend = (() => {
  const { url, key } = window.LIBRARY_CONFIG || {};
  if (!url || !key) return null;
  const sb = supabase.createClient(url, key, { auth: { flowType: 'pkce' } });
  const must = ({ data, error }) => { if (error) throw error; return data; };
  const all = async make => {
    const out = [];
    for (let from = 0; ; from += 500) {
      const page = must(await make().range(from, from + 499));
      out.push(...page);
      if (page.length < 500) return out;
    }
  };
  return {
    user: async () => must(await sb.auth.getSession()).session?.user || null,
    onSignOut: fn => sb.auth.onAuthStateChange(ev => ev === 'SIGNED_OUT' && fn()),
    signIn: () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }),
    signOut: () => sb.auth.signOut({ scope: 'local' }),
    role: async () => must(await sb.rpc('my_role')),
    docs: () => all(() => sb.from('docs').select('col,id,data').order('col').order('id')),
    members: () => all(() => sb.from('members').select('email,role').order('email')),
    log: async (limit, dev) => {
      let q = sb.from('log').select('*').order('id', { ascending: false }).limit(limit);
      if (dev) q = q.eq('dev', dev);
      return must(await q);
    },
    fullLog: () => all(() => sb.from('log').select('*').order('id')),
    save: async (col, id, op, data, ev) => must(await sb.rpc('save_doc', { p_col: col, p_id: id, p_op: op, p_data: data, p_ev: ev })),
    saveSection: async (dev, sec, title, blocks, base, txt) => must(await sb.rpc('save_section', { p_dev: dev, p_sec: sec, p_title: title, p_blocks: blocks, p_base: base, p_txt: txt })),
    sectionLog: async (dev, sec) => must(await sb.from('log').select('id,at,by,a').eq('k', 's').eq('dev', dev).eq('key', sec).order('id', { ascending: false }).limit(200)),
    setMember: async (email, role) => must(await sb.rpc('set_member', { p_email: email, p_role: role })),
    importDocs: async docs => must(await sb.rpc('import_docs', { p_docs: docs })),
    // onChange('docs' | 'log' | 'members'); если живой канал не поднялся, страница сама перечитывает данные
    watch: onChange => {
      let live = false;
      const ch = sb.channel('library');
      for (const table of ['docs', 'log', 'members']) ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange(table));
      ch.subscribe(st => { const was = live; live = st === 'SUBSCRIBED'; if (live && !was) onChange('all'); });
      setInterval(() => { if (!live && !document.hidden) onChange('all'); }, 30000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) onChange('all'); });
    },
  };
})();
