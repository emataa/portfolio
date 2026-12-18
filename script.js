(() => {
  "use strict";

  // 1. Footer year
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // 2. Header border on scroll
  const header = document.getElementById("siteHeader");
  if (header) {
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // 2b. Mobile nav toggle
  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("primary-nav");
  if (navToggle && siteNav) {
    // Content behind the open overlay is made inert so focus stays in the menu.
    const behind = [document.querySelector("main"), document.querySelector(".site-footer")];
    const setNav = (open, { returnFocus = false } = {}) => {
      siteNav.classList.toggle("is-open", open);
      navToggle.classList.toggle("is-active", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      document.body.style.overflow = open ? "hidden" : "";
      behind.forEach((el) => el && (el.inert = open));
      if (returnFocus) navToggle.focus();
    };
    const isOpen = () => siteNav.classList.contains("is-open");

    navToggle.addEventListener("click", () => setNav(!isOpen()));
    // Close nav when a link is tapped
    siteNav.querySelectorAll("a[data-nav]").forEach((link) => {
      link.addEventListener("click", () => setNav(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) setNav(false, { returnFocus: true });
    });
    // Don't leave the page locked if the viewport grows past the mobile layout.
    const desktop = window.matchMedia("(min-width: 681px)");
    desktop.addEventListener("change", (e) => {
      if (e.matches && isOpen()) setNav(false);
    });
  }

  // 3. Reveal on scroll
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  // 4. The terminal. kettle (the emulator, section 5) registers itself here
  // so the `kettle` command can run it inside the terminal output.
  let kettleApi = null;

  // The zsh pane is a small interactive shell: visitors type commands (or
  // tap the suggestions) to read about Ken, and `kettle <rom>` drives the
  // emulator in the other tab. Output is built from DOM nodes, never from
  // HTML strings, so whatever is typed is only ever shown as text.
  const term = document.getElementById("zsh-terminal");
  const termLog = document.getElementById("term-log");
  const termForm = document.getElementById("term-form");
  const termInput = document.getElementById("term-input");
  const RESUME = "assets/kenneth-emata-resume.pdf";
  const ROM_NAMES = { invaders: "invaders.ch8", pong: "pong.ch8", maze: "10print_maze.ch8" };

  // a part is plain text, or { text, cls } for colour, or { text, href } for a link
  const line = (...parts) => {
    const p = document.createElement("p");
    p.className = "out";
    for (const part of parts) {
      if (typeof part === "string") { p.append(part); continue; }
      const el = document.createElement(part.href ? "a" : "span");
      el.textContent = part.text;
      if (part.cls) el.className = part.cls;
      if (part.href) {
        el.href = part.href;
        if (/^https?:|\.pdf$/.test(part.href)) { el.target = "_blank"; el.rel = "noopener"; }
      }
      p.append(el);
    }
    return p;
  };
  // two columns: the first a fixed width in ch, the second wraps inside its own column
  const row = (width, first, ...rest) => {
    const p = line(first, ...rest);
    p.classList.add("row");
    p.style.setProperty("--col", `${width}ch`);
    // both cells are elements: a bare whitespace text node would not become a grid cell
    const [head, ...tail] = p.childNodes;
    const cell = document.createElement("span");
    cell.append(head);
    const body = document.createElement("span");
    body.append(...tail);
    p.replaceChildren(cell, body);
    return p;
  };
  const gap =() => line(" ");
  const k = (text) => ({ text, cls: "t-key" });
  const v = (text) => ({ text, cls: "t-val" });
  const dim = (text) => ({ text, cls: "t-dim" });

  const HELP = [
    ["whoami", "who I am"],
    ["experience", "where I've worked"],
    ["projects", "what I've built"],
    ["skills", "languages and tools"],
    ["kettle [rom]", "run my emulator: invaders, pong or maze"],
    ["resume", "open my resume (PDF)"],
    ["contact", "email, LinkedIn, GitHub"],
    ["clear", "clear the screen"],
  ];

  const commands = {
    help: () => [
      line("Commands you can run:"),
      ...HELP.map(([c, d]) => row(14, k(c), dim(d))),
    ],
    whoami: () => [
      line({ text: "Ken Emata", cls: "t-name" }),
      line("Computer Science @ Simon Fraser University, Vancouver"),
    ],
    experience: () => [
      row(16, v("Oct – Dec 2026"), "Software QA Developer Intern ", dim("@ Big Bazzaar")),
      row(16, " ", dim("Playwright, GitHub Actions · 0 → 63 tests, 12 → 0 vulnerabilities")),
      row(16, v("Jun 2025 – now"), "Coding Teacher ", dim("@ STEMA")),
      row(16, " ", dim("Python, JavaScript, Scratch and robotics lessons for 30+ students")),
    ],
    projects: () => [
      ...[
        ["kettle/", "CHIP-8 emulator in Rust", "https://github.com/emataa/kettle"],
        ["cubic/", "co-op puzzle game, Best Design @ StormHacks 2026", "https://playcubic.tech/"],
        ["cpu-pipeline/", "superscalar CPU pipeline simulator in C++", "https://github.com/emataa/305-Final"],
        ["connect-four/", "Connect Four over raw TCP sockets", "https://github.com/emataa/CMPT371_A3_ConnectFour/tree/main"],
        ["cellar/", "CLI password manager", "https://github.com/emataa/cellar"],
        ["turtle-trips/", "AI travel planner", "https://github.com/ltanafranca1004/Turtle-Trips-AI"],
        ["marketmimic/", "stock trading simulator", "https://github.com/munir-nuggets/CMPT276-project"],
      ].map(([n, d, href]) => row(15, { text: n, href, cls: "t-key" }, dim(d))),
      line(dim("More detail on the "), { text: "Projects page", href: "projects.html" }, dim(".")),
    ],
    skills: () => [
      line(k("languages "), " = ", v('["Rust", "C", "C++", "Python", "TypeScript", "Java"]')),
      line(k("frameworks"), " = ", v('["React", "Node.js", "Flask", "Socket.io", "WebRTC"]')),
      line(k("testing   "), " = ", v('["Playwright", "axe-core", "Selenium", "pytest"]')),
      line(k("tools     "), " = ", v('["Git", "GitHub Actions", "Docker", "Linux", "Neovim"]')),
    ],
    contact: () => [
      row(10, k("email"), { text: "kea31@sfu.ca", href: "mailto:kea31@sfu.ca" }),
      row(10, k("linkedin"), { text: "in/kenemata", href: "https://www.linkedin.com/in/kenemata/" }),
      row(10, k("github"), { text: "emataa", href: "https://github.com/emataa" }),
    ],
    resume: () => {
      window.open(RESUME, "_blank", "noopener");
      return [line("Opening ", { text: "kenneth-emata-resume.pdf", href: RESUME }, dim(" in a new tab"))];
    },
    kettle: (args) => {
      const arg = (args[0] || "invaders").toLowerCase();
      if (arg === "stop" || arg === "q" || arg === "quit") {
        kettleApi?.stop();
        return [line(dim("kettle: stopped"))];
      }
      if (arg === "ls" || arg === "--list") {
        return [line("ROMs: ", v("invaders"), dim(" · "), v("pong"), dim(" · "), v("maze"))];
      }
      const want = arg.replace(/\.ch8$/, "").replace(/^10print_/, "");
      if (!ROM_NAMES[want] || !kettleApi) {
        return [line("kettle: no ROM called ", v(args[0])), line(dim("try: kettle invaders · kettle pong · kettle maze"))];
      }
      const hz = kettleApi.start(want);
      return [
        line(dim("kettle: "), "running ", v(ROM_NAMES[want]), dim(` at ${hz}Hz · `), k("kettle stop"), dim(" to stop")),
        kettleApi.screen,
      ];
    },
    sudo: () => [line("ken is not in the sudoers file. This incident will be reported… to ", { text: "kea31@sfu.ca", href: "mailto:kea31@sfu.ca" })],
  };
  const aliases = {
    ls: "projects", "ls ~/projects": "projects", "cat ~/toolchain.toml": "skills", toolchain: "skills",
    "cat ~/experience": "experience", work: "experience", email: "contact", "?": "help", man: "help",
    "./kettle": "kettle", "cargo run": "kettle",
  };

  const clearLog = () => {
    kettleApi?.park();
    termLog.replaceChildren();
  };

  const history = [];
  let histAt = 0;
  const run = (raw) => {
    const input = raw.trim().replace(/\s+/g, " ");
    const echo = line({ text: "ken@pc", cls: "prompt" }, ":", { text: "~", cls: "path" }, { text: "$", cls: "sigil" }, " ", input);
    echo.className = "cmd";
    termLog.append(echo);
    if (input) { history.push(input); histAt = history.length; }
    if (!input) return;
    const resolved = aliases[input.toLowerCase()] || input;
    const [name, ...args] = resolved.split(" ");
    const cmd = name.toLowerCase();
    if (cmd === "clear") { clearLog(); return; }
    const out = commands[cmd]
      ? commands[cmd](args)
      : [line("zsh: command not found: ", v(name)), line(dim("Type "), k("help"), dim(" for the list."))];
    termLog.append(...out, gap());
    term.scrollTop = term.scrollHeight;
    // the emulator's screen may still be laying out: scroll again next frame
    requestAnimationFrame(() => { term.scrollTop = term.scrollHeight; });
  };

  if (term && termLog && termForm && termInput) {
    termForm.addEventListener("submit", (e) => {
      e.preventDefault();
      run(termInput.value);
      termInput.value = "";
    });
    termInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        if (!history.length) return;
        e.preventDefault();
        histAt = Math.max(0, Math.min(history.length, histAt + (e.key === "ArrowUp" ? -1 : 1)));
        termInput.value = history[histAt] || "";
      } else if (e.key === "Tab" && termInput.value.trim()) {
        // complete a unique command name; an empty line keeps Tab for focus
        const typed = termInput.value.trim().toLowerCase();
        const hits = [...Object.keys(commands), "clear"].filter((c) => c.startsWith(typed));
        if (hits.length === 1 && hits[0] !== typed) { e.preventDefault(); termInput.value = hits[0] + " "; }
      } else if (e.key === "l" && e.ctrlKey) {
        e.preventDefault();
        clearLog();
      }
    });
    term.querySelectorAll("[data-cmd]").forEach((chip) =>
      chip.addEventListener("click", (e) => {
        run(chip.getAttribute("data-cmd"));
        // mouse users carry on typing; keyboard and touch users keep their place
        if (e.detail > 0 && window.matchMedia("(pointer: fine)").matches) termInput.focus({ preventScroll: true });
      }),
    );
    // a click anywhere on the screen (not on a link or chip) puts the caret in the prompt
    term.addEventListener("click", (e) => {
      if (!e.target.closest("a, button") && !window.getSelection()?.toString()) termInput.focus();
    });
  }

  // 5. Interactive CHIP-8 VM Interpreter
  const canvas = document.getElementById("chip8-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const W = 64,
    H = 32,
    SCALE = 8,
    START = 0x200;

  const prog = (setup, loop, data, ipf) => {
    const L = START + setup.length * 2;
    return { code: [...setup, ...loop(L), 0x1000 | L], data, ipf };
  };

  const alienRow = [0xd018, 0x8400, 0x7410, 0xd418, 0x8500, 0x7520, 0xd518];

  const ROMS = {
    invaders: prog(
      [
        0x6004,
        0x6104,
        0x6201,
        0x661c,
        0x691d,
        0x681f,
        0x671a,
        0xa300,
        ...alienRow,
        0xa320,
        0xd693,
        0xa340,
        0xd872,
      ],
      () => [
        0xa300,
        ...alienRow,
        0x8024,
        0x4018,
        0x62ff,
        0x4004,
        0x6201,
        ...alienRow,
        0xa340,
        0xd872,
        0x77fe,
        0x4700,
        0x671a,
        0xd872,
      ],
      {
        0x300: [0x18, 0x3c, 0x7e, 0xdb, 0xff, 0x24, 0x5a, 0xa5],
        0x320: [0x18, 0x3c, 0xff],
        0x340: [0x80, 0x80],
      },
      10,
    ),
    pong: prog(
      [
        0x6020, 0x6110, 0x6201, 0x6301, 0xa310, 0x6401, 0x650c, 0xd458, 0x643d,
        0xd458, 0xa300,
      ],
      () => [
        0xd012, 0x8024, 0x8134, 0xd012, 0x4037, 0x62ff, 0x4005, 0x6201, 0x411e,
        0x63ff, 0x4100, 0x6301,
      ],
      { 0x300: [0xc0, 0xc0], 0x310: Array(8).fill(0xc0) },
      14,
    ),
    maze: prog(
      [0x6000, 0x6100],
      (L) => [
        0xc201,
        0xa300,
        0x4200,
        0xa308,
        0xd018,
        0x7008,
        0x3040,
        0x1000 | L,
        0x6000,
        0x7108,
        0x3120,
        0x1000 | L,
        0x00e0,
        0x6100,
      ],
      {
        0x300: [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80],
        0x308: [0x80, 0x40, 0x20, 0x10, 0x08, 0x04, 0x02, 0x01],
      },
      8,
    ),
  };

  const m = {
    ram: new Uint8Array(4096),
    v: new Uint8Array(16),
    px: new Uint8Array(W * H),
    pc: START,
    i: 0,
    dt: 0x1b,
    op: 0,
  };
  let rom = ROMS.invaders;

  const load = (r) => {
    rom = r;
    m.ram.fill(0);
    m.v.fill(0);
    m.px.fill(0);
    m.pc = START;
    m.i = 0;
    m.dt = 0x1b;
    m.op = 0;
    r.code.forEach((w, k) => {
      m.ram[START + 2 * k] = w >> 8;
      m.ram[START + 2 * k + 1] = w & 255;
    });
    for (const [addr, bytes] of Object.entries(r.data)) {
      m.ram.set(bytes, Number(addr));
    }
  };

  const drawSprite = (x0, y0, n) => {
    let hit = 0;
    for (let r = 0; r < n; r++) {
      const bits = m.ram[(m.i + r) & 0xfff];
      for (let c = 0; c < 8; c++) {
        if (bits & (0x80 >> c)) {
          const k = ((y0 + r) % H) * W + ((x0 + c) % W);
          hit |= m.px[k];
          m.px[k] ^= 1;
        }
      }
    }
    m.v[15] = hit;
  };

  const step = () => {
    const op = (m.ram[m.pc] << 8) | m.ram[m.pc + 1];
    m.op = op;
    m.pc = (m.pc + 2) & 0xfff;
    // DT now decremented in frame loop at 60Hz, not per-instruction
    const x = (op >> 8) & 15,
      y = (op >> 4) & 15,
      n = op & 15;
    const nn = op & 255,
      nnn = op & 0xfff;
    switch (op >> 12) {
      case 0x0:
        if (op === 0x00e0) m.px.fill(0);
        break;
      case 0x1:
        m.pc = nnn;
        break;
      case 0x3:
        if (m.v[x] === nn) m.pc += 2;
        break;
      case 0x4:
        if (m.v[x] !== nn) m.pc += 2;
        break;
      case 0x6:
        m.v[x] = nn;
        break;
      case 0x7:
        m.v[x] += nn;
        break;
      case 0x8:
        if (n === 0) m.v[x] = m.v[y];
        else if (n === 4) {
          const sum = m.v[x] + m.v[y];
          m.v[x] = sum;
          m.v[15] = sum > 255 ? 1 : 0;
        }
        break;
      case 0xa:
        m.i = nnn;
        break;
      case 0xc:
        m.v[x] = Math.floor(Math.random() * 256) & nn;
        break;
      case 0xd:
        drawSprite(m.v[x], m.v[y], n);
        break;
    }
  };

  // Canvas colors come from the CSS tokens so the palette lives in one place.
  // Read them off the canvas: the emulator window scopes its own dark set.
  const rootStyle = getComputedStyle(canvas);
  const token = (name, fallback) =>
    rootStyle.getPropertyValue(name).trim() || fallback;
  const COLORS = {
    screen: token("--screen", "#141322"),
    scanline: token("--emerald-faint", "rgba(162, 210, 255, 0.05)"),
    pixel: token("--pixel", "#ffafcc"),
  };

  const render = () => {
    ctx.fillStyle = COLORS.screen;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle CRT scanline grid
    ctx.fillStyle = COLORS.scanline;
    for (let y = 0; y < H; y++) {
      ctx.fillRect(0, y * SCALE, canvas.width, 1);
    }

    // Periwinkle phosphor: active pixels
    ctx.fillStyle = COLORS.pixel;
    for (let k = 0; k < m.px.length; k++) {
      if (m.px[k]) {
        ctx.fillRect(
          (k % W) * SCALE,
          Math.floor(k / W) * SCALE,
          SCALE - 1,
          SCALE - 1,
        );
      }
    }
  };

  let running = false;
  let last = -1,
    acc = 0;
  const FRAME_MS = 1000 / 60;

  const setRunning = (on) => {
    boot.pending = false; // any control skips the power-on
    running = on;
    acc = 0;
    last = -1; // reset so next frame doesn't spike
  };

  // The emulator is a nonessential loop: do no work while it's off-screen.
  let onScreen = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    }).observe(canvas);
  }

  // CRT power-on, drawn on the canvas: the beam sweeps out to a bright line,
  // then opens to the full raster and fades into the running program.
  // Timed to land as the emulator window finishes arriving.
  const boot = { pending: false, start: -1, DELAY: 300, LINE: 200, OPEN: 380 };
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const drawBoot = (elapsed) => {
    const w = canvas.width,
      h = canvas.height;
    ctx.fillStyle = COLORS.screen;
    ctx.fillRect(0, 0, w, h);
    if (elapsed < 0) return; // screen still off
    ctx.fillStyle = COLORS.pixel;
    if (elapsed < boot.LINE) {
      const lw = w * easeOut(elapsed / boot.LINE);
      ctx.fillRect((w - lw) / 2, h / 2 - 1, lw, 2);
      return;
    }
    const p = easeOut(Math.min((elapsed - boot.LINE) / boot.OPEN, 1));
    const rh = Math.max(2, h * p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, (h - rh) / 2, w, rh);
    ctx.clip();
    render();
    ctx.globalAlpha = 0.55 * (1 - p);
    ctx.fillStyle = COLORS.pixel;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  const frame = (t) => {
    requestAnimationFrame(frame);
    if (boot.pending) {
      if (boot.start < 0) {
        // Power on when the screen is first seen (it starts below the fold
        // on phones); a short delay only if that's at page load.
        if (!onScreen) return drawBoot(-1);
        boot.start = t;
        if (t > 1000) boot.DELAY = 60;
      }
      const elapsed = t - boot.start - boot.DELAY;
      drawBoot(elapsed);
      if (elapsed < boot.LINE + boot.OPEN) return;
      boot.pending = false; // hand over to the program
      last = -1;
      render();
      return;
    }
    if (!running || !onScreen) {
      last = -1; // no catch-up burst when it comes back into view
      return;
    }

    // Skip first frame or resume to avoid huge delta spike
    if (last < 0) {
      last = t;
      return;
    }

    const dt = t - last;
    last = t;

    // Clamp to 2 frames max to prevent spiral-of-death stutter
    acc = Math.min(acc + dt, FRAME_MS * 2);

    let ran = false;
    while (acc >= FRAME_MS) {
      acc -= FRAME_MS;
      for (let k = 0; k < rom.ipf; k++) step();
      // Tick delay timer at 60Hz (once per frame tick, not per instruction)
      if (m.dt > 0) m.dt--;
      ran = true;
    }
    if (ran) {
      render();
    }
  };

  // The VRAM tag reports the real clock: instructions per frame × 60Hz
  const vramTag = document.getElementById("vram-tag");
  const screen = document.getElementById("kettle-run");
  const holder = document.getElementById("kettle-holder");
  const ROM_FILES = { invaders: "invaders.ch8", pong: "pong.ch8", maze: "10print_maze.ch8" };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  kettleApi = {
    screen,
    // load a ROM and run it; returns the clock in Hz
    start(key) {
      load(ROMS[key] || ROMS.invaders);
      canvas.setAttribute("aria-label", `kettle, a CHIP-8 emulator, running ${ROM_FILES[key]}`);
      if (vramTag) vramTag.textContent = `64×32 VRAM · ${rom.ipf * 60}Hz`;
      setRunning(true);
      if (!reduceMotion) {
        boot.pending = true; // the CRT power-on plays each time a ROM starts
        boot.start = -1;
      } else {
        render();
      }
      return rom.ipf * 60;
    },
    stop() {
      setRunning(false);
    },
    // take the screen out of the terminal (on clear) without losing it
    park() {
      setRunning(false);
      if (holder && screen) holder.append(screen);
    },
  };

  requestAnimationFrame(frame);
})();

// About photos: one at a time, swipe or scroll sideways; dots jump and show position
(() => {
  "use strict";
  const track = document.getElementById("about-track");
  const dots = document.getElementById("about-dots");
  if (!track || !dots) return;
  const buttons = [...dots.querySelectorAll("button")];
  const slides = [...track.children];
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  buttons.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      track.scrollTo({ left: slides[i].offsetLeft, behavior: still.matches ? "auto" : "smooth" });
    });
  });

  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const i = slides.indexOf(entry.target);
        buttons.forEach((b, j) => b.setAttribute("aria-current", String(i === j)));
      }
    },
    { root: track, threshold: 0.6 }
  );
  slides.forEach((s) => seen.observe(s));
})();
