(async function() {
    const API_BASE = "https://api.astralyxpvp.workers.dev/api";
    const IP = "play.astralyxpvp.org:25565";

    const escapeHtml = (s) => (s ?? '').toString().replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    // Preload custom cursor & log result
    (function preloadCursor() {
        const img = new Image();
        img.onload = () => console.log('[Cursor] Diamond sword cursor loaded successfully');
        img.onerror = () => console.warn('[Cursor] Failed to load cursor image — check path or file format');
        img.src = 'Assets/cursor-sword.png';
    })();

    // Context Menu Handling
    const contextMenu = document.getElementById("contextMenu");
    if (contextMenu) {
        window.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            contextMenu.style.display = "block";
        
            const x = (e.clientX + 230 > window.innerWidth) ? e.clientX - 230 : e.clientX;
            const y = e.clientY;
        
            contextMenu.style.left = `${Math.max(0, x)}px`;
            contextMenu.style.top = `${Math.max(0, y)}px`;
        
            requestAnimationFrame(() => {
                contextMenu.classList.remove("hide");
                contextMenu.classList.add("show");
            });
        });

        window.addEventListener("click", () => {
            if (contextMenu.classList.contains("show")) {
                contextMenu.classList.remove("show");
                contextMenu.classList.add("hide");
                setTimeout(() => {
                    contextMenu.style.display = "none";
                }, 200);
            }
        });
    }

    // Dynamic Navbar Initialization
    async function initNavbar() {
        const container = document.getElementById('navbar-placeholder');
        if (!container) return;
      
        try {
            const response = await fetch('Assets/navbar.html');
            if (!response.ok) throw new Error('Navbar missing');
            
            const html = await response.text();
            container.innerHTML = html;

            const hamburger = container.querySelector('.hamburger');
            const navLinks = container.querySelector('.nav-links');
            const mobileClose = container.querySelector('.mobile-close');
            const backdrop = container.querySelector('.nav-backdrop');
            
            const mobileBreakpoint = 1100;
            let menuReturnFocus = false;

            function openMenu() {
                hamburger.classList.add('active');
                hamburger.setAttribute('aria-expanded', 'true');
                hamburger.setAttribute('aria-label', 'Close menu');
                document.documentElement.classList.add('nav-open');
                menuReturnFocus = true;
                if (window.innerWidth <= mobileBreakpoint && navLinks.parentNode !== document.body) {
                    document.body.appendChild(navLinks);
                }
                requestAnimationFrame(() => {
                    navLinks.classList.add('active');
                    if (backdrop) backdrop.classList.add('active');
                    const firstLink = navLinks.querySelector('a, .nav-dropdown-toggle');
                    if (firstLink && window.innerWidth <= mobileBreakpoint) firstLink.focus({ preventScroll: true });
                });
            }

            function closeMenu(returnFocus = false) {
                hamburger.classList.remove('active');
                hamburger.setAttribute('aria-expanded', 'false');
                hamburger.setAttribute('aria-label', 'Open menu');
                navLinks.classList.remove('active');
                if (backdrop) backdrop.classList.remove('active');
                document.documentElement.classList.remove('nav-open');
                navLinks.querySelectorAll('.nav-dropdown.open').forEach(dropdown => {
                    dropdown.classList.remove('open');
                    dropdown.querySelector('.nav-dropdown-toggle')?.setAttribute('aria-expanded', 'false');
                });
                if (returnFocus && menuReturnFocus) hamburger.focus({ preventScroll: true });
                setTimeout(() => {
                    const nav = container.querySelector('nav');
                    if (window.innerWidth <= mobileBreakpoint && nav && navLinks.parentNode !== nav) {
                        nav.appendChild(navLinks);
                    }
                }, 280);
            }
            
            if (hamburger && navLinks) {
                hamburger.addEventListener('click', () => {
                    if (navLinks.classList.contains('active')) {
                        closeMenu();
                    } else {
                        openMenu();
                    }
                });
            }
            if (mobileClose && navLinks) {
                mobileClose.addEventListener('click', () => closeMenu(true));
            }
            if (backdrop && navLinks) {
                backdrop.addEventListener('click', () => closeMenu(true));
            }
            if (navLinks) {
                navLinks.querySelectorAll(':scope > a').forEach(link => {
                    link.addEventListener('click', () => {
                        if (window.innerWidth <= mobileBreakpoint) closeMenu();
                    });
                });
            }
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && navLinks.classList.contains('active')) closeMenu(true);
            });

            // Group dropdowns
            container.querySelectorAll('.nav-dropdown').forEach(dropdown => {
                const dropdownToggle = dropdown.querySelector('.nav-dropdown-toggle');
                const dropdownMenu = dropdown.querySelector('.nav-dropdown-menu');
                if (!dropdownToggle || !dropdownMenu) return;
                dropdownToggle.addEventListener('click', (e) => {
                    e.preventDefault();
                    const isOpen = !dropdown.classList.contains('open');
                    container.querySelectorAll('.nav-dropdown.open').forEach(openDropdown => {
                        if (openDropdown === dropdown) return;
                        openDropdown.classList.remove('open');
                        openDropdown.querySelector('.nav-dropdown-toggle')?.setAttribute('aria-expanded', 'false');
                    });
                    dropdown.classList.toggle('open', isOpen);
                    dropdownToggle.setAttribute('aria-expanded', String(isOpen));
                });
                dropdownMenu.querySelectorAll('a').forEach(item => {
                    item.addEventListener('click', () => {
                        dropdown.classList.remove('open');
                        dropdownToggle.setAttribute('aria-expanded', 'false');
                        if (window.innerWidth <= mobileBreakpoint) closeMenu();
                    });
                });
                if (dropdownMenu.querySelector('.active')) {
                    dropdown.classList.add('active');
                }
            });

            // Active link logic
            const currentPath = (window.location.pathname.split("/").pop() || "index.html").replace(/\.html$/, '');
            container.querySelectorAll('.nav-links a').forEach(link => {
                const href = link.getAttribute('href').replace(/\.html$/, '');
                if (href === '/' + currentPath || href === currentPath) link.classList.add('active');
            });

            // Adjust main content padding
            const nav = container.querySelector('nav');
            const mainContent = document.querySelector('.page-content');
            function updateMainPadding() {
                const navTop = Number.parseFloat(getComputedStyle(nav).top) || 0;
                mainContent.style.paddingTop = `${Math.ceil(navTop + nav.offsetHeight + 24)}px`;
            }
            if (nav && mainContent) {
                requestAnimationFrame(updateMainPadding);
            }

            // Double-decker wrap detection
            function checkWrap() {
                var items = Array.from(navLinks.children).filter(function(el) {
                    return el.offsetParent !== null && (el.tagName === 'A' || el.classList.contains('nav-dropdown'));
                });
                var wrapped = false;
                var firstTop = items[0] && items[0].offsetTop;
                for (var i = 1; i < items.length; i++) {
                    if (items[i].offsetTop > firstTop) { wrapped = true; break; }
                }
                if (nav) nav.classList.toggle('double-decker', wrapped);
                if (mainContent && nav) updateMainPadding();
            }
            var ro = new ResizeObserver(checkWrap);
            if (navLinks) ro.observe(navLinks);
            checkWrap();

            // Glass nav on scroll
            function checkScroll() {
                if (nav) nav.classList.toggle('nav-scrolled', window.scrollY >= 20);
            }
            window.addEventListener('scroll', checkScroll, { passive: true });
            checkScroll();

            window.addEventListener('resize', () => {
                if (window.innerWidth > mobileBreakpoint) {
                    document.documentElement.classList.remove('nav-open');
                    navLinks.classList.remove('active');
                    if (backdrop) backdrop.classList.remove('active');
                    const nav = container.querySelector('nav');
                    if (nav && navLinks.parentNode !== nav) nav.appendChild(navLinks);
                }
                checkWrap();
            });
        } catch (error) {
            console.error('Navbar error:', error);
        }
    }

    // Fallback if the GitHub commits API is unavailable or rate-limited.
    function showCommitFallback(link) {
        const d = new Date(document.lastModified);
        const formatted = Number.isNaN(d.getTime())
            ? null
            : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
        link.textContent = formatted ? `Last updated: ${formatted}` : 'Last updated: see commit history';
    }

    // Dynamic Footer Initialization
    async function initFooter() {
        const container = document.getElementById('footer');
        if (!container) return;
      
        try {
            const response = await fetch('Assets/footer.html');
            if (!response.ok) throw new Error('Footer asset could not be fetched');
            
            const html = await response.text();
            container.innerHTML = html;

            const currentPath = window.location.pathname.split("/").pop() || "index.html";
            
            container.querySelectorAll('.footer-links a').forEach(link => {
                const href = link.getAttribute('href');
                if (href === currentPath || (currentPath === 'index.html' && href === '/')) {
                    link.classList.add('active');
                }
            });
            const yearEl = container.querySelector('#year');
            if (yearEl) yearEl.textContent = new Date().getFullYear();

            const commitLink = container.querySelector('#footerLastCommitLink');
            if (commitLink) {
                fetch('https://api.github.com/repos/AstralyxPvP/AstralyxPvP-site/commits?per_page=1')
                    .then(res => res.ok ? res.json() : null)
                    .then(data => {
                        if (Array.isArray(data) && data.length > 0 && data[0].commit && data[0].commit.committer) {
                            const dateStr = data[0].commit.committer.date;
                            const d = new Date(dateStr);
                            const formatted = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
                            commitLink.textContent = `Last updated: ${formatted}`;
                            if (data[0].html_url) {
                                commitLink.href = data[0].html_url;
                            }
                        } else {
                            showCommitFallback(commitLink);
                        }
                    })
                    .catch(() => showCommitFallback(commitLink));
            }

        } catch (error) {
            console.error('Footer error:', error);
            container.innerHTML = `<footer style="text-align:center; padding:20px; color:var(--muted);">
                &copy; ${new Date().getFullYear()} AstralyxPvP. All rights reserved.
            </footer>`;
        }
    }

    // Combined Server Status Updates
    async function updateAllStatus() {
        const navPill = document.getElementById('nav-status');
        const heroPlayers = document.getElementById('heroPlayers');
        const heroStatusText = document.getElementById('heroStatusText');
        const heroPill = document.getElementById('heroServerPill');
        const heroPillText = document.getElementById('heroServerPillText');

        try {
            const response = await fetch('/api/minecraft-status', { cache: 'no-store' });
            if (!response.ok) throw new Error(`Minecraft status request failed: ${response.status}`);
            const data = await response.json();
            const players = data.players || {};
            const playerCount = Number.isFinite(players.online) && Number.isFinite(players.max)
                ? `${players.online}/${players.max}`
                : null;

            if (data.online) {
                if (navPill) {
                    navPill.className = 'server-pill online';
                    navPill.textContent = playerCount ? `🟢 ${playerCount} Online` : '🟢 Online';
                }
                if (heroPlayers) heroPlayers.textContent = playerCount ? playerCount.replace('/', ' / ') : 'Online';
                if (heroStatusText) {
                    heroStatusText.textContent = `Online${data.version ? ` • ${data.version}` : ''} (direct Java ping)`;
                }
                if (heroPill) heroPill.className = 'hero-pill status-pill online';
                if (heroPillText) heroPillText.textContent = playerCount ? `${playerCount} Online` : 'Server Online';
            } else {
                if (navPill) { navPill.className = 'server-pill offline'; navPill.textContent = '🔴 Offline'; }
                if (heroPlayers) heroPlayers.textContent = "Offline";
                if (heroStatusText) {
                    heroStatusText.textContent = 'Offline • direct Java ping';
                }
                if (heroPill) heroPill.className = 'hero-pill status-pill offline';
                if (heroPillText) heroPillText.textContent = "Server Offline";
            }
        } catch (error) {
            console.error('Minecraft status unavailable:', error);
            if (navPill) { navPill.className = 'server-pill'; navPill.textContent = 'Status unavailable'; }
            if (heroPlayers) heroPlayers.textContent = "Status unavailable";
            if (heroStatusText) heroStatusText.textContent = "Unable to connect to status API";
            if (heroPill) heroPill.className = 'hero-pill status-pill';
            if (heroPillText) heroPillText.textContent = "Status Unavailable";
        }
    }

    // Discord widget data is public; Discord's widget API does not expose a bot flag.
    const DISCORD_GUILD_ID = "1477025023800901766";
    const DISCORD_CHANNEL_GROUPS = [
        { name: 'Welcome', channels: [
            { id: '1477033060078850264', name: '👋 Welcome' },
            { id: '1529028842188967977', name: '🎉 DesiBot Welcomer' },
            { id: '1477033205017346259', name: '📢 Announcements' },
            { id: '1499020216821088296', name: '📝 Information' },
            { id: '1477033071076442165', name: '📜 Rules' },
            { id: '1505240856138088501', name: '🎩 Staff updates' }
        ] },
        { name: 'Community', channels: [
            { id: '1499021398285221939', name: '💬 General' },
            { id: '1477032605277884558', name: '⚙️ Commands' },
            { id: '1477032532360040530', name: '📸 Screenshots' },
            { id: '1477032543441391717', name: '😂 Memes' },
            { id: '1477032757052837969', name: '🎥 Media' },
            { id: '1507631887957627000', name: '💬 AI chat' }
        ] },
        { name: 'Support', channels: [
            { id: '1505521770600464625', name: '💬 AI support' },
            { id: '1477032862892163113', name: '🎫 Create ticket' },
            { id: '1477037371735281797', name: '🐞 Bug reports' },
            { id: '1477042893574246502', name: '⚖️ Appeals' }
        ] },
        { name: 'More', channels: [
            { id: '1499837756166246543', name: '📝 Forums' },
            { id: '1477272147867996222', name: '🧩 Suggestions' },
            { id: '1477272628149354697', name: '🎥 Media application' },
            { id: '1477272661519368283', name: '🛡️ Staff application' },
            { id: '1477272501699481642', name: '🧠 Question of the day' }
        ] },
        { name: 'Events & giveaways', channels: [
            { id: '1477035122636095561', name: '🎉 Events' },
            { id: '1477035141221060791', name: '🎊 Giveaways' },
            { id: '1477035158770155743', name: '🏹 Tournaments' }
        ] },
        { name: 'Voice channels', channels: [
            { id: '1477025025012793409', name: '🎙️ General VC', voice: true },
            { id: '1483463058360893541', name: '🔊 Low Bit VC', voice: true },
            { id: '1477036494890860706', name: '🎮 Gaming VC', voice: true },
            { id: '1535916913534959616', name: '🎤 Group of 2', voice: true },
            { id: '1535917001342586890', name: '🎤 Group of 3', voice: true },
            { id: '1535917057638535248', name: '🎤 Group of 4', voice: true },
            { id: '1535917087791259728', name: '🎤 Group of 5', voice: true },
            { id: '1535917139674927184', name: '🎤 Group of 10', voice: true },
            { id: '1477036566361931829', name: '💤 AFK', voice: true }
        ] }
    ];
    const DISCORD_WIDGET_BOT_NAMES = new Set([
        'appbot', 'astralyxpvp', 'authgg', 'beemo', 'disboard', 'dislucity'
    ]);

    function renderDiscordChannels(apiChannels = []) {
        const container = document.getElementById('discordWidgetChannels');
        if (!container) return;

        const liveChannels = new Map(
            apiChannels.filter(channel => /^\d+$/.test(String(channel.id || '')))
                .map(channel => [String(channel.id), channel])
        );
        container.replaceChildren();

        DISCORD_CHANNEL_GROUPS.forEach((group, groupIndex) => {
            const details = document.createElement('details');
            details.className = 'discord-widget-channel-group';
            if (groupIndex === 0) details.open = true;

            const summary = document.createElement('summary');
            summary.textContent = `${group.name} (${group.channels.length})`;
            details.appendChild(summary);

            const links = document.createElement('div');
            links.className = 'discord-widget-channel-list';
            group.channels.forEach(channel => {
                const liveChannel = liveChannels.get(channel.id);
                const link = document.createElement('a');
                link.className = channel.voice ? 'discord-widget-channel voice' : 'discord-widget-channel';
                link.href = `https://discord.com/channels/${DISCORD_GUILD_ID}/${channel.id}`;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = (liveChannel?.name || channel.name).replace(/[┃│]/g, ' ').trim();
                links.appendChild(link);
            });
            details.appendChild(links);
            container.appendChild(details);
        });
    }

    async function updateDiscordCount() {
        const countEl = document.getElementById('heroDiscordCount');
        const widget = document.getElementById('discordWidget');
        if (!countEl && !widget) return;

        try {
            const res = await fetch(`https://discord.com/api/guilds/${DISCORD_GUILD_ID}/widget.json`);
            if (!res.ok) throw new Error(`Discord widget request failed: ${res.status}`);
            const data = await res.json();
            const count = data?.presence_count;
            if (typeof count !== 'number') throw new Error('Discord widget response did not include a presence count');

            if (countEl) countEl.textContent = count.toLocaleString();
            if (!widget) return;

            const serverName = document.getElementById('discordWidgetName');
            const onlineCount = document.getElementById('discordWidgetOnline');
            const membersContainer = document.getElementById('discordWidgetMembers');
            const widgetStatus = document.getElementById('discordWidgetStatus');
            const inviteLink = document.getElementById('discordWidgetInvite');
            const members = Array.isArray(data.members) ? data.members : [];
            const humanMembers = members.filter(member =>
                member.bot !== true && member.is_bot !== true &&
                !DISCORD_WIDGET_BOT_NAMES.has(String(member.username || '').trim().toLowerCase())
            );
            const identifiableBots = members.length - humanMembers.length;
            const visibleOnlineCount = Math.max(0, count - identifiableBots);

            serverName.textContent = data.name || 'AstralyxPvP Discord';
            onlineCount.textContent = `${visibleOnlineCount.toLocaleString()} people online`;
            widgetStatus.textContent = 'Live Discord presence · known bots excluded';
            widget.dataset.state = 'ready';
            if (countEl) countEl.textContent = visibleOnlineCount.toLocaleString();

            if (data.instant_invite) {
                try {
                    const inviteUrl = new URL(data.instant_invite);
                    if (inviteUrl.protocol === 'https:' && ['discord.gg', 'discord.com'].includes(inviteUrl.hostname)) {
                        inviteLink.href = inviteUrl.href;
                    }
                } catch (error) {
                    console.warn('Ignoring invalid Discord invite URL.', error);
                }
            }

            membersContainer.replaceChildren();
            if (humanMembers.length === 0) {
                const empty = document.createElement('span');
                empty.className = 'discord-widget-muted';
                empty.textContent = 'No non-bot members are listed as online right now.';
                membersContainer.appendChild(empty);
            } else {
                humanMembers.slice(0, 8).forEach(member => {
                    const memberItem = document.createElement('div');
                    memberItem.className = 'discord-widget-member';

                    const avatar = document.createElement('span');
                    avatar.className = 'discord-widget-avatar';
                    const avatarUrl = member.avatar_url || member.avatar;
                    if (typeof avatarUrl === 'string') {
                        try {
                            const parsedAvatar = new URL(avatarUrl);
                            if (parsedAvatar.protocol === 'https:' && parsedAvatar.hostname === 'cdn.discordapp.com') {
                                const image = document.createElement('img');
                                image.src = parsedAvatar.href;
                                image.alt = '';
                                image.loading = 'lazy';
                                avatar.appendChild(image);
                            }
                        } catch (error) {
                            console.warn('Ignoring invalid Discord avatar URL.', error);
                        }
                    }
                    if (!avatar.firstChild) avatar.textContent = (member.username || '?').slice(0, 1).toUpperCase();

                    const details = document.createElement('span');
                    details.className = 'discord-widget-member-details';
                    const username = document.createElement('span');
                    username.className = 'discord-widget-username';
                    username.textContent = member.username || 'Discord member';
                    const status = document.createElement('span');
                    const allowedStatuses = ['online', 'idle', 'dnd'];
                    const memberStatus = allowedStatuses.includes(member.status) ? member.status : 'online';
                    status.className = `discord-widget-member-status ${memberStatus}`;
                    status.textContent = memberStatus === 'dnd' ? 'Do not disturb' : memberStatus;
                    details.append(username, status);
                    memberItem.append(avatar, details);
                    membersContainer.appendChild(memberItem);
                });
            }

            renderDiscordChannels(Array.isArray(data.channels) ? data.channels : []);
        } catch (error) {
            console.error('Discord widget unavailable:', error);
            if (countEl) countEl.textContent = '—';
            if (widget) {
                widget.dataset.state = 'error';
                document.getElementById('discordWidgetOnline').textContent = 'Live presence unavailable';
                document.getElementById('discordWidgetStatus').textContent = 'Discord data is temporarily unavailable.';
                document.getElementById('discordWidgetMembers').textContent = 'Member data could not be loaded.';
                renderDiscordChannels();
            }
        }
    }

    // Hero typing tagline
    const TAGLINES = [
        "India-based 1.9+ FFA PvP arena",
        "Climb the live ELO leaderboard",
        "Cracked & free for every player",
        "Fast-paced shield & axe combat",
        "Low-latency pings across Asia"
    ];
    function initHeroTag() {
        const el = document.getElementById('heroTag');
        if (!el) return;
        let line = 0, pos = 0, deleting = false;
        function tick() {
            const current = TAGLINES[line];
            if (!deleting) {
                pos++;
                el.textContent = current.slice(0, pos);
                if (pos === current.length) {
                    deleting = true;
                    setTimeout(tick, 2200);
                    return;
                }
                setTimeout(tick, 55);
            } else {
                pos--;
                el.textContent = current.slice(0, pos);
                if (pos === 0) {
                    deleting = false;
                    line = (line + 1) % TAGLINES.length;
                    setTimeout(tick, 350);
                    return;
                }
                setTimeout(tick, 28);
            }
        }
        setTimeout(tick, 500);
    }

    // Leaderboard System
    let lbActive = null;
    let lbType = 'elo';
    let lbRequestId = 0;

    // Splits and cleans gamemode names (e.g. "swordffa" -> "SWORD FFA")
    const GAMEMODE_LABELS = {
        swordffa: 'Sword FFA',
        macepvpffa: 'Mace PvP FFA',
        nethpotffa: 'Netherite Pot FFA',
        uhcffa: 'Lifesteal PvP FFA',
        kothffa: 'Crystal PvP FFA',
        sumoffa: 'Sumo FFA'
    };

    function formatGMLabel(name) {
        if (!name) return '';
        const key = name.trim().toLowerCase();
        if (GAMEMODE_LABELS[key]) return GAMEMODE_LABELS[key];
        let str = key.replace(/(ffa|pvp|pot)/gi, ' $1');
        return str.replace(/\s+/g, ' ').trim().toUpperCase();
    }

    // Formats ISO timestamp cleanly
    function formatTimeAgo(isoString) {
        if (!isoString) return '—';
        try {
            const date = new Date(isoString);
            if (isNaN(date.getTime())) return '—';
            return date.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return '—';
        }
    }

    async function loadStatsMap() {
        try {
            const res = await fetch(`${API_BASE}?leaderboard=kills`);
            if (!res.ok) return new Map();
            const json = await res.json();
            const players = Array.isArray(json) ? json : (json?.top100 || []);
            return new Map(
                players
                    .filter(player => player?.username)
                    .map(player => [String(player.username).toLowerCase(), player])
            );
        } catch (err) {
            console.error("Stats map load error:", err);
            return new Map();
        }
    }

    async function initLeaderboard() {
        const container = document.getElementById('gm');
        const out = document.getElementById('lb');
        if (!container) return;

        let gms = [];
        try {
            const res = await fetch(`${API_BASE}?gamemodes=true`);
            const data = await res.json();
            gms = data?.gamemodes || [];
        } catch (err) {
            console.error("GM Load Error:", err);
        }

        const activeModes = Array.isArray(gms) ? gms.filter(Boolean) : [];

        container.replaceChildren();
        const xpButton = document.createElement('button');
        xpButton.type = 'button';
        xpButton.className = 'gm-btn';
        xpButton.dataset.boardType = 'xp';
        xpButton.innerHTML = '<span class="gm-label">XP</span><span class="gm-status">GLOBAL</span>';
        xpButton.addEventListener('click', selectXP);
        container.appendChild(xpButton);

        const killsButton = document.createElement('button');
        killsButton.type = 'button';
        killsButton.className = 'gm-btn';
        killsButton.dataset.boardType = 'kills';
        killsButton.innerHTML = '<span class="gm-label">KILLS</span><span class="gm-status">GLOBAL</span>';
        killsButton.addEventListener('click', selectKills);
        container.appendChild(killsButton);

        if (activeModes.length === 0) {
            selectXP();
            return;
        }

        const urlGm = new URLSearchParams(window.location.search).get('gamemode');
        const urlMatch = activeModes.find(gm => gm.toLowerCase() === (urlGm || '').toLowerCase());
        const initialActive = urlMatch || activeModes[0];

        activeModes.forEach(gm => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gm-btn';
            btn.classList.toggle('active', gm === initialActive);
            btn.dataset.boardType = 'elo';
            btn.dataset.gm = gm;
            btn.innerHTML = `<span class="gm-label">${escapeHtml(formatGMLabel(gm))}</span><span class="gm-status">LIVE</span>`;
            
            btn.addEventListener('click', () => selectGM(gm));
            container.appendChild(btn);
        });

        selectGM(initialActive);
    }

    function selectGM(gm) {
        lbType = 'elo';
        lbActive = gm;
        document.querySelectorAll('.gm-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.boardType === 'elo' && b.dataset.gm === gm);
        });
        refreshLB();
    }

    function selectXP() {
        lbType = 'xp';
        lbActive = null;
        document.querySelectorAll('.gm-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.boardType === 'xp');
        });
        refreshLB();
    }

    function selectKills() {
        lbType = 'kills';
        lbActive = null;
        document.querySelectorAll('.gm-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.boardType === 'kills');
        });
        refreshLB();
    }

    async function refreshLB() {
        const out = document.getElementById('lb');
        if (!out || (lbType === 'elo' && !lbActive)) return;

        const requestId = ++lbRequestId;
        const requestedType = lbType;
        const requestedMode = lbActive;
        const boardLabel = lbType === 'xp'
            ? 'XP leaderboard'
            : lbType === 'kills'
                ? 'kills leaderboard'
                : 'standings';
        out.innerHTML = `<div class="lb-loading">Loading ${boardLabel}...</div>`;

        try {
            if (requestedType === 'xp') {
                const [res, statsMap] = await Promise.all([
                    fetch('https://astralyx-xp-bot.indiancoder3.workers.dev/api/leaderboard?limit=100'),
                    loadStatsMap()
                ]);
                if (!res.ok) throw new Error(`XP leaderboard request failed: ${res.status}`);
                const { leaderboard = [] } = await res.json();
                if (requestId !== lbRequestId) return;

                if (!Array.isArray(leaderboard) || leaderboard.length === 0) {
                    out.innerHTML = '<div class="lb-empty">No XP players recorded yet.</div>';
                    return;
                }

                const rankClass = (i) => {
                    if (i === 0) return 'rank gold';
                    if (i === 1) return 'rank silver';
                    if (i === 2) return 'rank bronze';
                    return 'rank';
                };
                const rows = leaderboard.map((player, i) => {
                    const playerName = player.minecraft_name || `Discord user ${player.discord_id}`;
                    const stats = statsMap.get(String(playerName).toLowerCase());
                    const title = stats?.rank || 'Warrior';
                    const avatar = player.minecraft_name
                        ? `<img src="https://minotar.net/helm/${encodeURIComponent(player.minecraft_name)}/24.png" alt="" loading="lazy">`
                        : '';
                    return `
                      <tr>
                        <td class="${rankClass(i)}">#${i + 1}</td>
                        <td><div class="player-cell">${avatar}<span class="player-name">${escapeHtml(playerName)}</span></div></td>
                        <td><span class="xp-player-level">${Number(player.level).toLocaleString()}</span></td>
                        <td><span class="elo-pill">${Number(player.xp).toLocaleString()} XP</span></td>
                        <td>${escapeHtml(title)}</td>
                      </tr>
                    `;
                }).join('');

                out.innerHTML = `
                  <div class="lb-meta-bar">
                    <span class="lb-total-count">Top XP Players: <strong>${leaderboard.length}</strong></span>
                  </div>
                  <table>
                    <thead><tr><th>Rank</th><th>Player</th><th>Level</th><th>XP</th><th>Title</th></tr></thead>
                    <tbody>${rows}</tbody>
                  </table>
                `;

                const u = new URL(location.href);
                u.searchParams.delete('gamemode');
                history.replaceState({}, '', u.toString());
                return;
            }

            if (requestedType === 'kills') {
                const res = await fetch(`${API_BASE}?leaderboard=kills`);
                if (!res.ok) throw new Error(`Kills leaderboard request failed: ${res.status}`);
                const json = await res.json();
                if (requestId !== lbRequestId) return;

                const players = Array.isArray(json) ? json : (json?.top100 || []);
                if (!Array.isArray(players) || players.length === 0) {
                    out.innerHTML = '<div class="lb-empty">No kill records yet. Play a round or let the server sync.</div>';
                    return;
                }

                const rankClass = (i) => {
                    if (i === 0) return 'rank gold';
                    if (i === 1) return 'rank silver';
                    if (i === 2) return 'rank bronze';
                    return 'rank';
                };

                const rows = players.slice(0, 100).map((p, i) => {
                    const kills = Number(p.kills) || 0;
                    const deaths = Number(p.deaths) || 0;
                    const kdr = (p.kdr !== undefined && p.kdr !== null)
                        ? Number(p.kdr)
                        : (deaths > 0 ? kills / deaths : kills);

                    return `
                      <tr>
                        <td class="${rankClass(i)}">#${i + 1}</td>
                        <td>
                          <div class="player-cell">
                            <img src="https://minotar.net/helm/${encodeURIComponent(p.username)}/24.png" alt="" loading="lazy">
                            <span class="player-name">${escapeHtml(p.username)}</span>
                          </div>
                        </td>
                        <td><span class="elo-pill">${kills.toLocaleString()}</span></td>
                        <td>${deaths.toLocaleString()}</td>
                        <td>${Number.isFinite(kdr) ? kdr.toFixed(2) : '—'}</td>
                        <td>${escapeHtml(p.rank || 'Warrior')}</td>
                      </tr>
                    `;
                }).join('');

                out.innerHTML = `
                  <div class="lb-meta-bar">
                    <span class="lb-total-count">Tracked Players: <strong>${json?.total ?? players.length}</strong></span>
                  </div>
                  <table>
                    <thead><tr><th>#</th><th>Player</th><th>Kills</th><th>Deaths</th><th>K/D</th><th>Title</th></tr></thead>
                    <tbody>${rows}</tbody>
                  </table>
                `;

                const u = new URL(location.href);
                u.searchParams.delete('gamemode');
                history.replaceState({}, '', u.toString());
                return;
            }

            const res = await fetch(`${API_BASE}?leaderboard=${encodeURIComponent(requestedMode)}`);
            const json = await res.json();
            if (requestId !== lbRequestId) return;

            // Matches API response structure: { gamemode: "...", total: 3, top100: [...] }
            let players = Array.isArray(json) ? json : (json?.top100 || []);

            if (!Array.isArray(players) || players.length === 0) {
                out.innerHTML = '<div class="lb-empty">No players recorded for this gamemode yet.</div>';
                return;
            }

            // Ensure ladder is sorted highest to lowest ELO
            players = players.toSorted((a, b) => (Number(b.elo) || 0) - (Number(a.elo) || 0));

            const rankClass = (i) => {
                if (i === 0) return 'rank gold';
                if (i === 1) return 'rank silver';
                if (i === 2) return 'rank bronze';
                return 'rank';
            };

            let html = `
              <div class="lb-meta-bar">
                <span class="lb-total-count">Active Competitors: <strong>${json?.total ?? players.length}</strong></span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Player</th>
                    <th>ELO</th>
                    <th>Kills</th>
                    <th>Deaths</th>
                    <th>K/D</th>
                    <th>Title</th>
                    <th>Last Active</th>
                  </tr>
                </thead>
                <tbody>
            `;

            players.slice(0, 100).forEach((p, i) => {
                const numericElo = Number(p.elo);
                const formattedElo = !isNaN(numericElo) ? numericElo.toLocaleString() : escapeHtml(p.elo);
                const kills = Number(p.kills) || 0;
                const deaths = Number(p.deaths) || 0;
                const kdr = (p.kdr !== undefined && p.kdr !== null)
                    ? Number(p.kdr)
                    : (deaths > 0 ? kills / deaths : kills);

                html += `
                  <tr>
                    <td class="${rankClass(i)}">#${i + 1}</td>
                    <td>
                      <div class="player-cell">
                        <img src="https://minotar.net/helm/${encodeURIComponent(p.username)}/24.png" alt="" loading="lazy">
                        <span class="player-name">${escapeHtml(p.username)}</span>
                      </div>
                    </td>
                    <td><span class="elo-pill">${formattedElo}</span></td>
                    <td>${kills.toLocaleString()}</td>
                    <td>${deaths.toLocaleString()}</td>
                    <td>${Number.isFinite(kdr) ? kdr.toFixed(2) : '—'}</td>
                    <td>${escapeHtml(p.rank || 'Warrior')}</td>
                    <td class="last-seen-cell">${escapeHtml(formatTimeAgo(p.updatedAt || p.lastUpdate))}</td>
                  </tr>
                `;
            });

            html += '</tbody></table>';
            out.innerHTML = html;

            const u = new URL(location.href);
            u.searchParams.set('gamemode', requestedMode);
            history.replaceState({}, '', u.toString());
        } catch (err) {
            if (requestId !== lbRequestId) return;
            console.error("Leaderboard fetch error:", err);
            out.innerHTML = '<div class="lb-error">Failed to retrieve leaderboard data.</div>';
        }
    }

    window.refreshLB = refreshLB;

    function onReady(fn) {
        if (document.readyState !== 'loading') fn();
        else document.addEventListener('DOMContentLoaded', fn);
    }

    onReady(() => {
        Promise.all([
            initNavbar(),
            initFooter(),
            initLeaderboard()
        ]).then(() => {
            updateAllStatus();
            setInterval(updateAllStatus, 20000);
            updateDiscordCount();
            setInterval(updateDiscordCount, 60000);
            initHeroTag();
        }).catch(err => console.error("Init failed:", err));
    });

    // Page Exit Transitions
    document.addEventListener('click', e => {
        const a = e.target.closest('a');
        if(!a || a.target === '_blank' || a.hostname !== window.location.hostname || a.hash) return;
        e.preventDefault();
        document.body.classList.add('page-exit');
        setTimeout(() => { window.location.href = a.href; }, 180);
    });
})();

