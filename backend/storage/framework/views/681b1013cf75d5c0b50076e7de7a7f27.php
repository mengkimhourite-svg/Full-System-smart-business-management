<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>API Documentation &middot; Smart Business System</title>
    <style>
        :root {
            --bg: #0d1117;
            --bg-elev: #161b22;
            --bg-elev-2: #1c2230;
            --border: #2a3140;
            --border-soft: #21262d;
            --text: #e6edf3;
            --text-dim: #9aa7b4;
            --text-faint: #6e7b8a;
            --accent: #58a6ff;
            --accent-soft: rgba(88, 166, 255, 0.12);
            --green: #3fb950;
            --blue: #58a6ff;
            --yellow: #d29922;
            --red: #f85149;
            --purple: #bc8cff;
            --shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
        }

        * { box-sizing: border-box; }

        html, body { margin: 0; padding: 0; }

        body {
            background: radial-gradient(1200px 600px at 80% -10%, rgba(88, 166, 255, 0.08), transparent 60%), var(--bg);
            color: var(--text);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, "Inter", sans-serif;
            font-size: 14px;
            line-height: 1.5;
            min-height: 100vh;
        }

        a { color: var(--accent); text-decoration: none; }

        .wrap { max-width: 1180px; margin: 0 auto; padding: 32px 20px 80px; }

        /* Header */
        .hero {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 24px;
            flex-wrap: wrap;
            margin-bottom: 26px;
        }
        .hero .brand { display: flex; align-items: center; gap: 14px; }
        .logo {
            width: 46px; height: 46px; border-radius: 12px;
            background: linear-gradient(135deg, #58a6ff, #bc8cff);
            display: grid; place-items: center;
            font-weight: 800; font-size: 20px; color: #0d1117;
            box-shadow: var(--shadow);
        }
        .hero h1 { font-size: 22px; margin: 0; letter-spacing: -0.2px; }
        .hero p { margin: 4px 0 0; color: var(--text-dim); font-size: 13px; }
        .hero .meta { color: var(--text-faint); font-size: 12px; text-align: right; }

        /* Stats */
        .stats {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 14px;
            margin-bottom: 26px;
        }
        .stat {
            background: var(--bg-elev);
            border: 1px solid var(--border-soft);
            border-radius: 14px;
            padding: 16px 18px;
            position: relative;
            overflow: hidden;
        }
        .stat::before {
            content: ""; position: absolute; inset: 0 auto 0 0; width: 3px;
            background: var(--accent);
        }
        .stat.s-auth::before { background: var(--purple); }
        .stat.s-pub::before { background: var(--green); }
        .stat.s-grp::before { background: var(--yellow); }
        .stat .num { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
        .stat .lbl { color: var(--text-dim); font-size: 12px; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.6px; }

        /* Toolbar */
        .toolbar {
            display: flex; gap: 12px; flex-wrap: wrap; align-items: center;
            background: var(--bg-elev);
            border: 1px solid var(--border-soft);
            border-radius: 14px;
            padding: 14px;
            margin-bottom: 22px;
            position: sticky; top: 0; z-index: 20;
            backdrop-filter: blur(8px);
        }
        .search { flex: 1 1 280px; position: relative; }
        .search input {
            width: 100%;
            background: var(--bg);
            border: 1px solid var(--border);
            color: var(--text);
            border-radius: 10px;
            padding: 10px 12px 10px 36px;
            font-size: 14px;
            outline: none;
        }
        .search input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
        .search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); opacity: 0.5; }

        select {
            background: var(--bg);
            border: 1px solid var(--border);
            color: var(--text);
            border-radius: 10px;
            padding: 10px 12px;
            font-size: 13px;
            outline: none;
            cursor: pointer;
        }
        select:focus { border-color: var(--accent); }

        .seg { display: flex; gap: 6px; }
        .btn {
            background: var(--bg);
            border: 1px solid var(--border);
            color: var(--text-dim);
            border-radius: 10px;
            padding: 9px 12px;
            font-size: 13px;
            cursor: pointer;
            transition: all 0.12s ease;
        }
        .btn:hover { color: var(--text); border-color: var(--accent); }
        .btn.primary { background: var(--accent-soft); color: var(--accent); border-color: transparent; }

        /* Groups */
        .group {
            background: var(--bg-elev);
            border: 1px solid var(--border-soft);
            border-radius: 14px;
            margin-bottom: 16px;
            overflow: hidden;
        }
        .group-head {
            display: flex; align-items: center; gap: 12px;
            padding: 14px 18px;
            cursor: pointer;
            user-select: none;
        }
        .group-head:hover { background: var(--bg-elev-2); }
        .chevron {
            transition: transform 0.18s ease;
            color: var(--text-faint);
            flex: 0 0 auto;
        }
        .group.collapsed .chevron { transform: rotate(-90deg); }
        .group-title { font-size: 15px; font-weight: 600; }
        .group-count {
            margin-left: auto;
            background: var(--bg-elev-2);
            border: 1px solid var(--border);
            color: var(--text-dim);
            border-radius: 999px;
            padding: 2px 10px;
            font-size: 12px;
        }
        .group-body { display: block; }
        .group.collapsed .group-body { display: none; }

        /* Endpoint rows */
        .row {
            display: grid;
            grid-template-columns: 92px 1fr auto;
            gap: 14px;
            align-items: center;
            padding: 11px 18px;
            border-top: 1px solid var(--border-soft);
            cursor: pointer;
            transition: background 0.1s ease;
        }
        .row:hover { background: var(--bg-elev-2); }
        .methods { display: flex; gap: 6px; flex-wrap: wrap; }
        .badge {
            font-size: 11px; font-weight: 700; letter-spacing: 0.4px;
            padding: 3px 8px; border-radius: 6px; text-align: center; min-width: 52px;
        }
        .m-GET    { background: rgba(63,185,80,0.15);  color: var(--green); }
        .m-POST   { background: rgba(88,166,255,0.15); color: var(--blue); }
        .m-PUT    { background: rgba(210,153,34,0.15); color: var(--yellow); }
        .m-PATCH  { background: rgba(210,153,34,0.15); color: var(--yellow); }
        .m-DELETE { background: rgba(248,81,73,0.15);  color: var(--red); }
        .m-HEAD, .m-OPTIONS { background: rgba(188,140,255,0.15); color: var(--purple); }

        .path { font-family: "SF Mono", ui-monospace, "Cascadia Code", Menlo, Consolas, monospace; font-size: 13px; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .path .param { color: var(--purple); }
        .row .right { display: flex; align-items: center; gap: 10px; }
        .tag-auth { font-size: 11px; color: var(--purple); border: 1px solid rgba(188,140,255,0.4); border-radius: 999px; padding: 2px 8px; }
        .tag-pub  { font-size: 11px; color: var(--green); border: 1px solid rgba(63,185,80,0.4); border-radius: 999px; padding: 2px 8px; }

        .empty {
            text-align: center; color: var(--text-faint);
            padding: 50px 20px; display: none;
        }

        /* Details panel */
        .overlay {
            position: fixed; inset: 0; background: rgba(0,0,0,0.55);
            opacity: 0; pointer-events: none; transition: opacity 0.2s ease; z-index: 50;
        }
        .overlay.open { opacity: 1; pointer-events: auto; }
        .panel {
            position: fixed; top: 0; right: 0; height: 100%; width: 460px; max-width: 92vw;
            background: var(--bg-elev); border-left: 1px solid var(--border);
            transform: translateX(100%); transition: transform 0.22s ease; z-index: 51;
            overflow-y: auto; box-shadow: var(--shadow);
        }
        .panel.open { transform: translateX(0); }
        .panel-head { display: flex; align-items: center; gap: 10px; padding: 18px 20px; border-bottom: 1px solid var(--border-soft); position: sticky; top: 0; background: var(--bg-elev); }
        .panel-head .close { margin-left: auto; cursor: pointer; color: var(--text-faint); font-size: 22px; line-height: 1; background: none; border: none; }
        .panel-body { padding: 18px 20px 40px; }
        .panel h3 { margin: 22px 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.7px; color: var(--text-faint); }
        .panel .kv { background: var(--bg); border: 1px solid var(--border-soft); border-radius: 10px; padding: 12px 14px; font-size: 13px; word-break: break-word; }
        .panel .kv code, .mono { font-family: "SF Mono", ui-monospace, Menlo, Consolas, monospace; }
        .pill-row { display: flex; flex-wrap: wrap; gap: 6px; }
        .pill { background: var(--bg-elev-2); border: 1px solid var(--border); color: var(--text-dim); border-radius: 6px; padding: 3px 8px; font-size: 12px; }
        .url-box { display: flex; gap: 8px; align-items: center; }
        .url-box input { flex: 1; background: var(--bg); border: 1px solid var(--border-soft); color: var(--text); border-radius: 8px; padding: 8px 10px; font-size: 12px; font-family: monospace; }

        .foot { color: var(--text-faint); font-size: 12px; text-align: center; margin-top: 30px; }

        @media (max-width: 760px) {
            .stats { grid-template-columns: repeat(2, 1fr); }
            .row { grid-template-columns: 78px 1fr; }
            .row .right { grid-column: 1 / -1; justify-content: flex-start; }
            .toolbar { position: static; }
        }
    </style>
</head>
<body>
<div class="wrap">
    <div class="hero">
        <div class="brand">
            <div class="logo">S</div>
            <div>
                <h1>Smart Business System &middot; API Explorer</h1>
                <p>Auto-generated documentation. Every route is read live from the Laravel router.</p>
            </div>
        </div>
        <div class="meta">
            Base URL: <span class="mono">/api</span><br />
            Auth: Sanctum bearer token
        </div>
    </div>

    <div class="stats">
        <div class="stat"><div class="num"><?php echo e($stats['total_endpoints']); ?></div><div class="lbl">Endpoints</div></div>
        <div class="stat s-grp"><div class="num"><?php echo e($stats['total_groups']); ?></div><div class="lbl">Groups</div></div>
        <div class="stat s-auth"><div class="num"><?php echo e($stats['authenticated']); ?></div><div class="lbl">Authenticated</div></div>
        <div class="stat s-pub"><div class="num"><?php echo e($stats['public']); ?></div><div class="lbl">Public</div></div>
    </div>

    <div class="toolbar">
        <div class="search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <input id="search" type="text" placeholder="Search endpoints, paths, controllers..." autocomplete="off" />
        </div>
        <select id="methodFilter">
            <option value="">All methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
        </select>
        <select id="authFilter">
            <option value="">All auth</option>
            <option value="auth">Authenticated</option>
            <option value="public">Public</option>
        </select>
        <div class="seg">
            <button class="btn" id="expandAll">Expand all</button>
            <button class="btn" id="collapseAll">Collapse all</button>
        </div>
    </div>

    <div id="groups">
        <?php $__currentLoopData = $groups; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $groupName => $routes): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
            <section class="group" data-group="<?php echo e($groupName); ?>">
                <div class="group-head">
                    <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
                    <span class="group-title"><?php echo e($groupName); ?></span>
                    <span class="group-count"><?php echo e(count($routes)); ?></span>
                </div>
                <div class="group-body">
                    <?php $__currentLoopData = $routes; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $idx => $route): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                        <div class="row"
                             data-idx="<?php echo e($idx); ?>"
                             data-methods="<?php echo e(implode(',', $route['methods'])); ?>"
                             data-auth="<?php echo e($route['auth'] ? 'auth' : 'public'); ?>"
                             data-group="<?php echo e($groupName); ?>"
                             data-search="<?php echo e(strtolower($route['uri'].' '.$route['controller'].' '.$groupName.' '.implode(' ', $route['methods']))); ?>"
                             data-detail="<?php echo e(htmlspecialchars(json_encode([
                                'methods' => $route['methods'],
                                'uri' => $route['uri'],
                                'group' => $groupName,
                                'auth' => $route['auth'],
                                'permission' => $route['permission'],
                                'controller' => $route['controller'],
                                'name' => $route['name'],
                                'middleware' => $route['middleware'],
                                'description' => $route['description'],
                             ]), ENT_QUOTES, 'UTF-8')); ?>">
                            <div class="methods">
                                <?php $__currentLoopData = $route['methods']; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $m): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <span class="badge m-<?php echo e($m); ?>"><?php echo e($m); ?></span>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </div>
                            <div class="path"><?php echo preg_replace('/\{([^}]+)\}/', '<span class="param">{$1}</span>', e($route['uri'])); ?></div>
                            <div class="right">
                                <?php if($route['auth']): ?>
                                    <span class="tag-auth">Auth</span>
                                <?php else: ?>
                                    <span class="tag-pub">Public</span>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                </div>
            </section>
        <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
    </div>

    <div class="empty" id="empty">No endpoints match your filters.</div>

    <div class="foot">Generated from <span class="mono"><?php echo e($stats['total_endpoints']); ?></span> registered routes across <span class="mono"><?php echo e($stats['total_groups']); ?></span> groups.</div>
