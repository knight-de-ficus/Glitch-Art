(() => {
  "use strict";

  const SELECTOR = ".Image-block-glitch";
  const XLINK_NS = "http://www.w3.org/1999/xlink";
  let defsRoot = null;
  let filterCounter = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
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
    const id = `image-block-glitch-${++filterCounter}`;

    const filter = document.createElementNS("http://www.w3.org/2000/svg", "filter");
    filter.setAttribute("id", id);
    filter.setAttribute("x", "-16%");
    filter.setAttribute("y", "-16%");
    filter.setAttribute("width", "132%");
    filter.setAttribute("height", "132%");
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

  function buildBlockMap(width, height, cols, rows, timeSec, seed, config, channelSeed) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);

    const ctx = canvas.getContext("2d");
    const cellW = width / cols;
    const cellH = height / rows;

    for (let by = 0; by < rows; by += 1) {
      for (let bx = 0; bx < cols; bx += 1) {
        const block = randomNoise(bx, by, seed + timeSec * 0.42 + channelSeed);
        const displaceNoise = Math.pow(block, 8.0) * Math.pow(block, 3.0);

        const blockLayer1U = Math.floor((bx + 0.5) * config.layer1U);
        const blockLayer1V = Math.floor((by + 0.5) * config.layer1V);
        const blockLayer2U = Math.floor((bx + 0.5) * config.layer2U);
        const blockLayer2V = Math.floor((by + 0.5) * config.layer2V);

        const lineNoise1 = Math.pow(
          randomNoise(blockLayer1U, blockLayer1V, seed + timeSec * 0.11 + channelSeed),
          config.layer1Intensity
        );
        const lineNoise2 = Math.pow(
          randomNoise(blockLayer2U, blockLayer2V, seed + timeSec * 0.17 + channelSeed),
          config.layer2Intensity
        );
        const rgbSplitNoise =
          Math.pow(randomNoise(5.1379 + timeSec * 0.15, 9.631 + bx + channelSeed, seed), 7.1) *
          config.rgbSplitIntensity;

        const lineNoise = lineNoise1 * lineNoise2 * config.offset - rgbSplitNoise;
        const strength = clamp((displaceNoise + lineNoise) * config.intensity, 0, 1.0);

        // feDisplacementMap 的中性值是 128，设置为 0 会产生负向位移。
        // 因此默认块使用 128 保持不偏移，仅少量触发块使用 0/255 偏移。
        const activeRate = clamp(0.01 + 0.07 * config.intensity, 0, 0.35);
        const gateNoise = randomNoise(bx + 21.17, by + 8.43, seed + timeSec * 0.19 + channelSeed);
        const active = gateNoise > 1 - activeRate && strength > 0.02;

        let gray = 128;
        if (active) {
          const dirNoise = randomNoise(bx + 31.7, by + 17.3, seed + timeSec * 0.27 + channelSeed);
          gray = dirNoise > 0.5 ? 255 : 0;
        }

        const x = Math.floor(bx * cellW);
        const y = Math.floor(by * cellH);
        const w = Math.ceil((bx + 1) * cellW) - x;
        const h = Math.ceil((by + 1) * cellH) - y;

        // R 通道承载水平位移，G 通道固定 128 作为垂直中性值（无垂直位移）。
        ctx.fillStyle = `rgb(${gray}, 128, 0)`;
        ctx.fillRect(x, y, Math.max(1, w), Math.max(1, h));
      }
    }

    return canvas.toDataURL("image/png");
  }

  class ImageBlockGlitch {
    constructor(root) {
      this.root = root;
      this.rafId = 0;
      this.lastFrameTime = 0;
      this.frameIntervalMs = 1000 / 12;
      this.seed = Math.random() * 1000;
      this.filterNodes = createFilter();
      this.resizeObserver = null;
    }

    readConfig() {
      const data = this.root.dataset;

      const cols = Math.round(
        resolveNumber([data.blockCols, data.cols, data.col], 12)
      );
      const rows = Math.round(
        resolveNumber([data.blockRows, data.rows, data.row], 10)
      );

      this.config = {
        cols: clamp(cols, 1, 320),
        rows: clamp(rows, 1, 320),
        intensity: clamp(resolveNumber([data.blockIntensity, data.glitchAmount], 1), 0, 4),
        shiftPx: clamp(resolveNumber([data.blockShift, data.glitchAmplitude], 20), 0, 120),
        frequency: clamp(resolveNumber([data.blockFrequency, data.glitchFrequency], 1), 0, 20),
        offset: resolveNumber([data.blockOffset], 1),
        layer1Intensity: resolveNumber([data.layer1Intensity], 7.5),
        layer2Intensity: resolveNumber([data.layer2Intensity], 5.2),
        rgbSplitIntensity: resolveNumber([data.rgbSplitIntensity], 0.3),
        layer1U: resolveNumber([data.blockLayer1U], 6),
        layer1V: resolveNumber([data.blockLayer1V], 6),
        layer2U: resolveNumber([data.blockLayer2U], 12),
        layer2V: resolveNumber([data.blockLayer2V], 9),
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

      const dataUrlG = buildBlockMap(
        width,
        height,
        this.config.cols,
        this.config.rows,
        timeSec,
        this.seed,
        this.config,
        7
      );
      const dataUrlB = buildBlockMap(
        width,
        height,
        this.config.cols,
        this.config.rows,
        timeSec,
        this.seed,
        this.config,
        13
      );

      this.filterNodes.mapG.setAttribute("href", dataUrlG);
      this.filterNodes.mapB.setAttribute("href", dataUrlB);
      this.filterNodes.mapG.setAttributeNS(XLINK_NS, "xlink:href", dataUrlG);
      this.filterNodes.mapB.setAttributeNS(XLINK_NS, "xlink:href", dataUrlB);
      this.filterNodes.displacedG.setAttribute("scale", (this.config.shiftPx * 2).toFixed(2));
      this.filterNodes.displacedB.setAttribute("scale", (-this.config.shiftPx * 2).toFixed(2));

      this.root.dataset.imageBlockGlitchReady = "true";
      this.root.style.setProperty("--image-block-filter", `url(#${this.filterNodes.id})`);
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
      const instance = new ImageBlockGlitch(root);
      instance.init();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();