// AI Chat Dock Toggle
function toggleChatDock() {
    const dock = document.getElementById('chatDock');
    if (dock) dock.classList.toggle('open');
}

// Clipboard IP Copy
window.copyServerIP = function() {
    const serverIP = "play.astralyxpvp.org:25565";
    navigator.clipboard.writeText(serverIP).catch(err => {
        console.error("Failed to copy IP:", err);
    });
};

window.openJoinServerDialog = function() {
    const dialog = document.getElementById('joinServerDialog');
    if (!dialog || typeof dialog.showModal !== 'function') {
        console.error('Join server edition picker is unavailable.');
        return;
    }
    dialog.showModal();
};

document.addEventListener('click', async event => {
    if (!(event.target instanceof Element)) return;

    const option = event.target.closest('[data-copy-server]');
    if (!option) return;

    const status = document.getElementById('joinServerStatus');
    const edition = option.dataset.edition;
    if (!status || !edition) {
        console.error('Join server edition picker is missing its status or edition label.');
        return;
    }
    try {
        await navigator.clipboard.writeText(option.dataset.copyServer);
        status.textContent = `${edition} address copied.`;
        const card = option.closest('.join-option') || option;
        card.classList.add('copied');
        setTimeout(() => card.classList.remove('copied'), 1400);
    } catch (error) {
        console.error(`Failed to copy ${edition} address:`, error);
        status.textContent = `Copy failed. Select the ${edition} address above and copy it manually.`;
    }
});

