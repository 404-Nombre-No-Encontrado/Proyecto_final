/* =========================================================
   MIPS monociclo · reporte técnico
   JavaScript vanilla: tema, índice, datos, recorrido y figuras.
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  const REG_NAMES = [
    "$zero", "$at", "$v0", "$v1", "$a0", "$a1", "$a2", "$a3",
    "$t0", "$t1", "$t2", "$t3", "$t4", "$t5", "$t6", "$t7",
    "$s0", "$s1", "$s2", "$s3", "$s4", "$s5", "$s6", "$s7",
    "$t8", "$t9", "$k0", "$k1", "$gp", "$sp", "$fp", "$ra"
  ];

  const CTRL_ORDER = ["RegDst", "ALUSrc", "MemtoReg", "RegWrite", "MemRead", "MemWrite", "Branch", "Jump", "ExtOp"];

  const CTRL_MEANING = {
    RegDst: { 0: "registro destino = rt", 1: "registro destino = rd" },
    ALUSrc: { 0: "segundo operando = DR2", 1: "segundo operando = inm_ext" },
    MemtoReg: { 0: "se escribe el resultado de la ALU", 1: "se escribe el dato de memoria" },
    RegWrite: { 0: "no se escribe el banco", 1: "se escribe el banco en el flanco" },
    MemRead: { 0: "sin lectura", 1: "lee la memoria" },
    MemWrite: { 0: "sin escritura", 1: "escribe en el flanco" },
    Branch: { 0: "— (no activo)", 1: "es beq; salta si Zero = 1" },
    Jump: { 0: "— (no activo)", 1: "es j; el PC toma el destino" },
    ExtOp: { 0: "extensión con ceros", 1: "extensión con signo" }
  };

  const ALU_OP_MEANING = {
    "000": "suma (lw, sw, addi)",
    "001": "resta (beq)",
    "010": "la operación la define funct",
    "011": "AND (andi)",
    "100": "OR (ori)",
    "101": "slt (slti)"
  };

  const ALU_CTL_MEANING = {
    "0010": "suma",
    "0110": "resta",
    "0000": "AND",
    "0001": "OR",
    "0111": "slt"
  };

  const state = {
    casos: [],
    recorrido: [],
    filter: "todos",
    current: null,
    stepIndex: 0,
    walkSvg: null
  };

  /* ---------------- Utilidades ---------------- */
  function statusBadge(status) {
    const s = String(status || "pendiente").toLowerCase();
    if (s === "pass") return '<span class="status status-pass">PASS</span>';
    if (s === "fail") return '<span class="status status-fail">FAIL</span>';
    return '<span class="status status-pending">pendiente</span>';
  }

  function legacyCopy(text) {
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        ok ? resolve() : reject(new Error("No se pudo copiar"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    return legacyCopy(text);
  }

  function parseControls(str) {
    const bits = String(str || "").replace(/_/g, "");
    const out = {};
    CTRL_ORDER.forEach((name, i) => { out[name] = bits[i] || "0"; });
    out.ALUOp = bits.slice(9, 12) || "000";
    return out;
  }

  function decodeFields(hex, format) {
    const value = parseInt(String(hex).replace(/^0x/i, ""), 16);
    const bin = (Number.isFinite(value) ? value : 0).toString(2).padStart(32, "0").slice(-32);
    const fields = [];
    const push = (name, bits, start, length, kind) => {
      const raw = bin.slice(start, start + length);
      const dec = parseInt(raw, 2) || 0;
      let val = "";
      if (kind === "reg") val = dec + " · " + REG_NAMES[dec];
      else if (kind === "imm") {
        const signed = (dec & 0x8000) ? dec - 0x10000 : dec;
        val = "0x" + dec.toString(16).toUpperCase().padStart(4, "0") + " · " + signed;
      } else if (kind === "hex2") val = "0x" + dec.toString(16).toUpperCase().padStart(2, "0");
      else if (kind === "hex7") val = "0x" + dec.toString(16).toUpperCase().padStart(7, "0");
      else val = String(dec);
      fields.push({ name, bits, raw, val });
    };

    if (format === "R") {
      push("opcode", "31:26", 0, 6, "hex2");
      push("rs", "25:21", 6, 5, "reg");
      push("rt", "20:16", 11, 5, "reg");
      push("rd", "15:11", 16, 5, "reg");
      push("shamt", "10:6", 21, 5, "dec");
      push("funct", "5:0", 26, 6, "hex2");
    } else if (format === "I") {
      push("opcode", "31:26", 0, 6, "hex2");
      push("rs", "25:21", 6, 5, "reg");
      push("rt", "20:16", 11, 5, "reg");
      push("inm", "15:0", 16, 16, "imm");
    } else {
      push("opcode", "31:26", 0, 6, "hex2");
      push("indice", "25:0", 6, 26, "hex7");
    }
    return { bin, fields };
  }

  function bitString(bin, format) {
    const sizes = format === "R" ? [6, 5, 5, 5, 5, 6] : format === "I" ? [6, 5, 5, 16] : [6, 26];
    let pos = 0;
    return sizes.map((n) => { const part = bin.slice(pos, pos + n); pos += n; return part; }).join(" ");
  }

  function nextPcFrom(caso) {
    const text = (caso.esperado || []).join(" ");
    const m = text.match(/PC siguiente[^=]*=\s*(0x[0-9A-Fa-f]+)/);
    return m ? m[1] : "PC + 4";
  }

  /* ---------------- Tema ---------------- */
  function initTheme() {
    const btn = $("#themeBtn");
    const label = $("#themeLabel");
    const icon = $("#themeIcon");
    if (!btn) return;

    const icons = {
      auto: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      dark: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>'
    };
    const labels = { auto: "Auto", light: "Claro", dark: "Oscuro" };
    const names = { auto: "automático", light: "claro", dark: "oscuro" };

    let theme = "auto";
    try { theme = localStorage.getItem("mips-theme") || "auto"; } catch (err) { theme = "auto"; }
    if (!labels[theme]) theme = "auto";

    const apply = (next) => {
      theme = next;
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem("mips-theme", theme); } catch (err) { /* sin almacenamiento */ }
      if (label) label.textContent = labels[theme];
      if (icon) icon.innerHTML = icons[theme];
      btn.setAttribute("aria-label", "Tema " + names[theme] + ". Cambiar tema");
      btn.title = "Tema: " + names[theme];
    };

    apply(theme);
    btn.addEventListener("click", () => {
      const order = ["auto", "light", "dark"];
      apply(order[(order.indexOf(theme) + 1) % order.length]);
    });
  }

  /* ---------------- Navegación móvil ---------------- */
  function initNav() {
    const body = document.body;
    const sidebar = $("#sidebar");
    const backdrop = $("#backdrop");
    const menuBtn = $("#menuBtn");
    const main = $("#contenido");
    const footer = $(".site-footer");
    if (!sidebar || !menuBtn || !backdrop) return;

    const mq = window.matchMedia("(max-width: 960px)");
    let open = false;

    const setInert = (on) => {
      [main, footer].forEach((el) => { if (el) el.inert = on; });
    };

    const syncSidebarInert = () => {
      sidebar.inert = mq.matches && !open;
    };

    const openNav = () => {
      open = true;
      body.classList.add("nav-open");
      backdrop.hidden = false;
      menuBtn.setAttribute("aria-expanded", "true");
      sidebar.inert = false;
      setInert(true);
      const first = sidebar.querySelector("#toc a");
      if (first) first.focus();
    };

    const closeNav = (restoreFocus) => {
      if (!open) return;
      open = false;
      body.classList.remove("nav-open");
      backdrop.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
      setInert(false);
      syncSidebarInert();
      if (restoreFocus) menuBtn.focus();
    };

    menuBtn.addEventListener("click", () => { open ? closeNav(true) : openNav(); });
    backdrop.addEventListener("click", () => closeNav(true));
    $$("#toc a").forEach((a) => a.addEventListener("click", () => { if (mq.matches) closeNav(true); }));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && open) {
        e.preventDefault();
        closeNav(true);
      }
    });

    const onChange = () => {
      if (!mq.matches) closeNav(false);
      syncSidebarInert();
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
    syncSidebarInert();
  }

  /* ---------------- Índice, búsqueda y progreso ---------------- */
  function initToc() {
    const toc = $("#toc");
    const search = $("#tocSearch");
    const empty = $("#tocEmpty");
    const progress = $("#scrollProgress");
    if (!toc) return;

    const links = $$("a", toc);
    const groups = $$(".toc-group", toc);
    const sections = $$("main section[id]");

    if (search) {
      search.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        let visible = 0;
        links.forEach((a) => {
          const match = !q || a.textContent.toLowerCase().includes(q);
          a.hidden = !match;
          if (match) visible += 1;
        });
        groups.forEach((group) => {
          let any = false;
          let node = group.nextElementSibling;
          while (node && !node.classList.contains("toc-group")) {
            if (node.matches && node.matches("a") && !node.hidden) any = true;
            node = node.nextElementSibling;
          }
          group.hidden = !any;
        });
        if (empty) empty.hidden = visible !== 0;
      });

      search.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const first = links.find((a) => !a.hidden);
          if (first) {
            e.preventDefault();
            first.click();
          }
        }
      });
    }

    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY + 130;
      let current = sections[0] || null;
      sections.forEach((section) => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        if (top <= y) current = section;
      });
      if (sections.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1];
      }
      links.forEach((a) => {
        const active = current && a.getAttribute("href") === "#" + current.id;
        a.classList.toggle("active", Boolean(active));
        if (active) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = max > 0 ? Math.min(100, (window.scrollY / max) * 100) + "%" : "0%";
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------------- Botones de copiar ---------------- */
  function initCopyButtons() {
    $$(".code").forEach((box) => {
      const pre = $("pre", box);
      if (!pre) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "Copiar";
      btn.setAttribute("aria-label", "Copiar bloque de código");
      btn.addEventListener("click", () => {
        copyText(pre.innerText).then(() => {
          btn.textContent = "Copiado";
          btn.classList.add("copied");
          window.setTimeout(() => { btn.textContent = "Copiar"; btn.classList.remove("copied"); }, 1500);
        }).catch(() => {
          btn.textContent = "Error";
          window.setTimeout(() => { btn.textContent = "Copiar"; }, 1500);
        });
      });
      box.appendChild(btn);
    });
  }

  /* ---------------- Tabla de pruebas ---------------- */
  function renderSummary() {
    const total = state.casos.length;
    const pass = state.casos.filter((c) => String(c.estado).toLowerCase() === "pass").length;
    const fail = state.casos.filter((c) => String(c.estado).toLowerCase() === "fail").length;
    const pend = total - pass - fail;
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = String(value); };
    set("sumTotal", total);
    set("sumPend", pend);
    set("sumPass", pass);
    set("sumFail", fail);
  }

  function renderTable() {
    const tbody = $("#tbodyPruebas");
    if (!tbody) return;
    if (!state.casos.length) {
      tbody.innerHTML = '<tr><td colspan="9">No se pudieron cargar los casos.</td></tr>';
      return;
    }

    tbody.innerHTML = state.casos.map((caso) => {
      const observado = caso.observado
        ? '<span class="small">' + esc(caso.observado) + "</span>"
        : '<span class="pend">pendiente</span>';
      const esperado = (caso.esperado || []).map((v) => "<li>" + esc(v) + "</li>").join("");
      return [
        '<tr data-grupo="' + esc(caso.grupo) + '">',
        '<td><span class="case-id">' + esc(caso.id) + "</span></td>",
        "<td>" + esc(caso.formato) + "</td>",
        "<td><code>" + esc(caso.instruccion) + '</code><span class="cell-sub">' + esc(caso.detalle) + "</span></td>",
        "<td><code>" + esc(caso.maquina) + "</code></td>",
        "<td><code>" + esc(caso.pc) + '</code><span class="cell-sub">' + esc(caso.estadoInicial) + "</span></td>",
        "<td><code>" + esc(caso.controles) + "</code></td>",
        '<td><ul class="mini">' + esperado + "</ul></td>",
        "<td>" + observado + "</td>",
        "<td>" + statusBadge(caso.estado) + "</td>",
        "</tr>"
      ].join("");
    }).join("");

    renderSummary();
    applyFilter();
  }

  function applyFilter() {
    const rows = $$("#tbodyPruebas tr[data-grupo]");
    let shown = 0;
    rows.forEach((row) => {
      const ok = state.filter === "todos" || row.dataset.grupo === state.filter;
      row.hidden = !ok;
      if (ok) shown += 1;
    });
    const count = $("#filterCount");
    if (count) count.textContent = "Mostrando " + shown + " de " + state.casos.length;
  }

  function setFilter(filter) {
    state.filter = filter;
    $$(".filter-bar [data-filter]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.filter === filter ? "true" : "false");
    });
    applyFilter();
  }

  function initFilters() {
    $$(".filter-bar [data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => setFilter(btn.dataset.filter));
    });
  }

  /* ---------------- Recorrido ---------------- */
  function mountDiagram() {
    const source = document.getElementById("dpSvg");
    const host = document.getElementById("walkDiagram");
    if (!source || !host) return;

    const clone = source.cloneNode(true);
    clone.id = "dpWalkSvg";
    clone.querySelectorAll("[id]").forEach((el) => { el.id = "walk-" + el.id; });
    clone.setAttribute("aria-labelledby", "walk-dpTitle walk-dpDesc");
    host.innerHTML = "";
    host.appendChild(clone);
    state.walkSvg = clone;
  }

  function buildSteps(inst, caso, fields, controls) {
    const format = caso.formato;
    const f = fields.fields;
    const byName = {};
    f.forEach((field) => { byName[field.name] = field; });
    const rsDec = byName.rs ? parseInt(byName.rs.raw, 2) : 0;
    const rtDec = byName.rt ? parseInt(byName.rt.raw, 2) : 0;
    const rdDec = byName.rd ? parseInt(byName.rd.raw, 2) : 0;
    const immHex = byName.inm ? "0x" + parseInt(byName.inm.raw, 2).toString(16).toUpperCase().padStart(4, "0") : "";
    const immSigned = byName.inm ? ((parseInt(byName.inm.raw, 2) & 0x8000) ? parseInt(byName.inm.raw, 2) - 0x10000 : parseInt(byName.inm.raw, 2)) : 0;
    const nextPc = nextPcFrom(caso);
    const flow = inst.flujo;
    const zero = inst.zero || "0";
    const extName = controls.ExtOp === "1" ? "con signo" : "con ceros";
    const opName = ALU_CTL_MEANING[inst.aluctl] || "—";
    const steps = [];

    steps.push({
      title: "Búsqueda de la instrucción",
      text: "El PC vale " + caso.pc + " y entrega la dirección a mem_instrucciones. La palabra se busca con el índice PC[7:2] y la memoria devuelve instr = " + caso.maquina + ".",
      ids: ["mod-pc", "bus-pc-imem", "mod-imem"]
    });

    if (format === "R") {
      steps.push({
        title: "Decodificación y lectura del banco",
        text: "El opcode " + byName.opcode.raw + " entra a unidad_control y el funct " + byName.funct.raw + " define la operación en alu_control. El banco lee rs = " + rsDec + " (" + REG_NAMES[rsDec] + ") y rt = " + rtDec + " (" + REG_NAMES[rtDec] + "); RegDst = " + controls.RegDst + " selecciona rd = " + rdDec + " (" + REG_NAMES[rdDec] + ") como destino.",
        ids: ["mod-imem", "bus-instr-rf", "bus-opcode", "mod-control", "mod-rf", "mod-aluctl", "bus-aluop"]
      });
      steps.push({
        title: "Ejecución en la ALU",
        text: "La ALU recibe DR1 y DR2. Con ALUOp = " + controls.ALUOp + " y funct = " + byName.funct.raw + ", alu_control fija ALUCtl = " + inst.aluctl + " (" + opName + ").",
        ids: ["mod-rf", "bus-dr1", "bus-dr2", "mod-alu", "mod-aluctl", "bus-aluctl"]
      });
      steps.push({
        title: "Escritura del resultado",
        text: "MemtoReg = 0 selecciona el resultado de la ALU. RegDst = " + controls.RegDst + " elige " + (inst.destino || "el registro destino") + "; RegWrite = 1 escribe en el banco en el flanco de subida.",
        ids: ["mod-alu", "bus-alu-mux", "mod-mux-memtoreg", "bus-wb", "mod-rf"]
      });
    } else if (format === "I" && flow !== "beq") {
      steps.push({
        title: "Decodificación, banco y extensor",
        text: "El opcode " + byName.opcode.raw + " entra a unidad_control. El banco lee rs = " + rsDec + " (" + REG_NAMES[rsDec] + ") y rt = " + rtDec + " (" + REG_NAMES[rtDec] + "); el inmediato es " + immHex + " (" + immSigned + ") y pasa al extensor.",
        ids: ["mod-imem", "bus-instr-rf", "bus-opcode", "mod-control", "mod-rf", "mod-ext", "bus-inm"]
      });
      steps.push({
        title: flow === "I-lw" || flow === "I-sw" ? "Cálculo de la dirección" : "Ejecución en la ALU",
        text: flow === "I-lw" || flow === "I-sw"
          ? "La ALU suma la base (DR1) y el inmediato extendido con signo (ALUSrc = 1) para calcular la dirección. ALUCtl = " + inst.aluctl + " (suma)."
          : "El inmediato se extiende " + extName + " (ExtOp = " + controls.ExtOp + ") y ALUSrc = " + controls.ALUSrc + " lo selecciona como operando B. La ALU aplica ALUCtl = " + inst.aluctl + " (" + opName + ").",
        ids: ["mod-rf", "bus-dr1", "mod-ext", "bus-inmext", "mod-mux-alusrc", "bus-balu", "mod-alu", "bus-aluctl"]
      });
      if (flow === "I-lw") {
        steps.push({
          title: "Lectura de memoria y escritura",
          text: "MemRead = 1 lee mem_datos en la dirección calculada; MemtoReg = 1 lleva datos_lectura al banco. RegWrite = 1 escribe en " + (inst.destino || "rt") + ".",
          ids: ["mod-alu", "bus-alu-dmem", "mod-dmem", "bus-dmem-mux", "mod-mux-memtoreg", "bus-wb", "mod-rf"]
        });
      } else if (flow === "I-sw") {
        steps.push({
          title: "Escritura en memoria",
          text: "MemWrite = 1 escribe DR2 en mem_datos. RegWrite = 0: el banco de registros no cambia.",
          ids: ["mod-rf", "bus-dr2", "bus-alu-dmem", "mod-dmem"]
        });
      } else {
        steps.push({
          title: "Escritura del resultado",
          text: "MemtoReg = 0 selecciona el resultado de la ALU. RegDst = " + controls.RegDst + " elige " + (inst.destino || "rt") + "; RegWrite = 1 escribe en el banco en el flanco de subida.",
          ids: ["mod-alu", "bus-alu-mux", "mod-mux-memtoreg", "bus-wb", "mod-rf"]
        });
      }
    } else if (flow === "beq") {
      steps.push({
        title: "Decodificación y lectura del banco",
        text: "El opcode " + byName.opcode.raw + " entra a unidad_control. El banco lee rs = " + rsDec + " (" + REG_NAMES[rsDec] + ") y rt = " + rtDec + " (" + REG_NAMES[rtDec] + "); el inmediato es " + immHex + " (" + immSigned + ").",
        ids: ["mod-imem", "bus-instr-rf", "bus-opcode", "mod-control", "mod-rf", "mod-ext", "bus-inm"]
      });
      steps.push({
        title: "Comparación en la ALU",
        text: "La ALU resta DR1 − DR2 (ALUCtl = " + inst.aluctl + "); Zero = " + zero + " indica si los registros son iguales.",
        ids: ["mod-rf", "bus-dr1", "bus-dr2", "mod-alu", "bus-aluctl", "bus-zero", "mod-logica"]
      });
      steps.push({
        title: "Decisión de salto",
        text: "Branch = 1 y Zero = " + zero + ": " + (zero === "1" ? "se toma el salto" : "no se toma") + ". logica_sig_pc elige el destino de beq o PC + 4.",
        ids: ["mod-alu", "bus-zero", "mod-logica", "bus-pcsig-pc", "mod-pc"]
      });
    } else if (flow === "j") {
      steps.push({
        title: "Decodificación del salto",
        text: "El opcode " + byName.opcode.raw + " entra a unidad_control y activa Jump = " + controls.Jump + ". No se leen registros ni se usa la ALU.",
        ids: ["mod-imem", "bus-instr-rf", "bus-opcode", "mod-control", "bus-index"]
      });
      steps.push({
        title: "Cálculo del destino",
        text: "Jump = 1. logica_sig_pc arma el destino con PC+4[31:28] y el índice de 26 bits de la instrucción.",
        ids: ["mod-imem", "bus-index", "mod-logica"]
      });
      steps.push({
        title: "Actualización del PC",
        text: "Jump = 1: pc_sig toma el destino de j y el PC se actualiza en el flanco de subida.",
        ids: ["mod-logica", "bus-pcsig-pc", "mod-pc"]
      });
    }

    if (flow !== "j") {
      steps.push({
        title: "Siguiente PC",
        text: "logica_sig_pc selecciona el siguiente PC: " + nextPc + "." + (flow === "beq" ? " El destino de beq se calcula con sumador32: PC + 4 + 4 × inmediato." : " Para esta instrucción, PC + 4."),
        ids: flow === "beq"
          ? ["mod-pc4", "mod-beq", "bus-pc4-logica", "bus-beq-logica", "bus-inm-beq", "mod-logica", "bus-pcsig-pc", "mod-pc"]
          : ["mod-pc4", "bus-pc4-logica", "mod-logica", "bus-pcsig-pc", "mod-pc"]
      });
    }

    return steps;
  }

  function renderWalkCase(inst, caso) {
    const box = $("#walkCase");
    if (!box) return;
    box.innerHTML = [
      '<div class="case-line">',
      statusBadge(caso.estado),
      "<b>" + esc(caso.id) + "</b>",
      "<code>" + esc(caso.instruccion) + "</code>",
      "<code>" + esc(caso.maquina) + "</code>",
      "</div>",
      '<div class="small" style="margin-top:5px">' + esc(inst.descripcion) + "</div>",
      inst.nota ? '<div class="small muted" style="margin-top:3px">' + esc(inst.nota) + "</div>" : ""
    ].join("");
  }

  function renderFields(inst, caso, fields) {
    const host = $("#walkFields");
    if (!host) return;
    const fmt = $("#walkFormat");
    if (fmt) fmt.textContent = "Formato " + caso.formato + " · caso " + caso.id;
    host.innerHTML = [
      '<code class="bitstring" aria-label="Código máquina en binario">' + bitString(fields.bin, caso.formato) + "</code>",
      '<div class="fields">',
      fields.fields.map((f) => [
        '<div class="field">',
        '<span class="f-name">' + esc(f.name) + "</span>",
        '<span class="f-bits">' + esc(f.bits) + "</span>",
        '<code class="f-bin">' + esc(f.raw) + "</code>",
        '<span class="f-val">' + esc(f.val) + "</span>",
        "</div>"
      ].join("")).join(""),
      "</div>",
      '<div style="margin-top:10px"><button class="btn ghost" type="button" data-copy="' + esc(caso.maquina) + '" style="padding:5px 10px;font-size:12px">Copiar código máquina</button></div>'
    ].join("");
  }

  function ctrlItem(name, bit, meaning, wide) {
    return [
      '<div class="ctrl-item ' + (bit === "1" ? "on " : "") + (wide ? "ctrl-wide" : "") + '">',
      '<span class="c-name">' + esc(name) + "</span>",
      '<span class="c-val' + (wide ? " wide" : "") + '">' + esc(bit) + "</span>",
      '<span class="c-mean">' + esc(meaning) + "</span>",
      "</div>"
    ].join("");
  }

  function renderControls(inst, caso, controls) {
    const host = $("#walkControls");
    if (!host) return;
    const groups = [
      { title: "Selección y escritura", keys: ["RegDst", "ALUSrc", "MemtoReg", "RegWrite"] },
      { title: "Memoria y siguiente PC", keys: ["MemRead", "MemWrite", "Branch", "Jump"] },
      { title: "Extensión", keys: ["ExtOp"] }
    ];
    const html = ['<div class="ctrl-groups">'];
    groups.forEach((group) => {
      html.push('<div class="ctrl-group"><div class="ctrl-group-title">' + esc(group.title) + '</div><div class="ctrl-grid">');
      group.keys.forEach((key) => {
        const bit = controls[key] || "0";
        html.push(ctrlItem(key, bit, CTRL_MEANING[key][bit] || "", false));
      });
      html.push("</div></div>");
    });
    const aluOp = controls.ALUOp || "000";
    const aluOpText = inst.flujo === "j" ? "000 (no se usa)" : (ALU_OP_MEANING[aluOp] || aluOp);
    html.push('<div class="ctrl-group"><div class="ctrl-group-title">Operación de la ALU</div><div class="ctrl-grid">');
    html.push(ctrlItem("ALUOp", aluOp, aluOpText, true));
    if (inst.aluctl) html.push(ctrlItem("ALUCtl", inst.aluctl, ALU_CTL_MEANING[inst.aluctl] || "", true));
    else html.push(ctrlItem("ALUCtl", "—", "no se usa en j", true));
    html.push("</div></div></div>");
    host.innerHTML = html.join("");
  }

  function renderWalkResult(inst, caso) {
    const initial = $("#walkInitial");
    if (initial) initial.textContent = "PC = " + caso.pc + " · " + caso.estadoInicial;
    const expected = $("#walkExpected");
    if (expected) expected.innerHTML = (caso.esperado || []).map((v) => "<li>" + esc(v) + "</li>").join("");
    const status = $("#walkStatus");
    if (status) {
      status.innerHTML = statusBadge(caso.estado) +
        '<p class="small" style="margin:7px 0 0">Observado: ' +
        (caso.observado ? esc(caso.observado) : '<span class="pend">pendiente</span>') + "</p>";
    }
    const note = $("#walkNote");
    if (note) note.textContent = "Caso base: " + caso.id + ". " + (inst.nota || "");
  }

  function renderDots(steps) {
    const host = $("#stepDots");
    if (!host) return;
    host.innerHTML = steps.map((step, i) => (
      '<button class="dot-btn" type="button" data-step="' + i + '" aria-label="Paso ' + (i + 1) + ': ' + esc(step.title) + '" aria-current="' + (i === state.stepIndex ? "true" : "false") + '"></button>'
    )).join("");
    $$(".dot-btn", host).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stepIndex = Number(btn.dataset.step);
        renderStep();
      });
    });
  }

  function highlight(ids) {
    const svg = state.walkSvg;
    if (!svg) return;
    $$(".hl", svg).forEach((el) => el.classList.remove("hl"));
    svg.classList.add("focusing");
    ids.forEach((id) => {
      const el = document.getElementById("walk-" + id);
      if (el) el.classList.add("hl");
    });
  }

  function renderStep() {
    if (!state.current) return;
    const { steps } = state.current;
    const i = state.stepIndex;
    const step = steps[i];
    const count = $("#stepCount");
    if (count) count.textContent = "Paso " + (i + 1) + " de " + steps.length;
    const title = $("#stepTitle");
    if (title) title.textContent = step.title;
    const text = $("#stepText");
    if (text) text.textContent = step.text;
    const prev = $("#prevStep");
    const next = $("#nextStep");
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === steps.length - 1;
    renderDots(steps);
    highlight(step.ids);
  }

  function selectInstruction(id) {
    const inst = state.recorrido.find((item) => item.id === id) || state.recorrido[0];
    const caso = state.casos.find((item) => item.id === inst.caso);
    if (!inst || !caso) return;
    const fields = decodeFields(caso.maquina, caso.formato);
    const controls = parseControls(caso.controles);
    state.current = { inst, caso, fields, controls, steps: buildSteps(inst, caso, fields, controls) };
    state.stepIndex = 0;
    renderWalkCase(inst, caso);
    renderFields(inst, caso, fields);
    renderControls(inst, caso, controls);
    renderWalkResult(inst, caso);
    renderStep();
  }

  function initWalkthrough() {
    const select = $("#instrSelect");
    if (!select) return;
    const groups = { R: [], I: [], J: [] };
    state.recorrido.forEach((inst) => {
      if (groups[inst.grupo]) groups[inst.grupo].push(inst);
    });
    const groupLabels = { R: "Formato R", I: "Formato I", J: "Formato J" };
    select.innerHTML = ["R", "I", "J"].filter((g) => groups[g].length).map((g) => (
      '<optgroup label="' + groupLabels[g] + " (" + groups[g].length + ')">' +
      groups[g].map((inst) => '<option value="' + esc(inst.id) + '">' + esc(inst.nombre) + " · caso " + esc(inst.caso) + "</option>").join("") +
      "</optgroup>"
    )).join("");

    select.addEventListener("change", () => selectInstruction(select.value));

    const prev = $("#prevStep");
    const next = $("#nextStep");
    if (prev) prev.addEventListener("click", () => {
      if (!state.current) return;
      state.stepIndex = Math.max(0, state.stepIndex - 1);
      renderStep();
    });
    if (next) next.addEventListener("click", () => {
      if (!state.current) return;
      state.stepIndex = Math.min(state.current.steps.length - 1, state.stepIndex + 1);
      renderStep();
    });
    const restart = $("#restartStep");
    if (restart) restart.addEventListener("click", () => {
      state.stepIndex = 0;
      renderStep();
    });

    const link = $("#walkTableLink");
    if (link) link.addEventListener("click", () => {
      if (state.current) setFilter(state.current.caso.grupo);
    });

    const walk = $("#walkthrough");
    if (walk) walk.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      copyText(btn.dataset.copy).then(() => {
        const old = btn.textContent;
        btn.textContent = "Copiado";
        window.setTimeout(() => { btn.textContent = old; }, 1400);
      }).catch(() => {
        const old = btn.textContent;
        btn.textContent = "Error";
        window.setTimeout(() => { btn.textContent = old; }, 1400);
      });
    });

    if (state.recorrido.length) {
      select.value = state.recorrido[0].id;
      selectInstruction(select.value);
    }
  }

  /* ---------------- Figuras de evidencia ---------------- */
  function openLightbox(src, alt, caption) {
    const dialog = $("#lightbox");
    const img = $("#lightboxImg");
    const cap = $("#lightboxCap");
    if (!dialog || !img) {
      window.open(src, "_blank", "noopener");
      return;
    }
    img.src = src;
    img.alt = alt || "";
    if (cap) cap.textContent = caption || "";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else window.open(src, "_blank", "noopener");
  }

  function initEvidence() {
    $$(".evidence").forEach((fig) => {
      const media = $('[data-role="media"]', fig);
      const src = fig.dataset.src;
      if (!media || !src) return;
      const title = fig.dataset.title || "Captura de evidencia";
      const alt = fig.dataset.alt || title;
      const desc = fig.dataset.desc || "Descripción pendiente.";
      const file = src.split("/").pop();

      media.innerHTML = [
        '<div class="ev-pending">',
        '<span class="ev-icon" aria-hidden="true">▢</span>',
        '<p><strong>Captura pendiente:</strong> <span class="ev-file">' + esc(file) + "</span></p>",
        '<p class="ev-what">Qué debe verse: ' + esc(desc) + "</p>",
        "</div>"
      ].join("");

      const img = new Image();
      img.alt = alt;
      img.decoding = "async";
      img.onload = () => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "zoom";
        btn.setAttribute("aria-label", "Ampliar: " + title);
        btn.appendChild(img);
        const hint = document.createElement("span");
        hint.className = "zoom-hint";
        hint.textContent = "Ampliar";
        btn.appendChild(hint);
        btn.addEventListener("click", () => openLightbox(src, alt, title));
        media.innerHTML = "";
        media.appendChild(btn);
        fig.classList.add("has-image");
      };
      img.src = src;
    });

    const dialog = $("#lightbox");
    if (dialog) {
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
    }
  }

  /* ---------------- Carga de datos ---------------- */
  async function loadJson(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) throw new Error("No se pudo cargar " + path);
    return res.json();
  }

  async function initData() {
    const tbody = $("#tbodyPruebas");
    try {
      const [resultados, recorrido] = await Promise.all([
        loadJson("data/resultados.json"),
        loadJson("data/recorrido.json")
      ]);
      state.casos = Array.isArray(resultados.casos) ? resultados.casos : [];
      state.recorrido = Array.isArray(recorrido.instrucciones) ? recorrido.instrucciones : [];
      renderTable();
      initWalkthrough();
    } catch (err) {
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="9"><b>No se pudieron cargar los datos.</b> Abre el sitio con un servidor estático (por ejemplo <code>python3 -m http.server</code>) para que el navegador pueda leer <code>data/resultados.json</code>.</td></tr>';
      }
      const walkCase = $("#walkCase");
      if (walkCase) walkCase.textContent = "No se pudieron cargar los datos del recorrido. Usa un servidor estático.";
      const title = $("#stepTitle");
      if (title) title.textContent = "Datos no disponibles";
      const text = $("#stepText");
      if (text) text.textContent = "El navegador bloqueó la lectura de los archivos JSON. Sirve la carpeta web/ con un servidor local.";
    }
  }

  /* ---------------- Aparición al desplazar ---------------- */
  function initReveal() {
    const items = $$(".section-head, .hero-grid, .stats");
    if (!items.length) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return;
    document.body.classList.add("reveal-ready");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------------- Arranque ---------------- */
  function init() {
    initTheme();
    initNav();
    initToc();
    initCopyButtons();
    initFilters();
    mountDiagram();
    initEvidence();
    initReveal();
    initData();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
