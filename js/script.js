(() => {
    "use strict";

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    // --- SUPABASE SETUP ---
    const SUPABASE_URL = 'https://wvwqnhnkhyposaequaif.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_gvFAuuEkoIBIQyPqHjMOvQ_-4NUxhhA'; 
    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // --- GLOBAL DATA STORE ---
    let siteContent = {};
    let projectsData = [];
    let skillsData = [];

    /* ═══════════════════════════════════════════════════════
       1. ORIGINAL INTERACTIONS (BOOT, PALETTE, SCROLL, CLOCK)
       ═══════════════════════════════════════════════════════ */

    function repairHitTest() {
        const b = document.body; if (!b) return;
        const prev = b.style.pointerEvents; b.style.pointerEvents = "none";
        void b.offsetHeight; b.style.pointerEvents = prev;
    }
    let repairTimer = null;
    function scheduleRepair(delay) {
        if (repairTimer) clearTimeout(repairTimer);
        repairTimer = setTimeout(() => { repairTimer = null; repairHitTest(); }, delay || 400);
    }

    (function bootLoader() {
        const bootEl = document.getElementById("arkBoot");
        if (!bootEl) return;
        if (prefersReduced) { bootEl.remove(); return; }
        try {
            if (sessionStorage.getItem("jayfield-booted") === "1") { bootEl.remove(); return; }
            sessionStorage.setItem("jayfield-booted", "1");
        } catch (_) {}
        const logEl = document.getElementById("bootLog");
        const barEl = document.getElementById("bootBar");
        const counterEl = document.getElementById("bootCounter");
        if (!logEl || !barEl || !counterEl) { bootEl.remove(); return; }
        const scrollbarW = window.innerWidth - document.documentElement.clientWidth;
        if (scrollbarW > 0) root.style.setProperty("--scrollbar-w", scrollbarW + "px");
        root.classList.add("ark-scroll-lock", "ark-no-scroll");
        function releaseLock() {
            root.classList.remove("ark-no-scroll", "ark-scroll-lock");
            root.style.removeProperty("--scrollbar-w");
        }
        const fallbackTimer = setTimeout(() => { const b = document.getElementById("arkBoot"); if (b) { b.classList.add("is-dead"); b.remove(); } releaseLock(); }, 4000);
        const logs = ["INITIALIZING CORE", "LOADING INTERFACE", "ESTABLISHING LINK", "CALIBRATING SENSORS", "SYSTEM READY"];
        logs.forEach((text, i) => {
            setTimeout(() => {
                const line = document.createElement("div"); line.className = "ark-boot-log-line"; line.textContent = text;
                logEl.appendChild(line); requestAnimationFrame(() => line.classList.add("is-visible"));
            }, 220 + i * 220);
        });
        const start = performance.now(); const duration = 1300;
        function tick(now) {
            const t = Math.min((now - start) / duration, 1);
            barEl.style.transform = `scaleX(${t})`; counterEl.textContent = String(Math.round(t * 100)).padStart(2, "0");
            if (t < 1) requestAnimationFrame(tick); else setTimeout(finish, 250);
        }
        function finish() { clearTimeout(fallbackTimer); bootEl.classList.add("is-revealing"); releaseLock(); setTimeout(() => { bootEl.classList.add("is-dead"); bootEl.remove(); }, 1100); }
        requestAnimationFrame(tick);
    })();

    (function paletteToggle() {
        const toggle = document.getElementById("paletteToggle"); const label = document.getElementById("paletteLabel");
        if (!toggle || !label) return;
        const STORAGE_KEY = "jayfield-palette"; const PALETTES = { ember: "EMBER", tidal: "TIDAL" };
        function applyPalette(name) {
            const safe = PALETTES[name] ? name : "ember"; root.setAttribute("data-palette", safe);
            label.textContent = PALETTES[safe]; toggle.setAttribute("aria-label", `Toggle palette`);
        }
        let saved = "ember"; try { const stored = localStorage.getItem(STORAGE_KEY); if (stored && PALETTES[stored]) saved = stored; } catch (_) {}
        applyPalette(saved);
        toggle.addEventListener("click", () => {
            const current = root.getAttribute("data-palette") || "ember";
            const next = current === "ember" ? "tidal" : "ember";
            applyPalette(next); try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
        });
    })();

    const panels = Array.from(document.querySelectorAll(".ark-section"));
    const navLinks = Array.from(document.querySelectorAll(".ark-rail-link"));
    let currentSectionId = null;
    function setActiveSection(id) {
        if (id === currentSectionId) return; currentSectionId = id;
        panels.forEach((panel) => panel.classList.toggle("is-active", panel.id === id));
        navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));
    }
    if ("IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add("is-revealed"); revealObserver.unobserve(entry.target); } });
        }, { rootMargin: "0px 0px -15% 0px", threshold: 0 });
        panels.forEach((panel) => revealObserver.observe(panel));
    } else { panels.forEach((p) => p.classList.add("is-revealed", "is-active")); }

    let spyTicking = false;
    function updateActiveFromScroll() {
        spyTicking = false; const probeLine = window.innerHeight * 0.42; let activeId = panels[0] ? panels[0].id : null;
        for (let i = 0; i < panels.length; i++) { const rect = panels[i].getBoundingClientRect(); if (rect.top <= probeLine) activeId = panels[i].id; else break; }
        if (activeId) setActiveSection(activeId);
    }
    function onScroll() { if (!spyTicking) { spyTicking = true; requestAnimationFrame(updateActiveFromScroll); } }
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll, { passive: true }); updateActiveFromScroll();

    const railEl = document.getElementById("arkRail");
    (function railControl() {
        if (!railEl) return; let closeTimer = null;
        function forceClose() { if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; } railEl.classList.remove("is-open"); }
        function open() { if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; } railEl.classList.add("is-open"); }
        function railContainsFocus() { const ae = document.activeElement; if (!ae || !railEl.contains(ae)) return false; try { return ae.matches(":focus-visible"); } catch (_) { return true; } }
        function scheduleClose(delay) { if (closeTimer) clearTimeout(closeTimer); closeTimer = setTimeout(() => { closeTimer = null; if (!railEl.matches(":hover") && !railContainsFocus()) railEl.classList.remove("is-open"); }, delay || 80); }
        railEl.addEventListener("pointerenter", open); railEl.addEventListener("pointerleave", () => scheduleClose(80));
        railEl.addEventListener("focusin", (e) => { if (e.target.matches && e.target.matches(":focus-visible")) open(); });
        railEl.addEventListener("focusout", () => { setTimeout(() => { if (!railContainsFocus()) scheduleClose(0); }, 0); });
        document.addEventListener("click", (e) => { if (!railEl.contains(e.target)) forceClose(); }, true);
        document.addEventListener("visibilitychange", () => { if (document.hidden) forceClose(); });
    })();

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", (e) => {
            const href = link.getAttribute("href"); if (!href || href === "#") return;
            const id = href.slice(1); const target = document.getElementById(id); if (!target) return;
            e.preventDefault(); try { if (!link.matches(":focus-visible")) link.blur(); } catch (_) {}
            if (railEl) railEl.classList.remove("is-open"); try { history.replaceState(null, "", `#${id}`); } catch (_) {}
            if (!prefersReduced) window.scrollTo(0, window.scrollY);
            target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" }); scheduleRepair(400);
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return; if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        if (railEl) railEl.classList.remove("is-open");
    });

    const year = String(new Date().getFullYear());
    document.querySelectorAll(".js-year").forEach((el) => { el.textContent = year; });

    const clockEl = document.getElementById("liveClock"); const dateEl = document.getElementById("liveDate");
    const pad = (n) => String(n).padStart(2, "0");
    const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const tzAbbr = (() => { try { const parts = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date()); const tz = parts.find((p) => p.type === "timeZoneName"); return tz ? tz.value : ""; } catch (_) { return ""; } })();
    function tickClock() {
        const d = new Date();
        if (clockEl) clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` + (tzAbbr ? ` ${tzAbbr}` : "");
        if (dateEl) dateEl.textContent = `${WEEKDAYS[d.getDay()]} ${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    }
    if (clockEl || dateEl) { tickClock(); setInterval(tickClock, 1000); }

    function initMarquee() {
        const marquee = document.querySelector(".ark-marquee"); const track = document.getElementById("marqueeTrack");
        if (!marquee || !track || prefersReduced) return;
        
        const originalHTML = track.innerHTML; let clone = null;
        function build() {
            if (clone) { clone.remove(); clone = null; } track.innerHTML = originalHTML;
            const targetWidth = Math.max(window.innerWidth, 900); let guard = 0;
            while (track.getBoundingClientRect().width < targetWidth && guard++ < 10) track.innerHTML += originalHTML;
            clone = track.cloneNode(true); clone.removeAttribute("id"); clone.setAttribute("aria-hidden", "true"); marquee.appendChild(clone);
            [track, clone].forEach((el) => { el.style.animation = "none"; }); void marquee.offsetHeight; [track, clone].forEach((el) => { el.style.animation = ""; });
            const cs = getComputedStyle(track); const padL = parseFloat(cs.paddingLeft) || 0; const padR = parseFloat(cs.paddingRight) || 0;
            const contentWidth = track.scrollWidth - padL - padR; marquee.style.setProperty("--marquee-distance", contentWidth + "px");
            const durationSec = Math.max(contentWidth / 60, 20); [track, clone].forEach((el) => { el.style.animationDuration = `${durationSec}s`; });
        }
        build();
        let lastW = window.innerWidth; let resizeTimer = null;
        window.addEventListener("resize", () => { if (window.innerWidth === lastW) return; clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { lastW = window.innerWidth; build(); }, 250); }, { passive: true });
    }

    window.addEventListener("focus", () => { if (document.visibilityState !== "visible") return; scheduleRepair(50); });

    /* ═══════════════════════════════════════════════════════
       2. CMS AUTHENTICATION
       ═══════════════════════════════════════════════════════ */

    const loginBtn = document.getElementById('cmsLoginBtn');
    const logoutBtn = document.getElementById('cmsLogoutBtn');
    const cmsModal = document.getElementById('cmsModal');
    const cmsForm = document.getElementById('cmsForm');
    const cmsModalTitle = document.getElementById('cmsModalTitle');
    const cmsFormFields = document.getElementById('cmsFormFields');

    window.closeModal = () => cmsModal.classList.remove('is-open');

    loginBtn.addEventListener('click', () => {
        cmsModalTitle.textContent = "ADMIN LOGIN";
        cmsFormFields.innerHTML = `
            <div class="input-group"><label>Email</label><input type="email" id="cms-email" required></div>
            <div class="input-group"><label>Password</label><input type="password" id="cms-pass" required></div>
        `;
        document.getElementById('editType').value = 'login';
        cmsModal.classList.add('is-open');
    });

    logoutBtn.addEventListener('click', async () => {
        await supabaseClient.auth.signOut();
        checkAuth();
    });

    async function checkAuth() {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) {
            document.body.classList.add('is-admin');
            loginBtn.style.display = 'none';
            logoutBtn.style.display = 'flex'; // Use flex to match nav links
        } else {
            document.body.classList.remove('is-admin');
            loginBtn.style.display = 'flex'; // Use flex
            logoutBtn.style.display = 'none';
        }
    }

    /* ═══════════════════════════════════════════════════════
       3. CMS MODAL & FORMS
       ═══════════════════════════════════════════════════════ */

    window.openModal = (type, data = null) => {
        cmsModal.classList.add('is-open');
        cmsForm.reset();
        document.getElementById('editType').value = type;
        document.getElementById('editId').value = data ? data.id : '';
        
        if (type === 'home') {
            cmsModalTitle.textContent = "EDIT HERO SECTION";
            cmsFormFields.innerHTML = `
                <div class="input-group"><label>Hero Title</label><input type="text" id="f-hero-title" value="${siteContent.hero_title || ''}"></div>
                <div class="input-group"><label>Subtitle</label><input type="text" id="f-hero-subtitle" value="${siteContent.hero_subtitle || ''}"></div>
                <div class="input-group"><label>Lead Paragraph (Newlines supported)</label><textarea id="f-hero-lead" rows="3">${siteContent.hero_lead || ''}</textarea></div>
                <div class="input-group"><label>Availability Status</label><input type="text" id="f-hero-availability" value="${siteContent.hero_availability || ''}"></div>
                <div class="input-group"><label>Focus</label><input type="text" id="f-hero-focus" value="${siteContent.hero_focus || ''}"></div>
                <div class="input-group"><label>Mode</label><input type="text" id="f-hero-mode" value="${siteContent.hero_mode || ''}"></div>
                <div class="input-group"><label>Hero Image (Upload to change)</label><input type="file" id="f-hero-image" accept="image/*"></div>
                <div class="input-group"><label>Resume PDF (Upload to change)</label><input type="file" id="f-hero-resume-file" accept=".pdf"></div>
                <div class="input-group"><label>Resume Button Text</label><input type="text" id="f-hero-resume-text" value="${siteContent.hero_resume_text || ''}"></div>
            `;
        } else if (type === 'about') {
            cmsModalTitle.textContent = "EDIT ABOUT SECTION";
            cmsFormFields.innerHTML = `
                <div class="input-group"><label>Quote</label><textarea id="f-about-quote" rows="2">${siteContent.about_quote || ''}</textarea></div>
                <div class="input-group"><label>Main Text (Newlines supported)</label><textarea id="f-about-text" rows="6">${siteContent.about_text || ''}</textarea></div>
                <div class="input-group"><label>Progress Bar (%)</label><input type="number" id="f-about-progress" min="0" max="100" value="${siteContent.about_progress || 85}"></div>
                <div class="input-group"><label>About Image (Upload to change)</label><input type="file" id="f-about-image" accept="image/*"></div>
            `;
        } else if (type === 'contact') {
            cmsModalTitle.textContent = "EDIT CONTACT LINKS & LEGAL";
            cmsFormFields.innerHTML = `
                <div class="input-group"><label>GitHub URL</label><input type="url" id="f-contact-github" value="${siteContent.contact_github || ''}"></div>
                <div class="input-group"><label>LinkedIn URL</label><input type="url" id="f-contact-linkedin" value="${siteContent.contact_linkedin || ''}"></div>
                <div class="input-group"><label>Email (mailto:...)</label><input type="text" id="f-contact-email" value="${siteContent.contact_email || ''}"></div>
                <div class="input-group"><label>Logo Image (Upload to change)</label><input type="file" id="f-contact-logo" accept="image/*"></div>
                <div class="input-group"><label>Legal Text 1</label><textarea id="f-legal-1" rows="2">${siteContent.contact_legal_1 || ''}</textarea></div>
                <div class="input-group"><label>Legal Text 2</label><textarea id="f-legal-2" rows="2">${siteContent.contact_legal_2 || ''}</textarea></div>
                <div class="input-group"><label>Legal Text 3</label><textarea id="f-legal-3" rows="2">${siteContent.contact_legal_3 || ''}</textarea></div>
                <div class="input-group"><label>Copyright Text</label><input type="text" id="f-copyright" value="${siteContent.contact_copyright || ''}"></div>
            `;
        } else if (type === 'project') {
            cmsModalTitle.textContent = data ? "EDIT PROJECT" : "ADD NEW PROJECT";
            cmsFormFields.innerHTML = `
                <div class="input-group"><label>Title</label><input type="text" id="f-proj-title" required value="${data ? data.title : ''}"></div>
                <div class="input-group"><label>Category / Genre</label><input type="text" id="f-proj-category" placeholder="e.g. AI / MACHINE LEARNING" value="${data ? data.category : ''}"></div>
                <div class="input-group"><label>Description (Newlines supported)</label><textarea id="f-proj-desc" rows="3" required>${data ? data.description : ''}</textarea></div>
                <div class="input-group"><label>Tags (Comma separated)</label><input type="text" id="f-proj-tags" value="${data ? data.tags : ''}"></div>
                <div class="input-group"><label>See Project Link</label><input type="url" id="f-proj-link" value="${data ? data.link : ''}"></div>
                <div class="input-group"><label>Sort Order (1 = First)</label><input type="number" id="f-proj-order" value="${data && data.sort_order !== null ? data.sort_order : 0}"></div>
                <div class="input-group"><label>Image (Upload to change)</label><input type="file" id="f-proj-image" accept="image/*"></div>
            `;
        } else if (type === 'skill') {
            cmsModalTitle.textContent = data ? "EDIT SKILL" : "ADD NEW SKILL";
            cmsFormFields.innerHTML = `
                <div class="input-group"><label>Category (Big Title)</label><input type="text" id="f-skill-category" required value="${data ? data.category : ''}"></div>
                <div class="input-group"><label>Skills List</label><input type="text" id="f-skill-name" required value="${data ? data.name : ''}"></div>
                <div class="input-group"><label>Subtext</label><input type="text" id="f-skill-desc" value="${data ? data.description : ''}"></div>
                <div class="input-group"><label>Sort Order (1 = First)</label><input type="number" id="f-skill-order" value="${data && data.sort_order !== null ? data.sort_order : 0}"></div>
            `;
        }
    };

    cmsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const type = document.getElementById('editType').value;
        const id = document.getElementById('editId').value;
        const saveBtn = document.getElementById('cmsSaveBtn');
        saveBtn.textContent = 'SAVING...';

        try {
            // Declare file variables globally for this submit scope
            let imageUrl = null;
            let resumeUrl = null;
            let logoUrl = null;

            if (type === 'login') {
                const email = document.getElementById('cms-email').value;
                const password = document.getElementById('cms-pass').value;
                const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
                if (error) throw error;
                closeModal(); checkAuth();

            } else if (type === 'home' || type === 'about' || type === 'contact') {
                const updates = [];

                if (type === 'home') {
                    const imgFile = document.getElementById('f-hero-image').files[0];
                    if (imgFile) imageUrl = await uploadFile(imgFile);
                    
                    const resumeFile = document.getElementById('f-hero-resume-file').files[0];
                    if (resumeFile) resumeUrl = await uploadFile(resumeFile);

                    updates.push({ key: 'hero_title', value: document.getElementById('f-hero-title').value });
                    updates.push({ key: 'hero_subtitle', value: document.getElementById('f-hero-subtitle').value });
                    updates.push({ key: 'hero_lead', value: document.getElementById('f-hero-lead').value });
                    updates.push({ key: 'hero_availability', value: document.getElementById('f-hero-availability').value });
                    updates.push({ key: 'hero_focus', value: document.getElementById('f-hero-focus').value });
                    updates.push({ key: 'hero_mode', value: document.getElementById('f-hero-mode').value });
                    updates.push({ key: 'hero_resume_text', value: document.getElementById('f-hero-resume-text').value });
                    if (imageUrl) updates.push({ key: 'hero_image', value: imageUrl });
                    if (resumeUrl) updates.push({ key: 'hero_resume_url', value: resumeUrl });

                } else if (type === 'about') {
                    const imgFile = document.getElementById('f-about-image').files[0];
                    if (imgFile) imageUrl = await uploadFile(imgFile);

                    updates.push({ key: 'about_quote', value: document.getElementById('f-about-quote').value });
                    updates.push({ key: 'about_text', value: document.getElementById('f-about-text').value });
                    updates.push({ key: 'about_progress', value: document.getElementById('f-about-progress').value });
                    if (imageUrl) updates.push({ key: 'about_image', value: imageUrl });

                } else if (type === 'contact') {
                    const logoFile = document.getElementById('f-contact-logo').files[0];
                    if (logoFile) logoUrl = await uploadFile(logoFile);

                    updates.push({ key: 'contact_github', value: document.getElementById('f-contact-github').value });
                    updates.push({ key: 'contact_linkedin', value: document.getElementById('f-contact-linkedin').value });
                    updates.push({ key: 'contact_email', value: document.getElementById('f-contact-email').value });
                    updates.push({ key: 'contact_legal_1', value: document.getElementById('f-legal-1').value });
                    updates.push({ key: 'contact_legal_2', value: document.getElementById('f-legal-2').value });
                    updates.push({ key: 'contact_legal_3', value: document.getElementById('f-legal-3').value });
                    updates.push({ key: 'contact_copyright', value: document.getElementById('f-copyright').value });
                    if (logoUrl) updates.push({ key: 'contact_logo', value: logoUrl });
                }

                const { error } = await supabaseClient.from('site_content').upsert(updates, { onConflict: 'key' });
                if (error) throw error;
                await fetchAndRender();
                closeModal();

            } else if (type === 'project') {
                const fileInput = document.getElementById('f-proj-image');
                if (fileInput.files[0]) {
                    imageUrl = await uploadFile(fileInput.files[0]);
                }

                const payload = {
                    title: document.getElementById('f-proj-title').value,
                    category: document.getElementById('f-proj-category').value,
                    description: document.getElementById('f-proj-desc').value,
                    tags: document.getElementById('f-proj-tags').value,
                    link: document.getElementById('f-proj-link').value,
                    sort_order: parseInt(document.getElementById('f-proj-order').value) || 0
                };
                if (imageUrl) payload.image_url = imageUrl;

                if (id) { await supabaseClient.from('projects').update(payload).eq('id', id); }
                else { await supabaseClient.from('projects').insert([payload]); }
                await fetchAndRender();
                closeModal();

            } else if (type === 'skill') {
                const payload = {
                    category: document.getElementById('f-skill-category').value,
                    name: document.getElementById('f-skill-name').value,
                    description: document.getElementById('f-skill-desc').value,
                    sort_order: parseInt(document.getElementById('f-skill-order').value) || 0
                };
                if (id) { await supabaseClient.from('skills').update(payload).eq('id', id); }
                else { await supabaseClient.from('skills').insert([payload]); }
                await fetchAndRender();
                closeModal();
            }
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            saveBtn.textContent = 'SAVE CHANGES';
        }
    });

    async function uploadFile(file) {
        const fileName = `${Date.now()}.${file.name.split('.').pop()}`;
        const { error } = await supabaseClient.storage.from('portfolio-images').upload(fileName, file);
        if (error) throw error;
        return supabaseClient.storage.from('portfolio-images').getPublicUrl(fileName).data.publicUrl;
    }

    /* ═══════════════════════════════════════════════════════
       4. FETCH DATA & RENDER INLINE
       ═══════════════════════════════════════════════════════ */

    async function fetchAndRender() {
        // 1. Fetch Content
        const { data: content } = await supabaseClient.from('site_content').select('*');
        if (content) {
            content.forEach(item => siteContent[item.key] = item.value);
            
            // Topbar & Marquee
            if(siteContent.topbar_label) {
                const label = siteContent.topbar_label.replace('2026', `<span class="js-year">${new Date().getFullYear()}</span>`);
                document.getElementById('dynamic-topbar-label').innerHTML = label;
            }
            if(siteContent.topbar_readout) document.getElementById('dynamic-topbar-readout').textContent = siteContent.topbar_readout;
            if(siteContent.marquee_text) {
                const items = siteContent.marquee_text.split('/').map(s => s.trim()).filter(s => s !== '');
                let html = '';
                items.forEach((item) => {
                    html += `<span>${item}</span><span class="ark-marquee-sep">/</span>`;
                });
                document.getElementById('marqueeTrack').innerHTML = html;
            }

            // Hero
            if(siteContent.hero_title) document.getElementById('dynamic-hero-title').textContent = siteContent.hero_title;
            if(siteContent.hero_subtitle) document.getElementById('dynamic-hero-subtitle').textContent = siteContent.hero_subtitle;
            if(siteContent.hero_lead) document.getElementById('dynamic-hero-lead').textContent = siteContent.hero_lead;
            if(siteContent.hero_availability) document.getElementById('dynamic-hero-availability').textContent = siteContent.hero_availability;
            if(siteContent.hero_focus) document.getElementById('dynamic-hero-focus').textContent = siteContent.hero_focus;
            if(siteContent.hero_mode) document.getElementById('dynamic-hero-mode').textContent = siteContent.hero_mode;
            if(siteContent.hero_image) document.getElementById('dynamic-hero-image').src = siteContent.hero_image;
            if(siteContent.hero_resume_url) document.getElementById('dynamic-hero-resume').href = siteContent.hero_resume_url;
            if(siteContent.hero_resume_text) document.getElementById('dynamic-hero-resume-text').textContent = siteContent.hero_resume_text;

            // About
            if(siteContent.about_quote) document.getElementById('dynamic-about-quote').textContent = `"${siteContent.about_quote}"`;
            if(siteContent.about_text) document.getElementById('dynamic-about-text').textContent = siteContent.about_text;
            if(siteContent.about_progress) document.getElementById('dynamic-about-progress').style.width = `${siteContent.about_progress}%`;
            if(siteContent.about_image) document.getElementById('dynamic-about-image').src = siteContent.about_image;

            // Contact
            if(siteContent.contact_github) document.getElementById('dynamic-link-github').href = siteContent.contact_github;
            if(siteContent.contact_linkedin) document.getElementById('dynamic-link-linkedin').href = siteContent.contact_linkedin;
            if(siteContent.contact_email) document.getElementById('dynamic-link-email').href = siteContent.contact_email;
            if(siteContent.hero_resume_url) document.getElementById('dynamic-link-resume').href = siteContent.hero_resume_url;
            if(siteContent.contact_logo) document.getElementById('dynamic-contact-logo').src = siteContent.contact_logo;
            
            if(siteContent.contact_legal_1) document.getElementById('dynamic-legal-1').textContent = siteContent.contact_legal_1;
            if(siteContent.contact_legal_2) document.getElementById('dynamic-legal-2').textContent = siteContent.contact_legal_2;
            if(siteContent.contact_legal_3) document.getElementById('dynamic-legal-3').textContent = siteContent.contact_legal_3;
            if(siteContent.contact_copyright) document.getElementById('dynamic-copyright').textContent = siteContent.contact_copyright;
            
            // Footer
            if(siteContent.footer_left) document.getElementById('dynamic-footer-left').innerHTML = `${siteContent.footer_left.replace('2026', '<span class="js-year">' + new Date().getFullYear() + '</span>')}`;
            if(siteContent.footer_right) document.getElementById('dynamic-footer-right').innerHTML = `${siteContent.footer_right.replace('2026', '<span class="js-year">' + new Date().getFullYear() + '</span>')}`;
            
            initMarquee();
        }

        // 2. Fetch Projects (Sort by sort_order first)
        const { data: projs } = await supabaseClient.from('projects').select('*')
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });
        projectsData = projs || [];
        renderProjects();

        // 3. Fetch Skills (Sort by sort_order first)
        const { data: skills } = await supabaseClient.from('skills').select('*')
            .order('sort_order', { ascending: true })
            .order('category');
        skillsData = skills || [];
        renderSkills();
    }

    function renderProjects() {
        const container = document.getElementById('dynamic-project-slides');
        const progContainer = document.getElementById('dynamic-project-progress');
        const totalNum = document.querySelector('.proj-total-num');
        
        if (projectsData.length === 0) {
            container.innerHTML = '<p style="color:white; padding:2rem;">No projects. Click "+ ADD PROJECT" to start.</p>';
            return;
        }

        let html = ''; let progHtml = '';
        projectsData.forEach((proj, i) => {
            const active = i === 0 ? 'is-active' : '';
            const showText = i === 0 ? 'show-text' : '';
            const imgSrc = proj.image_url || 'assets/images/logo.png';
            
            const editBtn = `<button class="ark-edit-btn" onclick='openModal("project", ${JSON.stringify(proj).replace(/'/g, "&#39;")})'>EDIT</button>`;

            html += `
                <div class="ark-project-slide ${active}" data-link="${proj.link || ''}">
                    ${editBtn}
                    <div class="ark-project-visual">
                        <div class="ark-project-img-wrapper">
                            <div class="ark-board-face ark-board-front"><img src="${imgSrc}" alt="${proj.title}"></div>
                            <div class="ark-board-face ark-board-back"><img src="${imgSrc}" alt=""></div>
                        </div>
                    </div>
                    <div class="ark-project-info ${showText}">
                        <div class="ark-project-text">
                            <p class="ark-project-kicker">// PROJECT.${String(i+1).padStart(2,'0')} // ${proj.category ? proj.category.toUpperCase() : 'SYSTEM'}</p>
                            <h3 class="ark-project-title">${proj.title}</h3>
                            <p class="ark-project-desc">${proj.description}</p>
                            <div class="ark-project-tags">${proj.tags ? proj.tags.toUpperCase() : 'PROJECT'}</div>
                        </div>
                    </div>
                </div>
            `;
            progHtml += `<span class="ark-progress-segment ${i === 0 ? 'is-active' : ''}"></span>`;
        });
        container.innerHTML = html; progContainer.innerHTML = progHtml;
        totalNum.textContent = String(projectsData.length).padStart(2, '0');
        initProjectSlider();
    }

    function renderSkills() {
        const container = document.getElementById('dynamic-skills-track');
        if (skillsData.length === 0) { container.innerHTML = '<p style="color:black; padding:2rem;">No skills.</p>'; return; }
        
        let html = '';
        skillsData.forEach((skill, i) => {
            const active = i === 0 ? 'is-active' : '';
            const editBtn = `<button class="ark-edit-btn" onclick='openModal("skill", ${JSON.stringify(skill).replace(/'/g, "&#39;")})'>EDIT</button>`;
            
            html += `
                <div class="ark-skill-slide ${active}">
                    <div class="ark-skill-card">
                        ${editBtn}
                        <div class="ark-skill-card-num">${String(i+1).padStart(2,'0')}</div>
                        <h3>${skill.category.toUpperCase()}</h3>
                        <p>${skill.name}</p>
                        <div class="ark-skill-card-tags">${skill.description || 'TECHNICAL SKILL'}</div>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
        initSkillsSlider();
    }

    /* ═══════════════════════════════════════════════════════
       5. SLIDER LOGIC (Original)
       ═══════════════════════════════════════════════════════ */
    function initProjectSlider() {
        const slides = Array.from(document.querySelectorAll(".ark-project-slide"));
        const prevBtns = Array.from(document.querySelectorAll(".proj-prev"));
        const nextBtns = Array.from(document.querySelectorAll(".proj-next"));
        const currentNumEls = Array.from(document.querySelectorAll(".proj-current-num"));
        const progressSegments = Array.from(document.querySelectorAll(".ark-progress-segment"));
        const globalProjectBtn = document.getElementById("globalProjectBtn");
        const radarDecor = document.getElementById("radarDecor");
        
        if (!slides.length || !prevBtns.length || !nextBtns.length) return;

        let currentIndex = 0; let isAnimating = false; let globalRotation = 0; let slowSpinAnim = null; let typewriterTimeout = null; 

        function typeWriter(element, text, speed, callback) {
            if (typewriterTimeout) clearTimeout(typewriterTimeout);
            element.textContent = ""; let i = 0;
            function type() {
                if (i < text.length) { element.textContent += text.charAt(i); i++; typewriterTimeout = setTimeout(type, speed); } else { if (callback) callback(); }
            } type();
        }

        slides.forEach(slide => {
            const title = slide.querySelector(".ark-project-title");
            if (title) { title.dataset.original = title.textContent.trim(); title.setAttribute("aria-label", title.dataset.original); }
        });

        // Initial Link Update
        if (globalProjectBtn && slides[0]) {
            const initialLink = slides[0].getAttribute('data-link');
            if (initialLink) globalProjectBtn.href = initialLink;
            else { globalProjectBtn.style.opacity = '0.5'; globalProjectBtn.style.pointerEvents = 'none'; }
        }

        function startSlowSpin(wrapper, startAngle = 0) {
            if (!wrapper || prefersReduced) return;
            if (slowSpinAnim) slowSpinAnim.cancel();
            slowSpinAnim = wrapper.animate([{ transform: `rotateY(${startAngle}deg)` }, { transform: `rotateY(${startAngle + 360}deg)` }], { duration: 25000, iterations: Infinity, easing: 'linear' });
        }

        function getCurrentRotation(el) {
            const st = window.getComputedStyle(el); const tm = st.getPropertyValue("transform");
            if (tm && tm !== "none") {
                const values = tm.split('(')[1].split(')')[0].split(','); const m11 = parseFloat(values[0]); const m13 = parseFloat(values[2]);
                let angle = Math.atan2(-m13, m11) * (180 / Math.PI); return angle < 0 ? angle + 360 : angle;
            } return 0;
        }

        const firstWrapper = slides[0].querySelector(".ark-project-img-wrapper");
        if (firstWrapper) startSlowSpin(firstWrapper, 0);

        function updateSlide(index, direction) {
            if (isAnimating) return; isAnimating = true;
            const currentSlide = slides[currentIndex]; const nextSlide = slides[index];
            const currentWrapper = currentSlide.querySelector(".ark-project-img-wrapper");
            
            if (radarDecor && !prefersReduced) { radarDecor.classList.remove("spin-burst"); void radarDecor.offsetWidth; radarDecor.classList.add("spin-burst"); }

            const nextInfo = nextSlide.querySelector(".ark-project-info"); const nextTitle = nextSlide.querySelector(".ark-project-title");
            nextInfo.classList.remove("show-text"); nextTitle.textContent = ""; 

            if (prefersReduced) {
                currentSlide.classList.remove("is-active"); if (direction === "next") currentSlide.classList.add("is-prev"); else currentSlide.classList.remove("is-prev");
                nextSlide.classList.remove("is-prev"); nextSlide.classList.add("is-active");
                currentIndex = index; currentNumEls.forEach(el => el.textContent = String(currentIndex + 1).padStart(2, "0")); progressSegments.forEach((seg, i) => seg.classList.toggle("is-active", i === currentIndex));
                nextInfo.classList.add("show-text"); nextTitle.textContent = nextTitle.dataset.original; isAnimating = false; return;
            }

            const currentAngle = getCurrentRotation(currentWrapper); const spinDir = direction === 'next' ? 1 : -1;
            const targetAngle = currentAngle + (360 * spinDir); const midAngle = currentAngle + (90 * spinDir); 
            if (slowSpinAnim) slowSpinAnim.cancel();

            const firstHalfSpin = currentWrapper.animate([{ transform: `rotateY(${currentAngle}deg)` }, { transform: `rotateY(${midAngle}deg)` }], { duration: 150, easing: 'ease-in', fill: 'forwards' });

            firstHalfSpin.onfinish = () => {
                firstHalfSpin.cancel(); currentSlide.classList.remove("is-active");
                if (direction === "next") currentSlide.classList.add("is-prev"); else currentSlide.classList.remove("is-prev");
                nextSlide.classList.remove("is-prev"); nextSlide.classList.add("is-active");
                currentIndex = index; currentNumEls.forEach(el => el.textContent = String(currentIndex + 1).padStart(2, "0")); progressSegments.forEach((seg, i) => seg.classList.toggle("is-active", i === currentIndex));

                if (globalProjectBtn) {
                    const newLink = nextSlide.getAttribute('data-link');
                    if (newLink) { globalProjectBtn.href = newLink; globalProjectBtn.style.opacity = '1'; globalProjectBtn.style.pointerEvents = 'auto'; }
                    else { globalProjectBtn.style.opacity = '0.5'; globalProjectBtn.style.pointerEvents = 'none'; }
                }

                const nextWrapper = nextSlide.querySelector(".ark-project-img-wrapper");
                nextWrapper.style.transform = `rotateY(${midAngle}deg)`; 
                const secondHalfSpin = nextWrapper.animate([{ transform: `rotateY(${midAngle}deg)` }, { transform: `rotateY(${targetAngle}deg)` }], { duration: 450, easing: 'ease-out', fill: 'forwards' });

                secondHalfSpin.onfinish = () => {
                    secondHalfSpin.cancel(); nextWrapper.style.transform = ""; globalRotation = targetAngle % 360; startSlowSpin(nextWrapper, globalRotation);
                    typeWriter(nextTitle, nextTitle.dataset.original, 40, () => { nextInfo.classList.add("show-text"); isAnimating = false; });
                };
            };
        }

        nextBtns.forEach(btn => btn.addEventListener("click", () => updateSlide((currentIndex + 1) % slides.length, "next")));
        prevBtns.forEach(btn => btn.addEventListener("click", () => updateSlide((currentIndex - 1 + slides.length) % slides.length, "prev")));

        const initialInfo = slides[0].querySelector(".ark-project-info"); const initialTitle = slides[0].querySelector(".ark-project-title");
        setTimeout(() => { typeWriter(initialTitle, initialTitle.dataset.original, 40, () => { initialInfo.classList.add("show-text"); }); }, 500);
    }

    function initSkillsSlider() {
        const wrap = document.getElementById("skillsWrap"); const slides = Array.from(document.querySelectorAll(".ark-skill-slide"));
        const prevBtn = document.querySelector(".skills-prev"); const nextBtn = document.querySelector(".skills-next");
        if (!wrap || !slides.length || !prevBtn || !nextBtn) return;

        const OFFSET = 20; let currentIndex = 0; let scrollTimer = null;
        function setButtonState(btn, disabled) { btn.disabled = disabled; btn.setAttribute("aria-disabled", String(disabled)); btn.style.opacity = disabled ? "0.3" : "1"; }
        function applyState() { slides.forEach((slide, index) => slide.classList.toggle("is-active", index === currentIndex)); setButtonState(prevBtn, currentIndex === 0); setButtonState(nextBtn, currentIndex === slides.length - 1); }
        function goTo(index) { currentIndex = Math.max(0, Math.min(slides.length - 1, index)); applyState(); wrap.scrollTo({ left: slides[currentIndex].offsetLeft - OFFSET, behavior: prefersReduced ? "auto" : "smooth" }); }
        function syncFromScroll() {
            let nearest = 0; let best = Infinity;
            slides.forEach((slide, i) => { const d = Math.abs(slide.offsetLeft - OFFSET - wrap.scrollLeft); if (d < best) { best = d; nearest = i; } });
            if (nearest !== currentIndex) { currentIndex = nearest; applyState(); }
        }
        wrap.addEventListener("scroll", () => { clearTimeout(scrollTimer); scrollTimer = setTimeout(syncFromScroll, 120); }, { passive: true });
        nextBtn.addEventListener("click", () => goTo(currentIndex + 1)); prevBtn.addEventListener("click", () => goTo(currentIndex - 1));
        setTimeout(() => goTo(0), 100);
    }

    // INIT
    document.addEventListener("DOMContentLoaded", () => {
        checkAuth();
        fetchAndRender();
    });

})();