// Native `closedby="any"` handles light dismiss where supported. The fallback
// below is progressive enhancement: press and release must both be outside the dialog.
if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    let activeDialog = null;
    let pressStartedOutside = false;

    const isOutside = (event, dialog) => {
        const { left, right, top, bottom } = dialog.getBoundingClientRect();
        return event.clientX < left || event.clientX > right ||
               event.clientY < top || event.clientY > bottom;
    };
    const reset = () => {
        activeDialog = null;
        pressStartedOutside = false;
    };

    // Delegated listeners work even when the dialog is added after this script runs.
    document.addEventListener('pointerdown', event => {
        const dialog = event.target.closest?.('dialog[closedby="any"]');
        if (!dialog || !dialog.open) return;
        activeDialog = dialog;
        pressStartedOutside = isOutside(event, dialog);
    });
    document.addEventListener('pointerup', event => {
        if (activeDialog && pressStartedOutside && isOutside(event, activeDialog)) {
            activeDialog.close();
        }
        reset();
    });
    document.addEventListener('pointercancel', reset);
}

// Per-person mail popup
const PERSON_MAIL = {
    frostrax: {
        name: 'Frostrax',
        role: 'Owner',
        roleMail: 'owner@astralyxpvp.org',
        personalMail: 'frostrax@astralyxpvp.org'
    },
    xcleaver: {
        name: 'xCleaver',
        role: 'Co-Owner',
        roleMail: 'co-owner@astralyxpvp.org',
        personalMail: 'xcleaver@astralyxpvp.org'
    },
    dreamlong: {
        name: 'DreamLong',
        role: 'Manager',
        roleMail: 'manager@astralyxpvp.org',
        personalMail: 'dreamlong@astralyxpvp.org'
    },
    indiancoder3: {
        name: 'IndianCoder3',
        role: 'Sr. Developer',
        roleMail: 'seniordev@astralyxpvp.org',
        personalMail: 'indiancoder3@astralyxpvp.org'
    },
    r3nz: {
        name: 'R3NZ',
        role: 'Jr. Developer',
        roleMail: 'juniordev@astralyxpvp.org',
        personalMail: 'r3nz@astralyxpvp.org'
    },
    jailbreaksix1234: {
        name: 'JailBreakSix1234',
        role: 'Admin',
        roleMail: 'admin@astralyxpvp.org',
        personalMail: 'jailbreaksix1234@astralyxpvp.org'
    }
};

