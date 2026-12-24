var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/_internal/utils.mjs
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  static {
    __name(this, "PerformanceEntry");
  }
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
var PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
  static {
    __name(this, "PerformanceMark");
  }
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
};
var PerformanceMeasure = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceMeasure");
  }
  entryType = "measure";
};
var PerformanceResourceTiming = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceResourceTiming");
  }
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
var PerformanceObserverEntryList = class {
  static {
    __name(this, "PerformanceObserverEntryList");
  }
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
var Performance = class {
  static {
    __name(this, "Performance");
  }
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
var PerformanceObserver = class {
  static {
    __name(this, "PerformanceObserver");
  }
  __unenv__ = true;
  static supportedEntryTypes = [];
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
if (!("__unenv__" in performance)) {
  const proto = Performance.prototype;
  for (const key of Object.getOwnPropertyNames(proto)) {
    if (key !== "constructor" && !(key in performance)) {
      const desc = Object.getOwnPropertyDescriptor(proto, key);
      if (desc) {
        Object.defineProperty(performance, key, desc);
      }
    }
  }
}
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/console.mjs
import { Writable } from "node:stream";

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/mock/noop.mjs
var noop_default = Object.assign(() => {
}, { __unenv__: true });

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/console.mjs
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console
globalThis.console = console_default;

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now = Date.now();
  const seconds = Math.trunc(now / 1e3);
  const nanos = now % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint") });

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
var ReadStream = class {
  static {
    __name(this, "ReadStream");
  }
  fd;
  isRaw = false;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
};

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
var WriteStream = class {
  static {
    __name(this, "WriteStream");
  }
  fd;
  columns = 80;
  rows = 24;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  write(str, encoding, cb) {
    if (str instanceof Uint8Array) {
      str = new TextDecoder().decode(str);
    }
    try {
      console.log(str);
    } catch {
    }
    cb && typeof cb === "function" && cb();
    return false;
  }
};

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs
var NODE_VERSION = "22.14.0";

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/unenv/dist/runtime/node/internal/process/process.mjs
var Process = class _Process extends EventEmitter {
  static {
    __name(this, "Process");
  }
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  // --- event emitter ---
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  // --- stdio (lazy initializers) ---
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  // --- cwd ---
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  // --- dummy props and getters ---
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return `v${NODE_VERSION}`;
  }
  get versions() {
    return { node: NODE_VERSION };
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  // --- noop methods ---
  ref() {
  }
  unref() {
  }
  // --- unimplemented methods ---
  umask() {
    throw createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw createNotImplementedError("process.kill");
  }
  abort() {
    throw createNotImplementedError("process.abort");
  }
  dlopen() {
    throw createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw createNotImplementedError("process.openStdin");
  }
  assert() {
    throw createNotImplementedError("process.assert");
  }
  binding() {
    throw createNotImplementedError("process.binding");
  }
  // --- attached interfaces ---
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: /* @__PURE__ */ __name(() => 0, "rss") });
  // --- undefined props ---
  mainModule = void 0;
  domain = void 0;
  // optional
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  // internals
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var workerdProcess = getBuiltinModule("node:process");
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  // `nextTick` is available from workerd process v1
  nextTick: workerdProcess.nextTick
});
var { exit, features, platform } = workerdProcess;
var {
  _channel,
  _debugEnd,
  _debugProcess,
  _disconnect,
  _events,
  _eventsCount,
  _exiting,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _handleQueue,
  _kill,
  _linkedBinding,
  _maxListeners,
  _pendingMessage,
  _preload_modules,
  _rawDebug,
  _send,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  arch,
  argv,
  argv0,
  assert: assert2,
  availableMemory,
  binding,
  channel,
  chdir,
  config,
  connected,
  constrainedMemory,
  cpuUsage,
  cwd,
  debugPort,
  disconnect,
  dlopen,
  domain,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exitCode,
  finalization,
  getActiveResourcesInfo,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getMaxListeners,
  getuid,
  hasUncaughtExceptionCaptureCallback,
  hrtime: hrtime3,
  initgroups,
  kill,
  listenerCount,
  listeners,
  loadEnvFile,
  mainModule,
  memoryUsage,
  moduleLoadList,
  nextTick,
  off,
  on,
  once,
  openStdin,
  permission,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  reallyExit,
  ref,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  send,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setMaxListeners,
  setSourceMapsEnabled,
  setuid,
  setUncaughtExceptionCaptureCallback,
  sourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  throwDeprecation,
  title,
  traceDeprecation,
  umask,
  unref,
  uptime,
  version,
  versions
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
globalThis.process = process_default;

// api/_lib.js
var REPO = "nabd-allugha/nabd-allugha.github.io";
var BRANCH = "reviews-data";
var FILE = "reviews.json";
var MAX_ITEMS = 400;
var ORIGINS = ["https://nabd-allugha.github.io", "https://nabd-allugha.pages.dev"];
function cors(origin) {
  const ok = ORIGINS.includes(origin) ? origin : ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": ok,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
__name(cors, "cors");
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, cors(origin))
  });
}
__name(json, "json");
function preflight(origin) {
  return new Response(null, { status: 204, headers: cors(origin) });
}
__name(preflight, "preflight");
var b64enc = /* @__PURE__ */ __name((str) => {
  const b = new TextEncoder().encode(str);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}, "b64enc");
