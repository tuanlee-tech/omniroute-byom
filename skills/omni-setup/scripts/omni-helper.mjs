#!/usr/bin/env node
/**
 * Cross-platform helper for omniroute-byom plugin (Linux / macOS / Windows).
 * Uses Node.js built-ins only — zero external dependencies.
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import net from "node:net";
import http from "node:http";
import { spawnSync } from "node:child_process";

const DEFAULT_NOAUTH = [
  "uncloseai",
  "duckduckgo-web",
  "cloudflare-playground",
  "aihorde",
];

const DEFAULT_COMBOS = [
  "auto/best-free",
  "auto/coding:free",
  "auto/best-coding",
  "auto/best-reasoning",
  "auto/best-fast",
];

const COMBO_PRESETS = {
  "auto/best-free": {
    alias: "omni-best-free",
    name: "[OmniRoute] Best Free",
    contextWindow: 400000,
    maxTokens: 64000,
    defaultMaxOut: 16384,
    reasoning: true,
    thinking: { mode: "enabled", efforts: ["low", "medium", "high"], defaultLevel: "medium" },
    tags: ["combo", "free"],
  },
  "auto/coding:free": {
    alias: "omni-coding-free",
    name: "[OmniRoute] Coding Free",
    contextWindow: 400000,
    maxTokens: 64000,
    defaultMaxOut: 16384,
    reasoning: true,
    thinking: { mode: "enabled", efforts: ["low", "medium", "high"], defaultLevel: "high" },
    tags: ["combo", "coding", "free"],
  },
  "auto/best-coding": {
    alias: "omni-best-coding",
    name: "[OmniRoute] Best Coding",
    contextWindow: 400000,
    maxTokens: 64000,
    defaultMaxOut: 16384,
    reasoning: true,
    thinking: { mode: "enabled", efforts: ["low", "medium", "high"], defaultLevel: "high" },
    tags: ["combo", "coding"],
  },
  "auto/best-reasoning": {
    alias: "omni-best-reasoning",
    name: "[OmniRoute] Best Reasoning",
    contextWindow: 400000,
    maxTokens: 64000,
    defaultMaxOut: 16384,
    reasoning: true,
    thinking: { mode: "enabled", efforts: ["low", "medium", "high"], defaultLevel: "high" },
    tags: ["combo", "reasoning"],
  },
  "auto/best-fast": {
    alias: "omni-best-fast",
    name: "[OmniRoute] Best Fast",
    contextWindow: 400000,
    maxTokens: 64000,
    defaultMaxOut: 8192,
    reasoning: true,
    thinking: { mode: "off", efforts: ["low", "medium", "high"], defaultLevel: "low" },
    tags: ["combo", "fast"],
  },
  "auto/offline": {
    alias: "omni-offline",
    name: "[OmniRoute] Local Offline",
    contextWindow: 128000,
    maxTokens: 32768,
    defaultMaxOut: 8192,
    reasoning: true,
    thinking: { mode: "enabled", efforts: ["low", "medium", "high"], defaultLevel: "medium" },
    tags: ["combo", "offline"],
  },
};

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        args[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          args[key] = next;
          i++;
        } else {
          args[key] = true;
        }
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function getAgyByomConfigDir() {
  if (process.env.AGY_BYOM_CONFIG_DIR) {
    return process.env.AGY_BYOM_CONFIG_DIR;
  }
  const home = os.homedir();
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "agy-byom");
  }
  if (process.platform === "darwin") {
    return path.join(home, "Library", "Application Support", "agy-byom");
  }
  return path.join(home, ".config", "agy-byom");
}

function getAgyByomConfigPath() {
  return path.join(getAgyByomConfigDir(), "config.json");
}

function findExecutable(names, extraDirs = []) {
  const pathDirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  const searchDirs = [...pathDirs, ...extraDirs];
  for (const dir of searchDirs) {
    for (const name of names) {
      const candidate = path.join(dir, name);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return candidate;
        }
      } catch {
        // ignore stat errors
      }
    }
  }
  return null;
}

function resolveBinaries() {
  const home = os.homedir();
  const isWin = process.platform === "win32";

  const extraNodeBins = [];
  if (isWin) {
    if (process.env.APPDATA) extraNodeBins.push(path.join(process.env.APPDATA, "npm"));
    if (process.env.LOCALAPPDATA) extraNodeBins.push(path.join(process.env.LOCALAPPDATA, "Programs", "nodejs"));
  } else {
    extraNodeBins.push(path.join(home, ".local", "bin"), "/usr/local/bin", "/opt/homebrew/bin");
    const nvmVersions = path.join(home, ".nvm", "versions", "node");
    try {
      if (fs.existsSync(nvmVersions)) {
        for (const v of fs.readdirSync(nvmVersions)) {
          extraNodeBins.push(path.join(nvmVersions, v, "bin"));
        }
      }
    } catch {
      // ignore
    }
  }

  const omniroute = findExecutable(
    isWin ? ["omniroute.cmd", "omniroute.exe", "omniroute"] : ["omniroute"],
    extraNodeBins
  );
  const npx = findExecutable(isWin ? ["npx.cmd", "npx.exe", "npx"] : ["npx"], extraNodeBins);

  const byomDirs = isWin
    ? [
        path.join(home, ".local", "bin"),
        path.join(process.env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "agy-byom"),
        path.join(process.env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "Programs", "agy-byom"),
      ]
    : [path.join(home, ".local", "bin"), "/usr/local/bin", "/opt/homebrew/bin"];

  const agyByom = findExecutable(isWin ? ["agy-byom.exe", "agy-byom.cmd"] : ["agy-byom"], byomDirs);

  return {
    omniroute,
    npx,
    agyByom,
  };
}

function runCommand(cmd, args, opts = {}) {
  const needsShell = process.platform === "win32" && /\.(cmd|bat)$/i.test(cmd);
  const res = spawnSync(cmd, args, {
    encoding: "utf8",
    timeout: opts.timeout || 25000,
    shell: needsShell,
    windowsHide: true,
    ...opts,
  });
  return {
    status: res.status ?? (res.error ? 1 : 0),
    stdout: res.stdout || "",
    stderr: res.stderr || "",
    error: res.error ? res.error.message : null,
  };
}

function runOmniroute(omniArgs, opts = {}) {
  const bins = resolveBinaries();
  if (bins.omniroute) {
    return runCommand(bins.omniroute, omniArgs, opts);
  }
  if (bins.npx) {
    return runCommand(bins.npx, ["-y", "omniroute", ...omniArgs], {
      timeout: opts.timeout || 60000,
      ...opts,
    });
  }
  return {
    status: 127,
    stdout: "",
    stderr: "Neither omniroute nor npx was found in PATH.",
    error: "omniroute not found",
  };
}

function extractJson(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip leading non-JSON banner lines (e.g. "Loaded env from ...")
  }
  const lines = trimmed.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("{") || line.startsWith("[")) {
      const candidate = lines.slice(i).join("\n");
      try {
        return JSON.parse(candidate);
      } catch {
        // continue searching
      }
    }
  }
  const firstObj = trimmed.indexOf("{");
  const firstArr = trimmed.indexOf("[");
  const starts = [firstObj, firstArr].filter((n) => n >= 0).sort((a, b) => a - b);
  for (const idx of starts) {
    try {
      return JSON.parse(trimmed.slice(idx));
    } catch {
      // ignore
    }
  }
  return null;
}

function checkTcpPort(port, host = "127.0.0.1", timeoutMs = 800) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (listening) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(listening);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, host);
  });
}

function httpGetJson(urlStr, headers = {}, timeoutMs = 8000) {
  return new Promise((resolve) => {
    try {
      const u = new URL(urlStr);
      const req = http.request(
        {
          hostname: u.hostname,
          port: u.port,
          path: u.pathname + u.search,
          method: "GET",
          headers,
          timeout: timeoutMs,
        },
        (res) => {
          let body = "";
          res.on("data", (chunk) => {
            if (body.length < 2 * 1024 * 1024) body += chunk;
          });
          res.on("end", () => {
            resolve({
              ok: true,
              status: res.statusCode,
              json: extractJson(body),
              raw: body.slice(0, 500),
            });
          });
        }
      );
      req.on("timeout", () => {
        req.destroy();
        resolve({ ok: false, status: 0, error: "timeout" });
      });
      req.on("error", (err) => {
        resolve({ ok: false, status: 0, error: err.message });
      });
      req.end();
    } catch (err) {
      resolve({ ok: false, status: 0, error: err.message });
    }
  });
}

function getPortOwner(port) {
  if (process.platform === "linux") {
    const res = runCommand("ss", ["-tlnp"]);
    if (res.status === 0) {
      const line = res.stdout.split(/\r?\n/).find((l) => l.includes(`:${port} `) || l.includes(`:${port}\t`));
      if (line) return line.trim();
    }
  } else if (process.platform === "darwin") {
    const res = runCommand("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN"]);
    if (res.status === 0 && res.stdout.trim()) {
      const lines = res.stdout.trim().split(/\r?\n/);
      return lines[lines.length - 1].trim();
    }
  } else if (process.platform === "win32") {
    const ps = `$c = Get-NetTCPConnection -LocalPort ${Number(port)} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; "$($p.ProcessName) (PID $($c.OwningProcess))" }`;
    const res = runCommand("powershell", ["-NoProfile", "-Command", ps]);
    if (res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim();
    }
  }
  return null;
}

function readWindowsEnvStatus() {
  if (process.platform !== "win32") {
    return { supported: false };
  }
  const vars = ["CLOUD_CODE_URL", "GOOGLE_GEMINI_BASE_URL", "AICODE_ENDPOINT_URL", "GEMINI_API_KEY"];
  const ps = `$out = @{}; foreach ($k in @(${vars.map((v) => `'${v}'`).join(",")})) { $out[$k] = [Environment]::GetEnvironmentVariable($k, 'User') }; $out | ConvertTo-Json -Compress`;
  const res = runCommand("powershell", ["-NoProfile", "-Command", ps]);
  const userVars = extractJson(res.stdout) || {};
  const launchCmd = path.join(getAgyByomConfigDir(), "launch-antigravity.cmd");
  const desktopShortcut = path.join(os.homedir(), "Desktop", "Antigravity (BYOM).lnk");
  return {
    supported: true,
    userVars,
    hasCloudCodeUrl: Boolean(userVars.CLOUD_CODE_URL),
    launchCmdPath: launchCmd,
    launchCmdExists: fs.existsSync(launchCmd),
    desktopShortcutPath: desktopShortcut,
    desktopShortcutExists: fs.existsSync(desktopShortcut),
  };
}

function maskKey(key) {
  if (!key || typeof key !== "string") return "";
  if (key.length <= 10) return "***";
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

async function isOmniRoutePort(port) {
  const probe = await httpGetJson(`http://127.0.0.1:${port}/v1/models`);
  if (!probe.ok) return { isOmniRoute: false, probe };
  const j = probe.json;
  const looksLikeOmni =
    (j && j.object === "list" && Array.isArray(j.data)) ||
    (j && j.error && (j.error.code === "invalid_api_key" || /authentication required|invalid api key/i.test(j.error.message || "")));
  return { isOmniRoute: Boolean(looksLikeOmni), probe };
}

async function cmdDetect() {
  const bins = resolveBinaries();
  const configPath = getAgyByomConfigPath();
  const ports = {};

  for (const p of [20128, 20129, 24180]) {
    const listening = await checkTcpPort(p);
    const entry = { listening, owner: listening ? getPortOwner(p) : null };
    if (listening && (p === 20128 || p === 20129)) {
      const check = await isOmniRoutePort(p);
      entry.isOmniRoute = check.isOmniRoute;
      entry.httpStatus = check.probe.status;
    }
    if (listening && p === 24180) {
      const health = await httpGetJson("http://127.0.0.1:24180/api/v1/overview");
      entry.isAgyByom = health.ok && health.status === 200;
    }
    ports[p] = entry;
  }

  let configSummary = { exists: fs.existsSync(configPath) };
  if (configSummary.exists) {
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const providers = Array.isArray(cfg.providers) ? cfg.providers : [];
      const omni = providers.find((p) => p.id === "omniroute");
      configSummary = {
        exists: true,
        providerIds: providers.map((p) => p.id),
        hasOmniRoute: Boolean(omni),
        omniBaseUrl: omni?.baseUrl || null,
        omniKeyMasked: omni?.apiKey ? maskKey(omni.apiKey) : null,
        omniModels: Array.isArray(omni?.models) ? omni.models.map((m) => m.id) : [],
      };
    } catch (err) {
      configSummary.parseError = err.message;
    }
  }

  const out = {
    os: process.platform,
    arch: process.arch,
    nodeVersion: process.version,
    binaries: {
      omniroute: bins.omniroute,
      npx: bins.npx,
      agyByom: bins.agyByom,
    },
    paths: {
      agyByomConfigDir: getAgyByomConfigDir(),
      agyByomConfigPath: configPath,
      omnirouteDataDir: path.join(os.homedir(), ".omniroute"),
    },
    ports,
    agyByomConfig: configSummary,
    windowsEnv: readWindowsEnvStatus(),
  };

  console.log(JSON.stringify(out, null, 2));
}

function cmdEnableNoAuth(args) {
  const port = Number(args.port || 20128);
  const providers = typeof args.providers === "string"
    ? args.providers.split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_NOAUTH;

  const listRes = runOmniroute(["-q", "providers", "list", "--json", "--base-url", `http://127.0.0.1:${port}`]);
  const existingData = extractJson(listRes.stdout);
  const existingRows = Array.isArray(existingData)
    ? existingData
    : existingData?.connections || existingData?.providers || existingData?.data || [];
  const existingProviders = new Set(
    existingRows.map((r) => String(r.provider || r.providerId || "").toLowerCase()).filter(Boolean)
  );

  const added = [];
  const existing = [];
  const errors = [];

  for (const provider of providers) {
    if (existingProviders.has(provider.toLowerCase())) {
      existing.push(provider);
      continue;
    }
    const addRes = runOmniroute([
      "-q",
      "providers",
      "add",
      provider,
      "--base-url",
      `http://127.0.0.1:${port}`,
      "--no-credential",
      "--yes",
      "--json",
    ]);
    if (addRes.status === 0) {
      added.push(provider);
    } else {
      errors.push({
        provider,
        status: addRes.status,
        message: (addRes.stderr || addRes.stdout || "Unknown error").trim(),
      });
    }
  }

  const ok = errors.length === 0;
  console.log(JSON.stringify({ ok, port, added, existing, errors }, null, 2));
  if (!ok) process.exitCode = 1;
}

async function ensureKeyInternal(port) {
  const configPath = getAgyByomConfigPath();
  if (fs.existsSync(configPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const omni = (cfg.providers || []).find((p) => p.id === "omniroute");
      if (omni?.apiKey && omni.apiKey !== "omniroute-local") {
        const test = await httpGetJson(`http://127.0.0.1:${port}/v1/models`, {
          Authorization: `Bearer ${omni.apiKey}`,
        });
        if (test.ok && test.status === 200) {
          return { ok: true, reused: true, key: omni.apiKey };
        }
      }
    } catch {
      // continue to create a fresh key
    }
  }

  const createRes = runOmniroute([
    "-q",
    "--output",
    "json",
    "--base-url",
    `http://127.0.0.1:${port}`,
    "api",
    "api-keys",
    "post-api-keys",
    "--body",
    JSON.stringify({ name: "agy-byom" }),
  ]);

  const parsed = extractJson(createRes.stdout);
  const createdKey = parsed?.key || parsed?.apiKey?.key || parsed?.secret || parsed?.data?.key;

  if (createRes.status !== 0 || !createdKey) {
    return {
      ok: false,
      reused: false,
      error: (createRes.stderr || createRes.stdout || "Failed to create OmniRoute API key").trim(),
      raw: parsed,
    };
  }

  return { ok: true, reused: false, key: createdKey };
}

async function cmdEnsureKey(args) {
  const port = Number(args.port || 20128);
  const res = await ensureKeyInternal(port);
  if (!res.ok) {
    console.log(JSON.stringify({ ok: false, port, error: res.error }, null, 2));
    process.exitCode = 1;
    return;
  }
  console.log(
    JSON.stringify(
      {
        ok: true,
        port,
        reused: res.reused,
        keyMasked: maskKey(res.key),
      },
      null,
      2
    )
  );
}

function buildModelEntry(comboId, priority) {
  const preset = COMBO_PRESETS[comboId];
  if (preset) {
    return {
      id: comboId,
      alias: preset.alias,
      name: preset.name,
      enabled: true,
      inputs: ["text", "image"],
      reasoning: preset.reasoning,
      thinking: preset.thinking,
      contextWindow: preset.contextWindow,
      maxTokens: preset.maxTokens,
      defaultMaxOut: preset.defaultMaxOut,
      supportsTools: true,
      priority,
      tags: preset.tags,
    };
  }
  const safeAlias = `omni-${comboId.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase()}`;
  return {
    id: comboId,
    alias: safeAlias,
    name: `[OmniRoute] ${comboId}`,
    enabled: true,
    inputs: ["text", "image"],
    reasoning: true,
    thinking: { mode: "enabled", efforts: ["low", "medium", "high"], defaultLevel: "medium" },
    contextWindow: 200000,
    maxTokens: 64000,
    defaultMaxOut: 16384,
    supportsTools: true,
    priority,
    tags: ["combo"],
  };
}

function pickPreferredModel(combos, candidates) {
  for (const c of candidates) {
    if (combos.includes(c)) return `omniroute/${c}`;
  }
  return `omniroute/${combos[0]}`;
}

async function cmdConfigureByom(args) {
  const port = Number(args.port || 20128);
  const keepOther = Boolean(args["keep-other-providers"]);
  const combos = typeof args.combos === "string"
    ? args.combos.split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_COMBOS;

  if (combos.length === 0) {
    console.log(JSON.stringify({ ok: false, error: "No combos provided." }, null, 2));
    process.exitCode = 1;
    return;
  }

  const keyRes = await ensureKeyInternal(port);
  if (!keyRes.ok) {
    console.log(JSON.stringify({ ok: false, error: keyRes.error }, null, 2));
    process.exitCode = 1;
    return;
  }

  const configDir = getAgyByomConfigDir();
  const configPath = getAgyByomConfigPath();
  fs.mkdirSync(configDir, { recursive: true });

  let existingCfg = {};
  if (fs.existsSync(configPath)) {
    const backupPath = `${configPath}.omni-bak`;
    fs.copyFileSync(configPath, backupPath);
    try {
      existingCfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
    } catch {
      existingCfg = {};
    }
  }

  const omniProvider = {
    id: "omniroute",
    name: "OmniRoute",
    enabled: true,
    api: "openai-compatible",
    baseUrl: `http://127.0.0.1:${port}/v1`,
    auth: "bearer",
    apiKey: keyRes.key,
    source: "manual",
    models: combos.map((comboId, idx) => buildModelEntry(comboId, idx + 1)),
  };

  const otherProviders = keepOther && Array.isArray(existingCfg.providers)
    ? existingCfg.providers.filter((p) => p.id !== "omniroute")
    : [];

  const defaultCoding = pickPreferredModel(combos, ["auto/best-coding", "auto/coding:free", "auto/best-free"]);
  const defaultPro = pickPreferredModel(combos, ["auto/best-reasoning", "auto/best-free", "auto/best-coding"]);
  const defaultFast = pickPreferredModel(combos, ["auto/best-fast", "auto/best-free", "auto/coding:free"]);

  const nextCfg = {
    schemaVersion: existingCfg.schemaVersion || 1,
    server: existingCfg.server || {
      host: "127.0.0.1",
      port: 24180,
      readTimeoutSec: 60,
      writeTimeoutSec: 600,
      upstreamTimeoutSec: 300,
      logPrompts: false,
    },
    providers: [omniProvider, ...otherProviders],
    routing: {
      defaultModel: defaultCoding,
      tierMap: {
        flash: defaultCoding,
        flash_lite: defaultFast,
        pro: defaultPro,
      },
      backgroundGuard: true,
      backgroundModel: defaultFast,
      backgroundEffort: "minimal",
      multimodalAutoRoute: true,
      multimodalModel: defaultCoding,
      fallbackEnabled: true,
      fallbackOrder: combos.map((c) => `omniroute/${c}`),
      promptCacheControl: true,
    },
    guardrails: existingCfg.guardrails || {
      maxRequestsPerMinute: 120,
      maxConcurrent: 12,
      breakerFailureLimit: 5,
      breakerCooldownSec: 30,
      maxRetries: 1,
    },
    antigravity: existingCfg.antigravity || {
      settingsPath: "",
      exposeTierAliases: false,
      modelPrefix: "",
    },
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(configPath, JSON.stringify(nextCfg, null, 2) + "\n", {
    encoding: "utf8",
    mode: 0o600,
  });
  if (process.platform !== "win32") {
    fs.chmodSync(configPath, 0o600);
  }

  const verify = await httpGetJson(`http://127.0.0.1:${port}/v1/models`, {
    Authorization: `Bearer ${keyRes.key}`,
  });

  const ok = verify.ok && verify.status === 200;
  console.log(
    JSON.stringify(
      {
        ok,
        configPath,
        port,
        keyReused: keyRes.reused,
        keyMasked: maskKey(keyRes.key),
        combos,
        verifyHttpStatus: verify.status,
        verifyModelCount: Array.isArray(verify.json?.data) ? verify.json.data.length : 0,
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

function cmdWindowsEnv(args) {
  if (process.platform !== "win32") {
    console.log(JSON.stringify({ supported: false, os: process.platform }, null, 2));
    return;
  }
  const mode = String(args.mode || "status");
  if (mode === "status") {
    console.log(JSON.stringify(readWindowsEnvStatus(), null, 2));
    return;
  }
  if (mode === "user-env") {
    const pairs = {
      CLOUD_CODE_URL: "http://127.0.0.1:24180",
      GOOGLE_GEMINI_BASE_URL: "http://127.0.0.1:24180",
      AICODE_ENDPOINT_URL: "http://127.0.0.1:24180",
      GEMINI_API_KEY: "agy-byom-local",
    };
    const ps = Object.entries(pairs)
      .map(([k, v]) => `[Environment]::SetEnvironmentVariable('${k}', '${v}', 'User')`)
      .join("; ");
    const res = runCommand("powershell", ["-NoProfile", "-Command", ps]);
    console.log(JSON.stringify({ ok: res.status === 0, mode, status: readWindowsEnvStatus(), stderr: res.stderr.trim() }, null, 2));
    if (res.status !== 0) process.exitCode = 1;
    return;
  }
  if (mode === "clear-user-env") {
    const vars = ["CLOUD_CODE_URL", "GOOGLE_GEMINI_BASE_URL", "AICODE_ENDPOINT_URL", "GEMINI_API_KEY"];
    const ps = vars
      .map((k) => `[Environment]::SetEnvironmentVariable('${k}', $null, 'User')`)
      .join("; ");
    const res = runCommand("powershell", ["-NoProfile", "-Command", ps]);
    console.log(JSON.stringify({ ok: res.status === 0, mode, status: readWindowsEnvStatus() }, null, 2));
    if (res.status !== 0) process.exitCode = 1;
    return;
  }
  if (mode === "shortcut") {
    const launchCmd = path.join(getAgyByomConfigDir(), "launch-antigravity.cmd");
    if (!fs.existsSync(launchCmd)) {
      console.log(JSON.stringify({ ok: false, error: `Missing ${launchCmd}. Run 'agy-byom sync-antigravity' first.` }, null, 2));
      process.exitCode = 1;
      return;
    }
    const lnk = path.join(os.homedir(), "Desktop", "Antigravity (BYOM).lnk");
    const ps = `$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('${lnk.replace(/'/g, "''")}'); $s.TargetPath = '${launchCmd.replace(/'/g, "''")}'; $s.WorkingDirectory = '${getAgyByomConfigDir().replace(/'/g, "''")}'; $s.Save()`;
    const res = runCommand("powershell", ["-NoProfile", "-Command", ps]);
    console.log(JSON.stringify({ ok: res.status === 0, mode, shortcutPath: lnk, stderr: res.stderr.trim() }, null, 2));
    if (res.status !== 0) process.exitCode = 1;
    return;
  }
  console.log(JSON.stringify({ ok: false, error: `Unknown windows-env mode: ${mode}` }, null, 2));
  process.exitCode = 1;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const sub = args._[0];

  switch (sub) {
    case "detect":
      await cmdDetect();
      break;
    case "enable-noauth":
      cmdEnableNoAuth(args);
      break;
    case "ensure-key":
      await cmdEnsureKey(args);
      break;
    case "configure-byom":
      await cmdConfigureByom(args);
      break;
    case "windows-env":
      cmdWindowsEnv(args);
      break;
    default:
      console.error(
        [
          "Usage: node omni-helper.mjs <subcommand> [options]",
          "Subcommands:",
          "  detect",
          "  enable-noauth [--port 20128] [--providers uncloseai,duckduckgo-web,cloudflare-playground,aihorde]",
          "  ensure-key [--port 20128]",
          "  configure-byom [--port 20128] [--combos auto/best-free,auto/coding:free,...] [--keep-other-providers]",
          "  windows-env [--mode status|user-env|clear-user-env|shortcut]",
        ].join("\n")
      );
      process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exit(1);
});