window.openPersonMailDialog = function(person) {
    const data = PERSON_MAIL[person];
    const dialog = document.getElementById('personMailDialog');
    if (!data || !dialog || typeof dialog.showModal !== 'function') {
        console.error('Person mail dialog is unavailable.');
        return;
    }

    const title = document.getElementById('personMailTitle');
    const roleLabel = document.getElementById('personMailRole');
    const roleMail = document.getElementById('personRoleMail');
    const personalMail = document.getElementById('personPersonalMail');
    const roleButton = document.getElementById('personRoleMailCopy');
    const personalButton = document.getElementById('personPersonalMailCopy');
    const status = document.getElementById('personMailStatus');

    if (title) title.textContent = data.name;
    if (roleLabel) roleLabel.textContent = data.role.toUpperCase();
    if (roleMail) roleMail.textContent = data.roleMail;
    if (personalMail) personalMail.textContent = data.personalMail;
    if (roleButton) {
        roleButton.dataset.copyMail = data.roleMail;
        roleButton.setAttribute('aria-label', `Copy ${data.name}'s role email ${data.roleMail}`);
    }
    if (personalButton) {
        personalButton.dataset.copyMail = data.personalMail;
        personalButton.setAttribute('aria-label', `Copy ${data.name}'s personal email ${data.personalMail}`);
    }
    if (status) status.textContent = '';
    if (!dialog.open) dialog.showModal();
};

document.addEventListener('click', async event => {
    if (!(event.target instanceof Element)) return;

    const opener = event.target.closest('[data-person-mail]');
    if (opener) {
        window.openPersonMailDialog(opener.dataset.personMail);
        return;
    }

    const mail = event.target.closest('[data-copy-mail]');
    if (!mail) return;

    const status = document.getElementById('personMailStatus');
    try {
        await navigator.clipboard.writeText(mail.dataset.copyMail);
        if (status) status.textContent = `${mail.dataset.copyMail} copied.`;
        const card = mail.closest('.join-option') || mail;
        card.classList.add('copied');
        setTimeout(() => card.classList.remove('copied'), 1400);
    } catch (error) {
        console.error('Failed to copy email:', error);
        if (status) status.textContent = 'Copy failed. Select the address and copy it manually.';
    }
});

document.addEventListener('click', e => {
    const btn = e.target.closest('[data-menu-copy]');
    if (btn) window.copyServerIP();
});

// Scroll to Top
function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('scroll', () => {
    const btn = document.getElementById('backToTop');
    if (btn) {
        if (window.scrollY > 300) btn.classList.add('visible');
        else btn.classList.remove('visible');
    }
}, { passive: true });
