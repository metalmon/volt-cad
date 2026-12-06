// src/dom.ts
var text = (value) => document.createTextNode(value);
var h = (tag, attrs = {}, children = []) => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
  element.append(...children.map((child) => typeof child === "string" ? text(child) : child));
  return element;
};
// src/journal.ts
var journalLimit = 200;
var createJournal = (limit = journalLimit) => {
  const entries = [];
  const listeners = new Set;
  return {
    record: (entry) => {
      const recorded = { ...entry, at: new Date };
      entries.push(recorded);
      if (entries.length > limit) {
        entries.splice(0, entries.length - limit);
      }
      for (const listener of listeners) {
        listener(entries);
      }
      return recorded;
    },
    entries: () => entries,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
};
// vendor/miniapp-sdk/selection-hit-test.ts
var defaultCandidateSelector = "[data-tb-select], tr, li, blockquote, figure, p, h1, h2, h3, h4, h5, h6";
var maxTextLength = 5000;
var toRect = (bounds) => ({
  x: bounds.x,
  y: bounds.y,
  width: bounds.width,
  height: bounds.height
});
var labelFor = (element, index) => {
  const explicit = element.getAttribute("data-tb-label");
  if (explicit) {
    return explicit;
  }
  const firstCell = element.querySelector("td, th")?.textContent?.trim();
  if (firstCell) {
    return firstCell;
  }
  const text2 = element.textContent?.trim() ?? "";
  return text2.length > 0 ? `${text2.slice(0, 40)}${text2.length > 40 ? "…" : ""}` : `Item ${index + 1}`;
};
var describeTableRow = (row) => {
  const cells = Array.from(row.querySelectorAll("td"));
  if (cells.length === 0) {
    return null;
  }
  const table = row.closest("table");
  const headers = Array.from(table?.querySelectorAll("thead th") ?? []).map((th) => th.textContent?.trim() ?? "");
  if (headers.length !== cells.length) {
    return cells.map((cell) => cell.textContent?.trim() ?? "").join(" | ");
  }
  return cells.map((cell, index) => `${headers[index]}: ${cell.textContent?.trim() ?? ""}`).join(", ");
};
var elementAtPoint = (point, selector = defaultCandidateSelector) => {
  const hit = document.elementFromPoint(point.x, point.y);
  const element = hit?.closest(selector) ?? hit;
  if (!element || element === document.body || element === document.documentElement) {
    return null;
  }
  const text2 = describeTableRow(element) ?? element.textContent?.trim() ?? "";
  if (text2.length === 0) {
    return null;
  }
  const rect = toRect(element.getBoundingClientRect());
  return {
    id: `${labelFor(element, 0)}@${Math.round(rect.x)},${Math.round(rect.y)}`,
    label: labelFor(element, 0),
    text: text2.slice(0, maxTextLength),
    rect
  };
};

// vendor/miniapp-sdk/model-context.ts
var maxToolNameLength = 60;
var maxToolSchemaChars = 8192;
var toolNamePattern = /^[a-zA-Z0-9_-]+$/;
var flattenToolResult = (result) => ({
  content: result.content.filter((part) => part.type === "text").map((part) => part.text).join(`
`),
  ...result.isError ? { isError: true } : {}
});
var textResult = (text2, isError) => ({
  content: [{ type: "text", text: text2 }],
  ...isError ? { isError: true } : {}
});
var toDescriptor = ({ name, description, inputSchema, annotations }) => ({
  name,
  description,
  ...inputSchema ? { inputSchema } : {},
  ...annotations ? { annotations } : {}
});
var descriptorSignature = (tool) => {
  try {
    return JSON.stringify(toDescriptor(tool));
  } catch {
    return null;
  }
};
var assertValidTool = (tool) => {
  if (typeof tool.execute !== "function") {
    throw new TypeError(`Tool "${tool.name}" has no execute function.`);
  }
  if (!tool.name || !toolNamePattern.test(tool.name) || tool.name.length > maxToolNameLength) {
    throw new TypeError(`Tool name "${tool.name}" must be 1-${maxToolNameLength} characters of [a-zA-Z0-9_-]. ` + "Thunderbolt prefixes it with `app_` for the model provider, which allows no dots and caps the result at 64.");
  }
  if (!tool.description) {
    throw new TypeError(`Tool "${tool.name}" needs a description — it is what the model reads to decide.`);
  }
  if (tool.inputSchema === undefined) {
    return;
  }
  const serialised = (() => {
    try {
      return JSON.stringify(tool.inputSchema);
    } catch {
      return null;
    }
  })();
  if (serialised === null) {
    throw new TypeError(`Tool "${tool.name}" has an inputSchema that is not JSON-serialisable — a circular reference or a BigInt. ` + "Thunderbolt forwards the schema to a model provider as JSON, so it would be dropped during discovery.");
  }
  if (serialised.length > maxToolSchemaChars) {
    throw new TypeError(`Tool "${tool.name}" has an inputSchema of ${serialised.length} characters, over the ` + `${maxToolSchemaChars}-character limit. It rides every request this tool is offered in.`);
  }
};
var shimBrand = Symbol.for("thunderbolt.miniapp.modelContextShim");
var isShim = (candidate) => (shimBrand in candidate);
var createModelContextShim = () => {
  const tools = new Map;
  const listeners = new Set;
  const emit = () => {
    for (const listener of [...listeners]) {
      listener();
    }
  };
  return {
    [shimBrand]: true,
    registerTool: async (tool, options) => {
      assertValidTool(tool);
      if (options?.signal?.aborted) {
        return;
      }
      tools.set(tool.name, tool);
      options?.signal?.addEventListener("abort", () => {
        if (tools.get(tool.name) === tool) {
          tools.delete(tool.name);
          emit();
        }
      });
      emit();
    },
    getTools: async () => [...tools.values()],
    executeTool: async (tool, args) => {
      const name = typeof tool === "string" ? tool : tool.name;
      const registered = tools.get(name);
      if (!registered) {
        return textResult(`No tool named "${name}" is registered.`, true);
      }
      try {
        return await registered.execute(args);
      } catch (error) {
        return textResult(error instanceof Error ? error.message : String(error), true);
      }
    },
    addEventListener: (_type, listener) => {
      listeners.add(listener);
    },
    removeEventListener: (_type, listener) => {
      listeners.delete(listener);
    }
  };
};
var nativeModelContext = () => {
  if (typeof document === "undefined") {
    return null;
  }
  const candidate = document.modelContext;
  if (!candidate || isShim(candidate) || typeof candidate.registerTool !== "function" || typeof candidate.getTools !== "function" || typeof candidate.executeTool !== "function") {
    return null;
  }
  return candidate;
};
var installed = null;
var installModelContext = () => {
  if (typeof document === "undefined") {
    return { modelContext: createModelContextShim(), native: false };
  }
  const native = nativeModelContext();
  if (native) {
    return { modelContext: native, native: true };
  }
  const existing = document.modelContext;
  if (existing && isShim(existing)) {
    installed ??= { modelContext: existing, native: false };
    return installed;
  }
  if (!installed) {
    const modelContext = createModelContextShim();
    if (existing) {
      console.warn("[thunderbolt] document.modelContext is already set to something without " + "registerTool/getTools/executeTool, so it has been left alone. Tools registered through it will not " + "reach Thunderbolt — pass them to useThunderbolt/connect instead.");
    } else {
      document.modelContext = modelContext;
    }
    installed = { modelContext, native: false };
  }
  return installed;
};
if (typeof document !== "undefined") {
  installModelContext();
}

// vendor/miniapp-sdk/tools.ts
var toModelContextTool = ({ execute, ...descriptor }) => ({
  ...descriptor,
  execute: async (args) => textResult(String(await execute(args)))
});

// vendor/miniapp-sdk/bridge.ts
var protocolMarker = "thunderbolt-miniapp";
var protocolVersion = 3;
var documentIdValue = null;
var documentId = () => documentIdValue ??= crypto.randomUUID();
var requestTimeoutMs = 1e4;
var downloadRequestTimeoutMs = 150000;
var selectionDebounceMs = 180;
var readSelection = () => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return null;
  }
  const text2 = selection.toString().trim();
  if (text2.length === 0) {
    return null;
  }
  const bounds = selection.getRangeAt(0).getBoundingClientRect();
  const rect = bounds.width > 0 || bounds.height > 0 ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : undefined;
  return { text: text2, rect };
};
class NotEmbeddedError extends Error {
  constructor() {
    super("not embedded: window.parent === window");
    this.name = "NotEmbeddedError";
  }
}
var isEmbedded = () => typeof window !== "undefined" && window.parent !== window;
var toBase64 = (contents) => {
  const bytes = contents instanceof Uint8Array ? contents : new Uint8Array(contents);
  const chunk = 32768;
  const parts = Array.from({ length: Math.ceil(bytes.length / chunk) }, (_, index) => String.fromCharCode(...bytes.subarray(index * chunk, (index + 1) * chunk)));
  return btoa(parts.join(""));
};
var toEmbeddedResource = ({ name, contents, mimeType }) => ({
  type: "resource",
  resource: {
    uri: `file:///${encodeURIComponent(name)}`,
    ...mimeType ? { mimeType } : {},
    ...typeof contents === "string" ? { text: contents } : { blob: toBase64(contents) }
  }
});
var connect = (options, timeoutMs = 5000) => {
  const {
    appName,
    hostOrigin = "http://localhost:1420",
    onHostContextChange,
    watchSelection = true,
    resolveElementAt = (point) => elementAtPoint(point),
    getContext,
    tools = [],
    auth = false
  } = options;
  const resolveTools = () => typeof tools === "function" ? tools() : tools;
  const { modelContext } = installModelContext();
  return new Promise((resolve, reject) => {
    if (!isEmbedded()) {
      reject(new NotEmbeddedError);
      return;
    }
    let nextId = 1;
    const pending = new Map;
    const settlePending = (id, result) => {
      const entry = pending.get(id);
      if (!entry) {
        return;
      }
      clearTimeout(entry.timer);
      pending.delete(id);
      entry.settle(result);
    };
    const post = (payload) => {
      window.parent.postMessage({ jsonrpc: "2.0", protocol: protocolMarker, ...payload }, hostOrigin);
    };
    const request = (method, params, deadlineMs = requestTimeoutMs) => {
      const id = nextId++;
      return new Promise((resolveRequest) => {
        const timer2 = setTimeout(() => settlePending(id, { error: { message: `Thunderbolt did not answer ${method} within ${deadlineMs}ms` } }), deadlineMs);
        pending.set(id, { settle: resolveRequest, timer: timer2 });
        post({ id, method, params });
      });
    };
    const notify = (method, params) => post({ method, params });
    let connected = false;
    let mirroring = false;
    let announcementPending = false;
    const announceToolChange = () => {
      if (mirroring) {
        return;
      }
      if (!connected) {
        announcementPending = true;
        return;
      }
      notify("ui/notifications/tools-changed", {});
    };
    modelContext.addEventListener("toolchange", announceToolChange);
    const mirrored = new Map;
    const mirroredTool = (snapshot) => ({
      ...toDescriptor(toModelContextTool(snapshot)),
      execute: async (args) => {
        const current = resolveTools().find((candidate) => candidate.name === snapshot.name);
        if (!current) {
          return textResult(`No tool named "${snapshot.name}" is registered.`, true);
        }
        try {
          return await toModelContextTool(current).execute(args);
        } catch (error) {
          return textResult(error instanceof Error ? error.message : String(error), true);
        }
      }
    });
    const syncOptionTools = async ({ announce }) => {
      mirroring = !announce;
      try {
        await mirrorOptionTools();
      } finally {
        mirroring = false;
      }
    };
    const mirrorOptionTools = async () => {
      const current = resolveTools();
      for (const tool of current) {
        const descriptor = descriptorSignature(tool) ?? `<unserialisable:${tool.name}>`;
        const previous = mirrored.get(tool.name);
        if (previous?.descriptor === descriptor) {
          continue;
        }
        previous?.controller.abort();
        const controller = new AbortController;
        try {
          await modelContext.registerTool(mirroredTool(tool), { signal: controller.signal });
          mirrored.set(tool.name, { descriptor, controller });
        } catch (error) {
          mirrored.delete(tool.name);
          reportError(`tool "${tool.name}" was rejected: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      const names = new Set(current.map((tool) => tool.name));
      for (const [name, entry] of [...mirrored]) {
        if (!names.has(name)) {
          entry.controller.abort();
          mirrored.delete(name);
        }
      }
    };
    const answerToolsList = async (requestId) => {
      try {
        await syncOptionTools({ announce: false });
        post({ id: requestId, result: { tools: (await modelContext.getTools()).map(toDescriptor) } });
      } catch (error) {
        reportError(`tools/list failed: ${error instanceof Error ? error.message : String(error)}`);
        post({ id: requestId, result: { tools: [] } });
      }
    };
    const answerToolCall = async (requestId, name, args) => {
      const result = await (async () => {
        try {
          await syncOptionTools({ announce: false });
          const tool = (await modelContext.getTools()).find((candidate) => candidate.name === name);
          return tool ? await modelContext.executeTool(tool, args) : textResult(`No tool named "${name}" is registered.`, true);
        } catch (error) {
          return textResult(error instanceof Error ? error.message : String(error), true);
        }
      })();
      post({ id: requestId, result: flattenToolResult(result) });
    };
    const handleMessage = (event) => {
      if (event.origin !== hostOrigin || event.source !== window.parent) {
        return;
      }
      const data = event.data;
      if (!data || data.protocol !== protocolMarker) {
        return;
      }
      if (typeof data.id === "number" && typeof data.method === "string") {
        if (data.method === "ui/element-at") {
          const point = data.params;
          const element = typeof point?.x === "number" && typeof point?.y === "number" ? resolveElementAt({ x: point.x, y: point.y }) : null;
          post({ id: data.id, result: { element } });
          return;
        }
        if (data.method === "ui/get-context") {
          let context = null;
          try {
            context = getContext?.() ?? null;
          } catch (error) {
            reportError(`getContext threw: ${error instanceof Error ? error.message : String(error)}`);
          }
          post({ id: data.id, result: { context } });
          return;
        }
        if (data.method === "ui/identify") {
          post({ id: data.id, result: { documentId: documentId() } });
          return;
        }
        if (data.method === "tools/list") {
          answerToolsList(data.id);
          return;
        }
        if (data.method === "tools/call") {
          const params = data.params;
          const requestId = data.id;
          answerToolCall(requestId, params?.name ?? "", params?.arguments);
          return;
        }
        return;
      }
      if (typeof data.id === "number") {
        settlePending(data.id, data.error ? { error: data.error } : data.result);
        return;
      }
      if (data.method === "ui/notifications/host-context-changed") {
        onHostContextChange?.(data.params ?? {});
      }
    };
    window.addEventListener("message", handleMessage);
    let teardownSelection = null;
    let teardownErrors = null;
    const disconnect = () => {
      window.removeEventListener("message", handleMessage);
      modelContext.removeEventListener("toolchange", announceToolChange);
      for (const entry of mirrored.values()) {
        entry.controller.abort();
      }
      mirrored.clear();
      teardownSelection?.();
      teardownSelection = null;
      teardownErrors?.();
      teardownErrors = null;
      for (const id of [...pending.keys()]) {
        settlePending(id, { error: { message: "Disconnected from Thunderbolt before the request was answered" } });
      }
    };
    const reportError = (message) => {
      notify("ui/notifications/error", { message: message.slice(0, 500) });
    };
    const startWatchingErrors = () => {
      const onError = (event) => reportError(event.message || "Unknown error");
      const onRejection = (event) => reportError(`Unhandled rejection: ${String(event.reason)}`);
      window.addEventListener("error", onError);
      window.addEventListener("unhandledrejection", onRejection);
      return () => {
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
      };
    };
    const startWatchingSelection = () => {
      let timer2;
      let lastSent = null;
      const report = () => {
        const current = readSelection();
        const key = current ? `${current.text}@${current.rect?.x ?? "n"},${current.rect?.y ?? "n"}` : null;
        if (key === lastSent) {
          return;
        }
        lastSent = key;
        notify("ui/notifications/selection-changed", { selection: current });
      };
      const onSelectionChange = () => {
        clearTimeout(timer2);
        timer2 = setTimeout(report, selectionDebounceMs);
      };
      document.addEventListener("selectionchange", onSelectionChange);
      window.addEventListener("scroll", onSelectionChange, {
        passive: true,
        capture: true
      });
      teardownSelection = () => {
        clearTimeout(timer2);
        document.removeEventListener("selectionchange", onSelectionChange);
        window.removeEventListener("scroll", onSelectionChange, {
          capture: true
        });
      };
    };
    const timer = setTimeout(() => {
      disconnect();
      reject(new Error(`Thunderbolt did not respond to initialize within ${timeoutMs}ms`));
    }, timeoutMs);
    const declaredTools = resolveTools().length > 0;
    request("ui/initialize", {
      protocolVersion,
      appName,
      documentId: documentId(),
      capabilities: {
        context: getContext !== undefined,
        selection: watchSelection,
        tools: declaredTools,
        auth
      }
    }, timeoutMs).then((result) => {
      clearTimeout(timer);
      const typed = result;
      if (typed?.error) {
        disconnect();
        reject(new Error(typed.error.message ?? "handshake rejected"));
        return;
      }
      const hostContext = {
        theme: "light",
        locale: "en",
        platform: "web",
        ...typed?.hostContext ?? {}
      };
      onHostContextChange?.(hostContext);
      if (watchSelection) {
        startWatchingSelection();
      }
      teardownErrors = startWatchingErrors();
      connected = true;
      (async () => {
        const hadRegistrations = announcementPending || (await modelContext.getTools()).length > 0;
        announcementPending = false;
        if (!declaredTools && hadRegistrations) {
          announceToolChange();
        }
      })();
      const refreshSkewMs = 30000;
      let currentToken = typed?.auth ?? null;
      const getAuthToken = async () => {
        if (currentToken && Date.parse(currentToken.expiresAt) - Date.now() > refreshSkewMs) {
          return currentToken;
        }
        const next = await request("ui/request-auth-token", {});
        currentToken = next?.token && next?.expiresAt ? { token: next.token, expiresAt: next.expiresAt } : null;
        return currentToken;
      };
      const canDownloadFiles = typed?.capabilities?.downloadFile === true;
      const downloadFile = async (file) => {
        if (!canDownloadFiles) {
          throw new Error("This version of Thunderbolt cannot save files");
        }
        const reply = await request("ui/download-file", { contents: [toEmbeddedResource(file)] }, downloadRequestTimeoutMs);
        if (reply?.error) {
          throw new Error(reply.error.message ?? "Thunderbolt did not save the file");
        }
      };
      resolve({
        getAuthToken,
        canDownloadFiles,
        downloadFile,
        syncTools: () => syncOptionTools({ announce: true }),
        openChat: (prompt) => void request("ui/open-chat", prompt ? { prompt } : {}),
        reportError,
        hostContext,
        disconnect
      });
    });
  });
};

// src/host-origin.ts
var fromAncestors = (ancestors) => {
  const origin = ancestors?.[ancestors.length - 1];
  return origin && origin !== "null" ? origin : undefined;
};
var fromReferrer = (referrer) => {
  if (!referrer) {
    return;
  }
  try {
    return new URL(referrer).origin;
  } catch {
    return;
  }
};
var resolveHostOrigin = (explicit, referrer = typeof document === "undefined" ? "" : document.referrer, ancestors = typeof location === "undefined" ? undefined : location.ancestorOrigins) => explicit || fromAncestors(ancestors) || fromReferrer(referrer);

// src/theme.ts
var named = new Set(["dark", "paper"]);
var isNamed = (theme) => typeof theme === "string" && named.has(theme);
var applyTheme = (root, theme) => {
  if (isNamed(theme)) {
    root.dataset.theme = theme;
    return theme;
  }
  delete root.dataset.theme;
  return "light";
};

// src/tools.ts
var maxPanelToolNameChars = 60;
var maxDescriptionChars = 300;
var panelTool = (input) => {
  if (!/^[a-zA-Z0-9_-]+$/.test(input.name) || input.name.length > maxPanelToolNameChars) {
    throw new Error(`Bad tool name "${input.name}": letters, digits, _ and - only, at most ${maxPanelToolNameChars} characters`);
  }
  if (input.description.length === 0 || input.description.length > maxDescriptionChars) {
    throw new Error(`Tool "${input.name}" needs a description of 1 to ${maxDescriptionChars} characters`);
  }
  if (input.level === "confirm" && !input.title) {
    throw new Error(`Tool "${input.name}" needs a title: it is what the person is shown in the approval prompt`);
  }
  return {
    name: input.name,
    description: input.description,
    inputSchema: input.inputSchema,
    annotations: { readOnlyHint: input.level === "read", title: input.title },
    execute: async (args) => input.run(args ?? {})
  };
};
var withJournal = (tool, journal, options = {}) => ({
  ...tool,
  execute: async (args) => {
    const passed = args ?? {};
    try {
      const result = await tool.execute(args);
      journal.record({ by: "agent", tool: tool.name, args: passed, result, ok: true });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      journal.record({ by: "agent", tool: tool.name, args: passed, result: message, ok: false });
      return `${options.failurePrefix ?? "Not done"}: ${message}`;
    }
  }
});

// src/panel.ts
var standalone = { theme: "light", locale: "ru", platform: "web" };
var createPanel = async (options) => {
  const journal = options.journal ?? createJournal();
  const handle = {
    connected: false,
    embedded: true,
    hostContext: standalone,
    journal,
    openChat: () => {
      return;
    },
    syncTools: async () => {
      return;
    },
    connectionError: null
  };
  const adopt = (patch) => {
    handle.hostContext = { ...handle.hostContext, ...patch };
    applyTheme(document.documentElement, handle.hostContext.theme);
    options.onHostContextChange?.(handle.hostContext);
  };
  applyTheme(document.documentElement, standalone.theme);
  let connection;
  try {
    connection = await connect({
      appName: options.appName,
      hostOrigin: resolveHostOrigin(options.hostOrigin),
      onHostContextChange: adopt,
      tools: () => (options.tools?.() ?? []).map((tool) => withJournal(tool, journal, { failurePrefix: options.failurePrefix })),
      getContext: options.getContext
    });
  } catch (error) {
    if (error instanceof NotEmbeddedError) {
      handle.embedded = false;
      options.onHostContextChange?.(handle.hostContext);
      return handle;
    }
    handle.connectionError = error instanceof Error ? error.message : String(error);
    options.onHostContextChange?.(handle.hostContext);
    return handle;
  }
  handle.connected = true;
  handle.openChat = (prompt) => connection.openChat(prompt);
  handle.syncTools = () => connection.syncTools();
  return handle;
};
// src/primitives/badge.ts
var badge = (options) => h("span", { class: `vk-badge vk-badge--${options.tone ?? "neutral"}` }, [options.text]);
// src/primitives/svg.ts
var ns = "http://www.w3.org/2000/svg";
var svgEl = (tag, attrs = {}, children = []) => {
  const element = document.createElementNS(ns, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined) {
      element.setAttribute(name, String(value));
    }
  }
  element.append(...children);
  return element;
};
var chartSeriesVar = (index) => `var(--color-chart-${index % 5 + 1})`;
var label = (x, y, value, cls) => {
  const element = svgEl("text", { x, y, class: cls, "dominant-baseline": "middle" });
  element.textContent = value;
  return element;
};
var scatterChart = (options) => {
  const width = options.width ?? 320;
  const height = options.height ?? 180;
  const pad = { left: 36, right: 12, top: 12, bottom: 28 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const span = (values) => {
    if (values.length === 0) {
      return { min: 0, size: 1 };
    }
    const min = Math.min(...values);
    return { min, size: Math.max(...values) - min || 1 };
  };
  const xs = span(options.points.map((point) => point.x));
  const ys = span(options.points.map((point) => point.y));
  const axes = [
    svgEl("line", { class: "vk-axis", x1: pad.left, y1: pad.top, x2: pad.left, y2: pad.top + plotHeight }),
    svgEl("line", {
      class: "vk-axis",
      x1: pad.left,
      y1: pad.top + plotHeight,
      x2: pad.left + plotWidth,
      y2: pad.top + plotHeight
    }),
    label(pad.left + plotWidth / 2, height - 8, options.xLabel, "vk-chart-axis-label"),
    label(2, pad.top + 4, options.yLabel, "vk-chart-axis-label")
  ];
  const dots = options.points.flatMap((point, index) => {
    const cx = pad.left + (point.x - xs.min) / xs.size * plotWidth;
    const cy = pad.top + plotHeight - (point.y - ys.min) / ys.size * plotHeight;
    const circle = svgEl("circle", { class: "vk-point", cx, cy, r: 5, fill: chartSeriesVar(point.series ?? index) });
    const title = svgEl("title");
    title.textContent = point.label;
    circle.append(title);
    return [circle, label(cx + 8, cy, point.label, "vk-chart-label")];
  });
  return svgEl("svg", { viewBox: `0 0 ${width} ${height}`, width, class: "vk-chart", role: "img" }, [...axes, ...dots]);
};

// src/primitives/bars.ts
var barRows = (options) => {
  const max = options.max ?? Math.max(0.000000001, ...options.rows.map((row) => row.value));
  if (options.rows.length === 0) {
    return h("div", { class: "vk-bars" }, [
      h("div", { class: "vk-bars-empty" }, [options.emptyLabel ?? "Nothing yet"])
    ]);
  }
  return h("div", { class: "vk-bars" }, options.rows.map((row, index) => {
    const share = Math.min(1, Math.max(0, row.value / max));
    const fill = h("span", { class: "vk-bar-fill" });
    fill.style.width = `${(share * 100).toFixed(1)}%`;
    fill.style.background = chartSeriesVar(row.series ?? index);
    return h("div", { class: "vk-bar-row" }, [
      h("span", { class: "vk-bar-label" }, [row.label]),
      h("span", { class: "vk-bar-track" }, [fill]),
      h("span", { class: "vk-bar-value" }, [row.display ?? String(row.value)])
    ]);
  }));
};
// src/primitives/board.ts
var board = (options) => h("div", { class: "vk-board" }, options.columns.map((column) => {
  const marker = h("span", { class: "vk-board-marker" });
  if (column.series !== undefined) {
    marker.style.background = chartSeriesVar(column.series);
  }
  const cards = h("div", { class: "vk-board-cards" }, column.cards.length > 0 ? column.cards : [h("div", { class: "vk-board-empty" }, [column.emptyLabel ?? "Nothing here"])]);
  const section = h("section", { class: "vk-board-column" }, [
    h("header", { class: "vk-board-head" }, [
      h("div", { class: "vk-board-head-top" }, [
        marker,
        h("span", { class: "vk-board-title" }, [column.title]),
        h("span", { class: "vk-board-count" }, [String(column.count)])
      ]),
      ...column.summary ? [h("div", { class: "vk-board-sum" }, [column.summary])] : []
    ]),
    cards
  ]);
  const columnId = column.id;
  const onCardDrop = options.onCardDrop;
  if (columnId !== undefined && onCardDrop) {
    section.addEventListener("dragover", (event) => {
      event.preventDefault();
      section.classList.add("vk-board-column--over");
    });
    section.addEventListener("dragleave", (event) => {
      if (!section.contains(event.relatedTarget)) {
        section.classList.remove("vk-board-column--over");
      }
    });
    section.addEventListener("drop", (event) => {
      event.preventDefault();
      section.classList.remove("vk-board-column--over");
      const cardId = event.dataTransfer?.getData("text/plain");
      if (cardId) {
        onCardDrop(cardId, columnId);
      }
    });
  }
  return section;
}));
var boardCard = (options) => {
  const card = h("article", { class: `vk-board-card${options.accent ? " vk-board-card--accent" : ""}` }, options.children);
  if (options.onClick) {
    card.classList.add("vk-board-card--clickable");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.addEventListener("click", options.onClick);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        options.onClick?.();
      }
    });
  }
  const dragId = options.dragId;
  if (dragId !== undefined) {
    card.setAttribute("draggable", "true");
    card.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/plain", dragId);
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
      }
      card.classList.add("vk-board-card--dragging");
    });
    card.addEventListener("dragend", () => card.classList.remove("vk-board-card--dragging"));
  }
  return card;
};
var groupedList = (options) => h("div", { class: "vk-groups" }, options.groups.map((group) => h("section", { class: "vk-group" }, [
  h("header", { class: "vk-group-head" }, [
    h("span", { class: "vk-group-title" }, [group.title]),
    h("span", { class: "vk-group-count" }, [String(group.count)]),
    ...group.summary ? [h("span", { class: "vk-group-sum" }, [group.summary])] : []
  ]),
  h("div", { class: "vk-group-body" }, group.children)
])));
// src/primitives/card.ts
var card = (options) => h("section", { class: "vk-card" }, [
  h("header", { class: "vk-card-head" }, [
    h("h2", { class: "vk-card-title" }, [options.title]),
    ...options.subtitle ? [h("p", { class: "vk-card-subtitle" }, [options.subtitle])] : []
  ]),
  h("div", { class: "vk-card-body" }, options.children)
]);
// src/primitives/list.ts
var avatar = (options) => {
  const letters = options.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
  const circle = h("span", { class: "vk-avatar", title: options.name, "aria-hidden": "true" }, [letters]);
  if (options.series !== undefined) {
    circle.style.background = chartSeriesVar(options.series);
  }
  return circle;
};
var avatarName = (options) => h("span", { class: "vk-avatar-name" }, [avatar(options), h("span", {}, [options.name])]);
var statusDot = (options) => {
  const dot = h("span", { class: `vk-dot vk-dot--${options.tone ?? "neutral"}` });
  if (options.series !== undefined && options.tone === undefined) {
    dot.style.background = chartSeriesVar(options.series);
  }
  return h("span", { class: "vk-status" }, [dot, h("span", {}, [options.text])]);
};
var toolbar = (left, right = []) => h("div", { class: "vk-toolbar" }, [
  h("div", { class: "vk-toolbar-left" }, left),
  h("div", { class: "vk-toolbar-right" }, right)
]);
var viewSwitcher = (options) => h("div", { class: "vk-views", role: "radiogroup" }, options.views.map((view) => {
  const button = h("button", {
    type: "button",
    class: `vk-view${view.id === options.active ? " vk-view--active" : ""}`,
    role: "radio",
    "aria-checked": view.id === options.active ? "true" : "false",
    "aria-label": view.label,
    title: view.label
  }, [...view.icon ? [view.icon] : [], h("span", { class: "vk-view-label" }, [view.label])]);
  button.addEventListener("click", () => options.onSelect(view.id));
  return button;
}));
var actionButton = (options) => {
  const button = h("button", { type: "button", class: `vk-button${options.primary ? " vk-button--primary" : ""}` }, [
    options.label
  ]);
  button.addEventListener("click", options.onClick);
  return button;
};
var listFooter = (text2) => h("div", { class: "vk-list-footer" }, [text2]);
var pager = (options) => {
  const pageCount = Math.max(1, Math.ceil(options.total / options.pageSize));
  const page = Math.min(Math.max(1, options.page), pageCount);
  const from = options.total === 0 ? 0 : (page - 1) * options.pageSize + 1;
  const to = Math.min(options.total, page * options.pageSize);
  const label2 = options.label ?? ((start, end, total) => `${start}–${end} of ${total}`);
  const step = (text2, target, disabled) => {
    const button = h("button", { type: "button", class: "vk-pager-step" }, [text2]);
    button.disabled = disabled;
    button.addEventListener("click", () => options.onPage(target));
    return button;
  };
  const sizes = (options.pageSizes ?? [20, 50, 100]).map((size) => {
    const chip = h("button", { type: "button", class: `vk-pager-size${size === options.pageSize ? " vk-pager-size--active" : ""}` }, [
      String(size)
    ]);
    chip.setAttribute("aria-pressed", size === options.pageSize ? "true" : "false");
    chip.addEventListener("click", () => options.onPageSize(size));
    return chip;
  });
  return h("div", { class: "vk-pager" }, [
    h("span", { class: "vk-pager-count" }, [label2(from, to, options.total)]),
    h("div", { class: "vk-pager-controls" }, [
      ...sizes,
      step(options.prevLabel ?? "‹", page - 1, page <= 1),
      h("span", { class: "vk-pager-page" }, [`${page} / ${pageCount}`]),
      step(options.nextLabel ?? "›", page + 1, page >= pageCount)
    ])
  ]);
};
var pageSlice = (rows, page, pageSize) => {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return rows.slice((current - 1) * pageSize, current * pageSize);
};

// src/primitives/contacts.ts
var contactList = (options) => h("ul", { class: "vk-contacts" }, options.contacts.length === 0 ? [h("li", { class: "vk-contacts-empty" }, [options.emptyLabel ?? "Nobody yet"])] : options.contacts.map((contact) => h("li", { class: `vk-contact${contact.primary ? " vk-contact--primary" : ""}` }, [
  avatar({ name: contact.name, series: contact.series }),
  h("div", { class: "vk-contact-body" }, [
    h("div", { class: "vk-contact-name" }, [
      contact.name,
      ...contact.primary ? [h("span", { class: "vk-contact-mark" }, [contact.primaryLabel ?? "main"])] : []
    ]),
    ...contact.role ? [h("div", { class: "vk-contact-role" }, [contact.role])] : [],
    ...contact.phone ? [h("div", { class: "vk-contact-line" }, [contact.phone])] : [],
    ...contact.email ? [h("div", { class: "vk-contact-line" }, [contact.email])] : []
  ])
])));
// src/primitives/journal-log.ts
var journalLog = (options) => {
  const actorLabel = options.actorLabel ?? ((by) => by);
  const formatTime = options.formatTime ?? ((at) => at.toLocaleTimeString());
  return h("ol", { class: "vk-journal" }, options.entries.length === 0 ? [h("li", { class: "vk-journal-empty" }, [options.emptyLabel ?? "Nothing has happened yet."])] : [...options.entries].reverse().map((entry) => h("li", { class: `vk-journal-entry${entry.ok ? "" : " vk-journal-entry--failed"}` }, [
    h("span", { class: "vk-journal-when" }, [formatTime(entry.at)]),
    h("span", { class: "vk-journal-who" }, [actorLabel(entry.by)]),
    h("code", { class: "vk-journal-tool" }, [entry.tool]),
    h("span", { class: "vk-journal-result" }, [entry.result])
  ])));
};
// src/primitives/form.ts
var field = (options) => {
  const id = options.control.id || `vk-${Math.random().toString(36).slice(2, 9)}`;
  options.control.id = id;
  return h("div", { class: "vk-field-control" }, [
    h("label", { class: "vk-field-label", for: id }, [options.label]),
    options.control,
    ...options.hint ? [h("p", { class: "vk-field-hint" }, [options.hint])] : []
  ]);
};
var selectControl = (options) => {
  const select = h("select", { class: "vk-select", ...options.ariaLabel ? { "aria-label": options.ariaLabel } : {} }, options.options.map((option) => h("option", { value: option.value }, [option.label])));
  select.value = options.value;
  select.addEventListener("change", () => options.onChange(select.value));
  return select;
};
var textControl = (options) => {
  const input = h("input", {
    class: "vk-input",
    type: options.type ?? "text",
    ...options.placeholder ? { placeholder: options.placeholder } : {},
    ...options.ariaLabel ? { "aria-label": options.ariaLabel } : {}
  });
  input.value = options.value ?? "";
  return input;
};
var textAreaControl = (options) => {
  const area = h("textarea", {
    class: "vk-textarea",
    rows: String(options.rows ?? 3),
    ...options.placeholder ? { placeholder: options.placeholder } : {},
    ...options.ariaLabel ? { "aria-label": options.ariaLabel } : {}
  });
  area.value = options.value ?? "";
  return area;
};
var form = (options) => {
  const element = h("form", { class: "vk-form" }, [
    ...options.children,
    h("div", { class: "vk-form-actions" }, [
      ...options.secondary ? [options.secondary] : [],
      h("button", { type: "submit", class: "vk-button vk-button--primary" }, [options.submitLabel])
    ])
  ]);
  element.addEventListener("submit", (event) => {
    event.preventDefault();
    options.onSubmit(element);
  });
  return element;
};
var fieldRow = (children) => h("div", { class: "vk-field-row" }, children);
var stepperControl = (options) => {
  const min = options.min ?? 1;
  const max = options.max ?? 999;
  const step = (delta, label2) => {
    const next = options.value + delta;
    const button = h("button", { type: "button", class: "vk-stepper-step", "aria-label": label2 }, [
      delta < 0 ? "−" : "+"
    ]);
    button.disabled = next < min || next > max;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      options.onChange(next);
    });
    return button;
  };
  return h("span", { class: "vk-stepper", ...options.ariaLabel ? { role: "group", "aria-label": options.ariaLabel } : {} }, [
    step(-1, "Меньше"),
    h("span", { class: "vk-stepper-value" }, [String(options.value)]),
    step(1, "Больше")
  ]);
};
var removeButton = (options) => {
  const button = h("button", { type: "button", class: "vk-remove", "aria-label": options.label }, ["✕"]);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    options.onClick();
  });
  return button;
};
// src/primitives/layout.ts
var pageHeader = (options) => {
  const fragment = document.createDocumentFragment();
  fragment.append(h("h1", { class: "vk-h1" }, [options.title]));
  if (options.subtitle) {
    fragment.append(h("p", { class: "vk-sub" }, [options.subtitle]));
  }
  return fragment;
};
var sectionTitle = (text2) => h("div", { class: "vk-section-title" }, [text2]);
var grid2 = (left, right) => h("div", { class: "vk-grid2" }, [h("div", {}, left), h("div", {}, right)]);
var flag = (options) => h("div", { class: `vk-flag vk-flag--${options.tone ?? "info"}` }, options.children);
// src/primitives/kpi.ts
var kpi = (options) => {
  const body = [
    h("span", { class: "vk-kpi-label" }, [options.label]),
    h("strong", { class: "vk-kpi-value" }, [options.value]),
    h("span", { class: "vk-kpi-hint" }, [options.hint ?? " "])
  ];
  const tone = `vk-kpi vk-kpi--${options.tone ?? "neutral"}${options.text ? " vk-kpi--text" : ""}`;
  if (!options.onClick) {
    return h("div", { class: tone }, body);
  }
  const tile = h("button", {
    type: "button",
    class: [tone, "vk-kpi--clickable", options.active ? "vk-kpi--active" : undefined].filter(Boolean).join(" "),
    ...options.active === undefined ? {} : { "aria-pressed": options.active ? "true" : "false" }
  }, body);
  tile.addEventListener("click", options.onClick);
  return tile;
};
var kpiRow = (tiles) => h("div", { class: "vk-kpi-row" }, tiles);
// src/primitives/modal.ts
var modal = (options) => {
  const close = h("button", { type: "button", class: "vk-modal-close" }, [options.closeLabel ?? "Close"]);
  const dialog = h("dialog", { class: "vk-modal", "aria-label": options.title }, [
    h("header", { class: "vk-modal-head" }, [h("h2", { class: "vk-modal-title" }, [options.title]), close]),
    h("div", { class: "vk-modal-body" }, options.children)
  ]);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    dialog.remove();
    options.onClose?.();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  return dialog;
};
var showModal = (dialog, into = document.body) => {
  into.append(dialog);
  dialog.showModal();
  return dialog;
};
// src/primitives/picker.ts
var pickerControl = (options) => {
  const selected = options.options.find((option) => option.value === options.value);
  const label2 = h("span", { class: "vk-picker-label" }, [selected?.label ?? options.placeholder ?? ""]);
  const button = h("button", {
    type: "button",
    class: `vk-picker${selected ? "" : " vk-picker--placeholder"}`,
    "aria-haspopup": "listbox",
    "aria-expanded": "false",
    ...options.ariaLabel ? { "aria-label": options.ariaLabel } : {}
  }, [label2, h("span", { class: "vk-picker-chevron", "aria-hidden": "true" }, ["▾"])]);
  const items = options.options.map((option) => {
    const item = h("button", {
      type: "button",
      class: `vk-picker-option${option.value === options.value ? " vk-picker-option--current" : ""}`,
      role: "option",
      "aria-selected": option.value === options.value ? "true" : "false"
    }, [option.label]);
    item.addEventListener("click", () => {
      if (list.matches(":popover-open")) {
        list.hidePopover();
      }
      show(option.value);
      options.onChange(option.value);
    });
    return item;
  });
  const show = (value) => {
    const chosen = options.options.find((option) => option.value === value);
    label2.textContent = chosen?.label ?? options.placeholder ?? "";
    button.classList.toggle("vk-picker--placeholder", !chosen);
    items.forEach((item, index) => {
      const current = options.options[index]?.value === value;
      item.classList.toggle("vk-picker-option--current", current);
      item.setAttribute("aria-selected", current ? "true" : "false");
    });
  };
  const list = h("div", { class: "vk-picker-list", role: "listbox", popover: "auto", ...options.ariaLabel ? { "aria-label": options.ariaLabel } : {} }, items);
  const move = (from, step) => {
    const next = items[(from + step + items.length) % items.length];
    next?.focus();
  };
  list.addEventListener("keydown", (event) => {
    const index = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(index < 0 ? 0 : index, event.key === "ArrowDown" ? 1 : -1);
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      (event.key === "Home" ? items[0] : items[items.length - 1])?.focus();
    }
  });
  const place = () => {
    const rect = button.getBoundingClientRect();
    const height = Math.min(list.offsetHeight || 240, 240);
    const below = window.innerHeight - rect.bottom;
    list.style.minWidth = `${rect.width}px`;
    list.style.left = `${Math.min(rect.left, Math.max(8, window.innerWidth - rect.width - 8))}px`;
    list.style.top = below < height + 8 ? `${Math.max(8, rect.top - height - 4)}px` : `${rect.bottom + 4}px`;
  };
  button.addEventListener("click", () => {
    if (list.matches(":popover-open")) {
      list.hidePopover();
      return;
    }
    list.showPopover();
    place();
    (items.find((item) => item.classList.contains("vk-picker-option--current")) ?? items[0])?.focus();
  });
  list.addEventListener("toggle", (event) => {
    const open = event.newState === "open";
    button.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) {
      button.focus();
    }
  });
  const wrapper = h("div", { class: "vk-picker-wrap" }, [button, list]);
  return wrapper;
};
// src/primitives/record.ts
var fieldList = (fields) => h("dl", { class: "vk-fields" }, fields.map((field2) => h("div", { class: "vk-field" }, [
  h("dt", { class: "vk-field-label" }, [field2.label]),
  h("dd", { class: "vk-field-value" }, [field2.value])
])));
var recordColumns = (main, aside) => h("div", { class: "vk-record-grid" }, [
  h("div", { class: "vk-record-aside" }, aside),
  h("div", { class: "vk-record-main" }, main)
]);
var propertyList = (rows) => h("dl", { class: "vk-props" }, rows.map((row) => h("div", { class: "vk-prop" }, [
  h("dt", { class: "vk-prop-label" }, [row.label]),
  h("dd", { class: "vk-prop-value" }, [row.value])
])));
var recordStack = (options) => h("div", { class: "vk-record-stack" }, [
  ...options.header ?? [],
  h("div", { class: "vk-record-feed" }, options.feed),
  ...options.composer ? [h("div", { class: "vk-record-composer" }, options.composer)] : []
]);
var recordFigure = (value, caption) => h("div", { class: "vk-record-figure" }, [
  h("span", { class: "vk-record-figure-value" }, [value]),
  ...caption ? [h("span", { class: "vk-record-figure-caption" }, [caption])] : []
]);
var timeline = (items, emptyLabel = "Nothing yet") => h("ol", { class: "vk-timeline" }, items.length === 0 ? [h("li", { class: "vk-timeline-empty" }, [emptyLabel])] : items.map((item) => h("li", { class: "vk-timeline-item" }, [
  h("div", { class: "vk-timeline-meta" }, [item.when, ...item.who ? [" · ", item.who] : []]),
  h("div", { class: "vk-timeline-text" }, [item.text])
])));
var recordSheet = (options) => {
  const close = h("button", { type: "button", class: "vk-record-close" }, [options.closeLabel ?? "Close"]);
  close.addEventListener("click", options.onClose);
  const sheet = h("section", { class: `vk-record${options.fill ? " vk-record--fill" : ""}`, role: "region", "aria-label": options.title }, [
    h("header", { class: "vk-record-head" }, [
      h("div", { class: "vk-record-head-left" }, [
        close,
        h("div", { class: "vk-record-heading" }, [
          h("h2", { class: "vk-record-title" }, [options.title]),
          ...options.subtitle ? [h("p", { class: "vk-record-subtitle" }, [options.subtitle])] : []
        ])
      ]),
      ...options.actions?.length ? [h("div", { class: "vk-record-actions" }, options.actions)] : []
    ]),
    h("div", { class: "vk-record-body" }, options.children)
  ]);
  sheet.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      options.onClose();
    }
  });
  sheet.tabIndex = -1;
  return sheet;
};
// src/primitives/tabs.ts
var tabStrip = (options) => h("div", { class: "vk-tabs", role: "tablist", ...options.ariaLabel ? { "aria-label": options.ariaLabel } : {} }, options.tabs.map((tab) => {
  const button = h("button", {
    type: "button",
    class: `vk-tab${tab.id === options.active ? " vk-tab--active" : ""}`,
    role: "tab",
    "aria-selected": tab.id === options.active ? "true" : "false"
  }, [
    tab.label,
    ...tab.count === undefined ? [] : [h("span", { class: "vk-tab-count" }, [String(tab.count)])]
  ]);
  button.addEventListener("click", () => options.onSelect(tab.id));
  return button;
}));
// src/primitives/table.ts
var table = (options) => {
  const selection = options.selection;
  const span = String(options.columns.length + (selection ? 1 : 0));
  const columnClass = (column) => `vk-cell--${column.align ?? "start"} vk-col--${column.priority ?? "primary"}`;
  const cell = (column, row) => h("td", { class: `vk-cell ${columnClass(column)}` }, [
    h("span", { class: "vk-cell-body" }, [column.render(row)])
  ]);
  const checkbox = (checked, label2, onChange) => {
    const box = h("input", { type: "checkbox", class: "vk-check", "aria-label": label2 });
    box.checked = checked;
    box.addEventListener("click", (event) => event.stopPropagation());
    box.addEventListener("change", () => onChange(box.checked));
    return box;
  };
  const clickable = (element, row) => {
    if (!options.onRowClick) {
      return element;
    }
    element.classList.add("vk-row--clickable");
    element.tabIndex = 0;
    element.setAttribute("role", "button");
    element.addEventListener("click", () => options.onRowClick?.(row));
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        options.onRowClick?.(row);
      }
    });
    return element;
  };
  const headerCell = (column) => {
    const sorted = options.sort?.key === column.key ? options.sort.direction : undefined;
    const th = h("th", { class: columnClass(column), scope: "col" }, []);
    if (sorted) {
      th.setAttribute("aria-sort", sorted === "asc" ? "ascending" : "descending");
    }
    if (column.sortable && options.onSort) {
      const button = h("button", { type: "button", class: "vk-sort" }, [
        column.title,
        h("span", { class: "vk-sort-mark", "aria-hidden": "true" }, [sorted === "asc" ? "↑" : sorted ? "↓" : ""])
      ]);
      button.addEventListener("click", () => options.onSort?.(column.key));
      th.append(button);
      return th;
    }
    th.textContent = column.title;
    return th;
  };
  const visibleIds = selection ? options.rows.map((row) => selection.id(row)) : [];
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selection?.selected.has(id));
  const body = options.rows.length === 0 && (options.pending?.length ?? 0) === 0 ? [
    h("tr", { class: "vk-row vk-row--empty" }, [
      h("td", { colspan: span }, [options.emptyLabel ?? "Nothing yet"])
    ])
  ] : [
    ...options.rows.map((row) => {
      const id = selection?.id(row);
      const picked = id !== undefined && selection?.selected.has(id) === true;
      return clickable(h("tr", {
        class: ["vk-row", picked ? "vk-row--selected" : undefined, options.rowClass?.(row)].filter(Boolean).join(" ")
      }, [
        ...selection && id !== undefined ? [
          h("td", { class: "vk-cell vk-cell--check" }, [
            checkbox(picked, selection.rowLabel ?? "Select row", (next) => selection.onToggle(id, next))
          ])
        ] : [],
        ...options.columns.map((column) => cell(column, row))
      ]), row);
    }),
    ...(options.pending ?? []).map((label2) => h("tr", { class: "vk-row vk-row--pending" }, [h("td", { colspan: span }, [label2])]))
  ];
  return h("div", { class: "vk-table-wrap" }, [
    h("table", { class: "vk-table" }, [
      h("thead", {}, [
        h("tr", {}, [
          ...selection ? [
            h("th", { class: "vk-cell--check", scope: "col" }, [
              checkbox(allSelected, selection.allLabel ?? "Select every row on this page", (next) => selection.onToggleAll(visibleIds, next))
            ])
          ] : [],
          ...options.columns.map(headerCell)
        ])
      ]),
      h("tbody", {}, body)
    ])
  ]);
};
export {
  withJournal,
  viewSwitcher,
  toolbar,
  timeline,
  textControl,
  textAreaControl,
  text,
  table,
  tabStrip,
  svgEl,
  stepperControl,
  statusDot,
  showModal,
  selectControl,
  sectionTitle,
  scatterChart,
  removeButton,
  recordStack,
  recordSheet,
  recordFigure,
  recordColumns,
  propertyList,
  pickerControl,
  panelTool,
  pager,
  pageSlice,
  pageHeader,
  modal,
  maxPanelToolNameChars,
  listFooter,
  kpiRow,
  kpi,
  journalLog,
  journalLimit,
  h,
  groupedList,
  grid2,
  form,
  flag,
  fieldRow,
  fieldList,
  field,
  createPanel,
  createJournal,
  contactList,
  chartSeriesVar,
  card,
  boardCard,
  board,
  barRows,
  badge,
  avatarName,
  avatar,
  applyTheme,
  actionButton
};
