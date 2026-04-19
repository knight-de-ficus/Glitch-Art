(() => {
  "use strict";

  const SELECTOR = ".Line-block-glitch";
  const XLINK_NS = "http://www.w3.org/1999/xlink";
  let defsRoot = null;
  let filterCounter = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function saturate(value) {
    return clamp(value, 0, 1);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function trunc(value, levels) {
    const lv = Math.max(1e-4, levels);
    return Math.floor(value * lv) / lv;
  }

  function resolveNumber(values, fallback) {
    for (let i = 0; i < values.length; i += 1) {
      const raw = values[i];
      if (raw == null || raw === "") {
        continue;
      }
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
    return fallback;
  }

  function randomNoise(x, y, seed = 0) {
    const value = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
    return value - Math.floor(value);
  }

  function ensureSvgDefs() {
    if (defsRoot) {
      return defsRoot;
    }

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.overflow = "hidden";

    defsRoot = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    svg.appendChild(defsRoot);
    document.body.appendChild(svg);

    return defsRoot;
  }

  function createFilter() {
    const defs = ensureSvgDefs();
    const id = `line-block-glitch-${++filterCounter}`;

    const filter = document.createElementNS("http://www.w3.org/2000/svg", "filter");
    filter.setAttribute("id", id);
    filter.setAttribute("x", "-18%");
    filter.setAttribute("y", "-18%");
    filter.setAttribute("width", "136%");
    filter.setAttribute("height", "136%");
    filter.setAttribute("color-interpolation-filters", "sRGB");

    const mapG = document.createElementNS("http://www.w3.org/2000/svg", "feImage");
    mapG.setAttribute("preserveAspectRatio", "none");
    mapG.setAttribute("result", "mapG");

    const mapB = document.createElementNS("http://www.w3.org/2000/svg", "feImage");
    mapB.setAttribute("preserveAspectRatio", "none");
    mapB.setAttribute("result", "mapB");

    const displacedG = document.createElementNS("http://www.w3.org/2000/svg", "feDisplacementMap");
    displacedG.setAttribute("in", "SourceGraphic");
    displacedG.setAttribute("in2", "mapG");
    displacedG.setAttribute("xChannelSelector", "R");
    displacedG.setAttribute("yChannelSelector", "G");
    displacedG.setAttribute("scale", "0");
    displacedG.setAttribute("result", "gDisp");

    const displacedB = document.createElementNS("http://www.w3.org/2000/svg", "feDisplacementMap");
    displacedB.setAttribute("in", "SourceGraphic");
    displacedB.setAttribute("in2", "mapB");
    displacedB.setAttribute("xChannelSelector", "R");
    displacedB.setAttribute("yChannelSelector", "G");
    displacedB.setAttribute("scale", "0");
    displacedB.setAttribute("result", "bDisp");

    const red = document.createElementNS("http://www.w3.org/2000/svg", "feColorMatrix");
    red.setAttribute("in", "SourceGraphic");
    red.setAttribute("type", "matrix");
    red.setAttribute("values", "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0");
    red.setAttribute("result", "r");

    const green = document.createElementNS("http://www.w3.org/2000/svg", "feColorMatrix");
    green.setAttribute("in", "gDisp");
    green.setAttribute("type", "matrix");
    green.setAttribute("values", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0");
    green.setAttribute("result", "g");

    const blue = document.createElementNS("http://www.w3.org/2000/svg", "feColorMatrix");
    blue.setAttribute("in", "bDisp");
    blue.setAttribute("type", "matrix");
    blue.setAttribute("values", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0");
    blue.setAttribute("result", "b");

    const addRG = document.createElementNS("http://www.w3.org/2000/svg", "feComposite");
    addRG.setAttribute("in", "r");
    addRG.setAttribute("in2", "g");
    addRG.setAttribute("operator", "arithmetic");
    addRG.setAttribute("k1", "0");
    addRG.setAttribute("k2", "1");
    addRG.setAttribute("k3", "1");
    addRG.setAttribute("k4", "0");
    addRG.setAttribute("result", "rg");

    const addRGB = document.createElementNS("http://www.w3.org/2000/svg", "feComposite");
    addRGB.setAttribute("in", "rg");
    addRGB.setAttribute("in2", "b");
    addRGB.setAttribute("operator", "arithmetic");
    addRGB.setAttribute("k1", "0");
    addRGB.setAttribute("k2", "1");
    addRGB.setAttribute("k3", "1");
    addRGB.setAttribute("k4", "0");
    addRGB.setAttribute("result", "rgbAdd");

    const keepSourceAlpha = document.createElementNS("http://www.w3.org/2000/svg", "feComposite");
    keepSourceAlpha.setAttribute("in", "rgbAdd");
    keepSourceAlpha.setAttribute("in2", "SourceGraphic");
    keepSourceAlpha.setAttribute("operator", "in");

    filter.appendChild(mapG);
    filter.appendChild(mapB);
    filter.appendChild(displacedG);
    filter.appendChild(displacedB);
    filter.appendChild(red);
    filter.appendChild(green);
    filter.appendChild(blue);
    filter.appendChild(addRG);
    filter.appendChild(addRGB);
    filter.appendChild(keepSourceAlpha);
    defs.appendChild(filter);

    return { id, mapG, mapB, displacedG, displacedB };
  }

  function lineValue(uv, timeSec, seed, config, channelSeed) {
    const truncTime = trunc(timeSec, 4.0);
    const uvTrunc = randomNoise(trunc(uv, 8.0), 100.0 * truncTime, seed + channelSeed);

    const randomLevels = Math.max(1, 24.0 * Math.max(uvTrunc, 0.05));
    const uvRandomTrunc = 6.0 * trunc(timeSec, randomLevels);

    let blockLineRandom = 0.5 * randomNoise(
      trunc(uv + uvRandomTrunc, 8.0 * config.linesWidth),
      11.31,
      seed + channelSeed + 13
    );
    blockLineRandom += 0.5 * randomNoise(
      trunc(uv + uvRandomTrunc, 7.0),
      29.17,
      seed + channelSeed + 29
    );

    blockLineRandom = blockLineRandom * 2.0 - 1.0;
    blockLineRandom = Math.sign(blockLineRandom) * saturate((Math.abs(blockLineRandom) - config.amount) / 0.4);
    blockLineRandom = lerp(0, blockLineRandom, config.offset);

    return clamp(blockLineRandom * config.intensity, -1, 1);
  }

  function buildLineMap(width, height, timeSec, seed, config, channelSeed) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);

    const ctx = canvas.getContext("2d");
    const horizontal = config.angle !== "vertical";
    const stripCount = Math.max(2, Math.round(horizontal ? height : width));

    for (let i = 0; i < stripCount; i += 1) {
      const uv = (i + 0.5) / stripCount;
      const val = lineValue(uv, timeSec, seed, config, channelSeed);
      const channel = Math.round(128 + val * 127);
      const xGray = horizontal ? channel : 128;
      const yGray = horizontal ? 128 : channel;

      if (horizontal) {
        const y = i;
        ctx.fillStyle = `rgb(${xGray}, ${yGray}, 0)`;
        ctx.fillRect(0, y, width, 1);
      } else {
        const x = i;
        ctx.fillStyle = `rgb(${xGray}, ${yGray}, 0)`;
        ctx.fillRect(x, 0, 1, height);
      }
    }

    return canvas.toDataURL("image/png");
  }

  class LineBlockGlitch {
    constructor(root) {
      this.root = root;
      this.rafId = 0;
      this.lastFrameTime = 0;
      this.frameIntervalMs = 1000 / 18;
      this.seed = Math.random() * 1000;
      this.filterNodes = createFilter();
      this.resizeObserver = null;
    }

    readConfig() {
      const data = this.root.dataset;
      const rawAngle = (data.lineAngle || data.glitchAngle || "horizontal").toLowerCase();

      this.config = {
        intensity: clamp(resolveNumber([data.lineIntensity, data.glitchAmount], 1), 0, 4),
        shiftPx: clamp(resolveNumber([data.lineShift, data.glitchAmplitude], 12), 0, 120),
        frequency: clamp(resolveNumber([data.lineFrequency, data.glitchFrequency], 1), 0, 20),
        offset: clamp(resolveNumber([data.lineOffset], 1), 0, 2),
        amount: clamp(resolveNumber([data.lineAmount], 0.35), 0, 0.95),
        linesWidth: clamp(resolveNumber([data.lineWidth], 1), 0.25, 12),
        angle: rawAngle === "vertical" ? "vertical" : "horizontal",
      };
    }

    updateFilter(now) {
      if (!this.filterNodes) {
        return;
      }

      const rect = this.root.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const timeSec = now * 0.001 * this.config.frequency;

      const dataUrlG = buildLineMap(width, height, timeSec, this.seed, this.config, 7);
      const dataUrlB = buildLineMap(width, height, timeSec, this.seed, this.config, 13);

      this.filterNodes.mapG.setAttribute("href", dataUrlG);
      this.filterNodes.mapB.setAttribute("href", dataUrlB);
      this.filterNodes.mapG.setAttributeNS(XLINK_NS, "xlink:href", dataUrlG);
      this.filterNodes.mapB.setAttributeNS(XLINK_NS, "xlink:href", dataUrlB);
      this.filterNodes.displacedG.setAttribute("scale", (this.config.shiftPx * 2).toFixed(2));
      this.filterNodes.displacedB.setAttribute("scale", (-this.config.shiftPx * 2).toFixed(2));

      this.root.dataset.lineBlockGlitchReady = "true";
      this.root.style.setProperty("--line-block-filter", `url(#${this.filterNodes.id})`);
    }

    render(now) {
      if (now - this.lastFrameTime < this.frameIntervalMs) {
        this.rafId = requestAnimationFrame((nextNow) => this.render(nextNow));
        return;
      }
      this.lastFrameTime = now;

      this.readConfig();
      this.updateFilter(now);
      this.rafId = requestAnimationFrame((nextNow) => this.render(nextNow));
    }

    init() {
      this.readConfig();
      this.updateFilter(performance.now());
      this.rafId = requestAnimationFrame((now) => this.render(now));

      this.resizeObserver = new ResizeObserver(() => {
        this.updateFilter(performance.now());
      });
      this.resizeObserver.observe(this.root);
    }
  }

  function initAll() {
    const roots = document.querySelectorAll(SELECTOR);
    roots.forEach((root) => {
      const instance = new LineBlockGlitch(root);
      instance.init();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();