var b64dec = /* @__PURE__ */ __name((s) => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, "")), (c) => c.charCodeAt(0))), "b64dec");
function ghHeaders(env2) {
  return {
    "Authorization": "Bearer " + env2.GITHUB_TOKEN,
    "Accept": "application/vnd.github+json",
    "User-Agent": "nabd-allugha-reviews",
    "X-GitHub-Api-Version": "2022-11-28"
  };
}
__name(ghHeaders, "ghHeaders");
async function readAll(env2) {
  if (!env2.GITHUB_TOKEN) {
    const r2 = await fetch("https://raw.githubusercontent.com/" + REPO + "/" + BRANCH + "/" + FILE + "?t=" + Date.now(), { cf: { cacheTtl: 0 } });
    if (!r2.ok) return { items: [], archive: [], sha: null };
    const j2 = await r2.json();
    return {
      items: Array.isArray(j2.items) ? j2.items : [],
      archive: Array.isArray(j2.archive) ? j2.archive : [],
      sha: null
    };
  }
  const r = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + FILE + "?ref=" + BRANCH, { headers: ghHeaders(env2) });
  if (r.status === 404) return { items: [], archive: [], sha: null };
  if (!r.ok) throw new Error("gh read " + r.status);
  const j = await r.json();
  let data = { items: [] };
  try {
    data = JSON.parse(b64dec(j.content));
  } catch (e) {
    data = { items: [] };
  }
  return {
    items: Array.isArray(data.items) ? data.items : [],
    archive: Array.isArray(data.archive) ? data.archive : [],
    sha: j.sha
  };
}
__name(readAll, "readAll");
async function writeAll(env2, items, sha, message, archive) {
  const body = {
    message: message || "reviews: update",
    content: b64enc(JSON.stringify({ items, archive: Array.isArray(archive) ? archive : [] }, null, 1)),
    branch: BRANCH
  };
  if (sha) body.sha = sha;
  const r = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + FILE, {
    method: "PUT",
    headers: ghHeaders(env2),
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error("gh write " + r.status + " " + (await r.text()).slice(0, 200));
  return true;
}
__name(writeAll, "writeAll");
async function mutate(env2, fn, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { items, archive, sha } = await readAll(env2);
    const out = fn(items, archive);
    if (!out || out.done === false) return out;
    try {
      await writeAll(env2, out.items, sha, message, out.archive !== void 0 ? out.archive : archive);
      return out;
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 300));
    }
  }
}
__name(mutate, "mutate");
function clean(s, max) {
  return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}