</div>

<!-- Details panel -->
<div class="overlay" id="overlay"></div>
<aside class="panel" id="panel" aria-hidden="true">
    <div class="panel-head">
        <span id="panelMethod" class="badge"></span>
        <span class="mono" id="panelPath" style="font-size:13px;"></span>
        <button class="close" id="panelClose">&times;</button>
    </div>
    <div class="panel-body">
        <h3>Description</h3>
        <div class="kv" id="panelDesc"></div>

        <h3>Full URL</h3>
        <div class="url-box">
            <input id="panelUrl" readonly />
            <button class="btn" id="copyUrl">Copy</button>
        </div>

        <h3>Authentication</h3>
        <div class="kv" id="panelAuth"></div>

        <h3>Permission</h3>
        <div class="kv" id="panelPerm"></div>

        <h3>Handler</h3>
        <div class="kv mono" id="panelHandler"></div>

        <h3>Middleware</h3>
        <div class="pill-row" id="panelMw"></div>

        <h3>Route Name</h3>
        <div class="kv mono" id="panelName"></div>
    </div>
</aside>

<script>
    const BASE = window.location.origin + '/api';

    // Load rich detail for every row from the server-rendered data-detail JSON.
    document.querySelectorAll('.row').forEach(row => {
        try {
            row._detail = JSON.parse(row.getAttribute('data-detail'));
        } catch (e) {
            row._detail = {
                methods: row.dataset.methods.split(','),
                uri: row.querySelector('.path').textContent,
                auth: row.dataset.auth === 'auth',
                controller: 'Closure',
                middleware: [],
                description: 'API endpoint.',
            };
        }
        row.addEventListener('click', () => openPanel(row._detail));
    });

    function openPanel(d) {
        const method = d.methods[0] || 'GET';
        const pMethod = document.getElementById('panelMethod');
        pMethod.textContent = method;
        pMethod.className = 'badge m-' + method;
        document.getElementById('panelPath').textContent = d.uri;
        document.getElementById('panelDesc').textContent = d.description || 'API endpoint.';
        document.getElementById('panelUrl').value = BASE + (d.uri === 'api' ? '' : '/' + d.uri.replace(/^api\/?/, ''));
        document.getElementById('panelAuth').innerHTML = d.auth
            ? '<span style="color:var(--purple)">Requires authentication (Sanctum bearer token)</span>'
            : '<span style="color:var(--green)">Public &mdash; no authentication required</span>';
        document.getElementById('panelPerm').textContent = d.permission || 'No specific permission required';
        document.getElementById('panelHandler').textContent = d.controller || 'Closure';
        document.getElementById('panelName').textContent = d.name || '—';
        const mw = document.getElementById('panelMw');
        mw.innerHTML = '';
        const list = (d.middleware && d.middleware.length) ? d.middleware : ['—'];
        list.forEach(m => {
            const s = document.createElement('span');
            s.className = 'pill';
            s.textContent = String(m).replace('App\\Http\\Middleware\\', '');
            mw.appendChild(s);
        });
        document.getElementById('overlay').classList.add('open');
        document.getElementById('panel').classList.add('open');
        document.getElementById('panel').setAttribute('aria-hidden', 'false');
    }

    function closePanel() {
        document.getElementById('overlay').classList.remove('open');
        document.getElementById('panel').classList.remove('open');
        document.getElementById('panel').setAttribute('aria-hidden', 'true');
    }

    document.getElementById('panelClose').addEventListener('click', closePanel);
    document.getElementById('overlay').addEventListener('click', closePanel);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
    document.getElementById('copyUrl').addEventListener('click', () => {
        const inp = document.getElementById('panelUrl');
        inp.select();
        if (navigator.clipboard) navigator.clipboard.writeText(inp.value);
    });

    // Group collapse / expand
    document.querySelectorAll('.group-head').forEach(h => {
        h.addEventListener('click', () => h.parentElement.classList.toggle('collapsed'));
    });
    document.getElementById('expandAll').addEventListener('click', () => {
        document.querySelectorAll('.group').forEach(g => g.classList.remove('collapsed'));
    });
    document.getElementById('collapseAll').addEventListener('click', () => {
        document.querySelectorAll('.group').forEach(g => g.classList.add('collapsed'));
    });

    // Filtering
    function applyFilters() {
        const q = document.getElementById('search').value.trim().toLowerCase();
        const mf = document.getElementById('methodFilter').value;
        const af = document.getElementById('authFilter').value;
        let visibleGroups = 0;

        document.querySelectorAll('.group').forEach(group => {
            let visibleRows = 0;
            group.querySelectorAll('.row').forEach(row => {
                const methods = row.dataset.methods.split(',');
                const matchQ = !q || row.dataset.search.includes(q);
                const matchM = !mf || methods.includes(mf);
                const matchA = !af || row.dataset.auth === af;
                const show = matchQ && matchM && matchA;
                row.style.display = show ? '' : 'none';
                if (show) visibleRows++;
            });
            group.style.display = visibleRows ? '' : 'none';
            if (visibleRows) visibleGroups++;
        });

        document.getElementById('empty').style.display = visibleGroups ? 'none' : 'block';
    }

    document.getElementById('search').addEventListener('input', applyFilters);
    document.getElementById('methodFilter').addEventListener('change', applyFilters);
    document.getElementById('authFilter').addEventListener('change', applyFilters);
</script>
</body>
</html>
<?php /**PATH C:\Users\meng kimhour\smart business\Smart_Business\backend\resources\views/api/docs.blade.php ENDPATH**/ ?>