__name(clean, "clean");
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
__name(newId, "newId");
async function readJson(env2, file) {
  if (!env2.GITHUB_TOKEN) return { doc: null, sha: null };
  const r = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + file + "?ref=" + BRANCH, { headers: ghHeaders(env2) });
  if (r.status === 404) return { doc: null, sha: null };
  if (!r.ok) throw new Error("gh read " + r.status);
  const j = await r.json();
  let doc = null;
  try {
    doc = JSON.parse(b64dec(j.content));
  } catch (e) {
    doc = null;
  }
  return { doc, sha: j.sha };
}
__name(readJson, "readJson");
async function writeJson(env2, file, doc, sha, message) {
  const body = {
    message: message || "content: update",
    content: b64enc(JSON.stringify(doc, null, 1)),
    branch: BRANCH
  };
  if (sha) body.sha = sha;
  const r = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + file, {
    method: "PUT",
    headers: ghHeaders(env2),
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error("gh write " + r.status);
  return true;
}
__name(writeJson, "writeJson");

// api/admin.js
var TTL = 90 * 24 * 3600 * 1e3;
var HIST_MAX = 10;
function b64url(s) {
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(b64url, "b64url");
function unb64url(s) {
  return atob(s.replace(/-/g, "+").replace(/_/g, "/"));
}
__name(unb64url, "unb64url");
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(hmac, "hmac");
async function checkPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 4) return false;
  const iter = parseInt(parts[1], 10), salt = parts[2], want = parts[3];
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(password || "")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: iter, hash: "SHA-256" },
    key,
    256
  );
  const got = btoa(String.fromCharCode(...new Uint8Array(bits)));
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}
__name(checkPassword, "checkPassword");
async function auth(request, env2) {
  const h = request.headers.get("Authorization") || "";
  const tok = h.replace(/^Bearer\s+/i, "");
  const dot = tok.lastIndexOf(".");
  if (dot < 1) return false;
  const payload = tok.slice(0, dot), sig = tok.slice(dot + 1);
  const want = await hmac(env2.ADMIN_SECRET || "x", payload);
  if (want !== sig) return false;
  try {
    const j = JSON.parse(unb64url(payload));
    return j && j.exp > Date.now();
  } catch (e) {
    return false;
  }
}
__name(auth, "auth");
function hist(p) {
  if (Array.isArray(p)) return p.filter((x) => x && typeof x === "object");
  if (p && typeof p === "object") return [p];
  return [];
}
__name(hist, "hist");
async function onRequestOptions({ request }) {
  return preflight(request.headers.get("Origin"));
}
__name(onRequestOptions, "onRequestOptions");
async function onRequestPost(ctx) {
  try {
    return await handle(ctx);
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: "server_error" }), { status: 500, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": ctx.request.headers.get("Origin") || "*" } });
  }
}
__name(onRequestPost, "onRequestPost");
async function handle({ request, env: env2 }) {
  const origin = request.headers.get("Origin");
  let b;
  try {
    b = await request.json();
  } catch (e) {
    return json({ ok: false, error: "bad_json" }, 400, origin);
  }
  const action = b.action;
  if (action === "login") {
    if (!env2.ADMIN_HASH) return json({ ok: false, error: "no_admin" }, 500, origin);
    const ok = await checkPassword(b.password, env2.ADMIN_HASH);
    if (!ok) {
      await new Promise((r) => setTimeout(r, 400));
      return json({ ok: false, error: "bad_password" }, 401, origin);
    }
    const payload = b64url(JSON.stringify({ r: "admin", exp: Date.now() + TTL }));
    const sig = await hmac(env2.ADMIN_SECRET || "x", payload);
    return json({ ok: true, token: payload + "." + sig }, 200, origin);
  }
  if (!await auth(request, env2)) return json({ ok: false, error: "unauthorized" }, 401, origin);
  if (action === "list") {
    try {
      const { items, archive } = await readAll(env2);
      const sorted = items.slice().sort((a, c) => (c.ts || 0) - (a.ts || 0));
      const arch2 = archive.slice().sort((a, c) => (c.deletedAt || 0) - (a.deletedAt || 0)).slice(0, 50);
      const published = sorted.filter((x) => x && x.approved !== false).length;
      return json({
        ok: true,
        items: sorted,
        archive: arch2,
        counts: { total: sorted.length, published, hidden: sorted.length - published, archived: archive.length }
      }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "read_failed" }, 503, origin);
    }
  }
  if (action === "approve") {
    const id = clean(b.id, 40);
    const approved = b.approved !== false;
    if (!id) return json({ ok: false, error: "no_id" }, 400, origin);
    try {
      const out = await mutate(env2, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].approved = approved;
        items[i].hiddenAt = approved ? null : Date.now();
        return { items, archive, item: items[i] };
      }, approved ? "reviews: show" : "reviews: hide");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "reply") {
    const id = clean(b.id, 40), text = clean(b.text, 600);
    if (!id) return json({ ok: false, error: "no_id" }, 400, origin);
    if (!text) return json({ ok: false, error: "no_text" }, 400, origin);
    try {
      const out = await mutate(env2, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].reply = { text, ts: Date.now() };
        return { items, archive, item: items[i] };
      }, "reviews: reply");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "unreply") {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env2, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].reply = null;
        return { items, archive, item: items[i] };
      }, "reviews: unreply");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "delete") {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env2, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        const gone = items.splice(i, 1)[0];
        gone.deletedAt = Date.now();
        const arch2 = [gone].concat(archive).slice(0, MAX_ITEMS);
        return { items, archive: arch2, deleted: id };
      }, "reviews: delete");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, deleted: id }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "purge") {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env2, (items, archive) => {
        const i = archive.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        archive.splice(i, 1);
        return { items, archive, purged: id };
      }, "reviews: purge");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, purged: id }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "comment-save") {
    const text = clean(b.text, 600);
    const id = clean(b.id, 40);
    if (!text || text.length < 3) return json({ ok: false, error: "text_short" }, 400, origin);
    try {
      const out = await mutate(env2, (items, archive) => {
        if (id) {
          const it2 = items.find((x) => x.id === id && x.teacher === true);
          if (!it2) return { done: false };
          it2.text = text;
          it2.ts = Date.now();
          return { items, archive, item: it2 };
        }
        const it = { id: newId(), teacher: true, name: "\u0627\u0644\u0623\u0633\u062A\u0627\u0630 \u062A\u0645\u064A\u0645 \u0639\u0628\u062F\u0627\u0644\u062A\u0648\u0627\u0628", stars: 5, text, ts: Date.now(), approved: true, reply: null };
        return { items: [it].concat(items), archive, item: it };
      }, "reviews: comment");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "featured") {
    const id = clean(b.id, 40);
    const on2 = b.featured !== false;
    try {
      const out = await mutate(env2, (items, archive) => {
        const it = items.find((x) => x.id === id);
        if (!it) return { done: false };
        if (on2) it.featured = true;
        else delete it.featured;
        return { items, archive, item: it };
      }, "reviews: featured");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "restore") {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env2, (items, archive) => {
        const i = archive.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        const back = archive.splice(i, 1)[0];
        delete back.deletedAt;
        const next = [back].concat(items).slice(0, MAX_ITEMS);
        return { items: next, archive, restored: id };
      }, "reviews: restore");
      if (!out || out.done === false) return json({ ok: false, error: "not_found" }, 404, origin);
      return json({ ok: true, restored: id }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  if (action === "content-get") {
    try {
      const { doc } = await readJson(env2, "content.json");
      const h = hist(doc && doc.prev);
      return json({ ok: true, v: doc && doc.v || 0, doc: doc && doc.doc || null, undoSteps: h.length }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "read_failed" }, 503, origin);
    }
  }
  if (action === "content-save" || action === "content-undo") {
    try {
      const cur = await readJson(env2, "content.json");
      const curDoc = cur.doc && cur.doc.doc || null;
      const history = hist(cur.doc && cur.doc.prev);
      let next = null, newHist = history;
      if (action === "content-save") {
        const d = b.doc;
        if (!d || typeof d !== "object") return json({ ok: false, error: "bad_doc" }, 400, origin);
        const banner = d.banner || {};
        const bks = Array.isArray(d.booklets) ? d.booklets.slice(0, 30) : [];
        next = {
          banner: {
            show: banner.show !== false,
            title: clean(banner.title, 60),
            line: clean(banner.line, 140)
          },
          teacherWord: { text: clean(d.teacherWord && d.teacherWord.text || "", 600) },
          booklets: bks.map(function(x) {
            return {
              id: clean(x.id, 40).replace(/[^a-zA-Z0-9_-]/g, "") || "bk" + Date.now(),
              show: x.show !== false,
              title: clean(x.title, 90),
              subtitle: clean(x.subtitle, 60),
              points: (Array.isArray(x.points) ? x.points : []).slice(0, 12).map(function(p) {
                return clean(p, 160);
              }).filter(Boolean),
              priceWithout: clean(x.priceWithout, 40),
              priceWith: clean(x.priceWith, 40),
              cover: clean(x.cover, 300),
              pdf: clean(x.pdf, 300)
            };
          })
        };
        const had = curDoc && Array.isArray(curDoc.booklets) ? curDoc.booklets.length : 0;
        if (had && !next.booklets.length && b.force !== true) {
          return json({ ok: false, error: "empty_booklets", had }, 409, origin);
        }
        newHist = curDoc ? [curDoc].concat(history).slice(0, HIST_MAX) : history;
      } else {
        if (!history.length) return json({ ok: false, error: "nothing_to_undo" }, 400, origin);
        next = history[0];
        newHist = history.slice(1);
      }
      const payload = { v: Date.now(), doc: next, prev: newHist };
      await writeJson(env2, "content.json", payload, cur.sha, action === "content-save" ? "content: save" : "content: undo");
      return json({ ok: true, v: payload.v, doc: payload.doc, undoSteps: newHist.length }, 200, origin);
    } catch (e) {
      return json({ ok: false, error: "write_failed" }, 503, origin);
    }
  }
  return json({ ok: false, error: "unknown_action" }, 400, origin);
}
__name(handle, "handle");

// api/content.js
async function onRequestOptions2({ request }) {
  return preflight(request.headers.get("Origin"));
}
__name(onRequestOptions2, "onRequestOptions");
async function onRequestGet({ request, env: env2 }) {
  const origin = request.headers.get("Origin");
  try {
    const { doc } = await readJson(env2, "content.json");
    const body = doc && doc.doc ? { v: doc.v || 0, doc: doc.doc } : { v: 0, doc: null };
    return json(body, 200, origin);
  } catch (e) {
    return json({ v: 0, doc: null }, 200, origin);
  }
}
__name(onRequestGet, "onRequestGet");

// api/reviews.js
async function onRequestOptions3({ request }) {
  return preflight(request.headers.get("Origin"));
}
__name(onRequestOptions3, "onRequestOptions");
async function onRequestGet2({ request, env: env2 }) {
  const origin = request.headers.get("Origin");
  try {
    const { items } = await readAll(env2);
    const pub = items.filter((x) => x && x.approved !== false).sort((a, b) => (b.ts || 0) - (a.ts || 0)).map((x) => ({ id: x.id, name: x.name || "", stars: x.stars | 0, text: x.text || "", ts: x.ts || 0, reply: x.reply || null, featured: x.featured === true, teacher: x.teacher === true }));
    return json({ ok: true, count: pub.length, items: pub }, 200, origin);
  } catch (e) {
    return json({ ok: false, error: "read_failed" }, 503, origin);
  }
}
__name(onRequestGet2, "onRequestGet");
async function onRequestPost2({ request, env: env2 }) {
  const origin = request.headers.get("Origin");
  let b;
  try {
    b = await request.json();
  } catch (e) {
    return json({ ok: false, error: "bad_json" }, 400, origin);
  }
  const name = clean(b.name, 40);
  const text = clean(b.text, 600);
  const stars = parseInt(b.stars, 10);
  if (!text || text.length < 3) return json({ ok: false, error: "text_short" }, 400, origin);
  if (!(stars >= 1 && stars <= 5)) return json({ ok: false, error: "stars_range" }, 400, origin);
  if (b.hp) return json({ ok: false, error: "rejected" }, 400, origin);
  const norm = /* @__PURE__ */ __name((t) => String(t || "").replace(/\s+/g, " ").trim(), "norm");
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const item = { id: newId(), name: name || "\u0637\u0627\u0644\u0628", stars, text, ts: Date.now(), approved: true, reply: null };
  try {
    const { items: cur } = await readAll(env2);
    const dup = (cur || []).some((x) => x && norm(x.text) === norm(text) && Date.now() - (x.ts || 0) < 10 * 60 * 1e3);
    if (dup) return json({ ok: false, error: "duplicate" }, 409, origin);
  } catch (e) {
  }
  if (ip) item.ip = ip.slice(0, 8);
  try {
    await mutate(env2, (items, archive) => {
      const next = [item].concat(items);
      const over = next.splice(MAX_ITEMS);
      const arch2 = over.concat(archive).slice(0, MAX_ITEMS);
      return { items: next, archive: arch2, item };
    }, "reviews: add");
    return json({ ok: true, item }, 201, origin);
  } catch (e) {
    return json({ ok: false, error: "write_failed" }, 503, origin);
  }
}
__name(onRequestPost2, "onRequestPost");

// ../.wrangler/tmp/pages-4ONCER/functionsRoutes-0.5943986718813883.mjs
var routes = [
  {
    routePath: "/api/admin",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions]
  },
  {
    routePath: "/api/admin",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/content",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/api/content",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions2]
  },
  {
    routePath: "/api/reviews",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/api/reviews",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions3]
  },
  {
    routePath: "/api/reviews",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  }
];

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count3 = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count3--;
          if (count3 === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count3++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count3)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../../home/sandbox/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env2, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context2 = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env: env2,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context2);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error3) {
      if (isFailOpen) {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error3;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
