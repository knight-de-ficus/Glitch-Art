(() => {
  "use strict";

  const SELECTOR = ".RGB-split-glitch";
  const MAX_SPLIT_PX = 24;
  let filterCounter = 0;
  let defsRoot = null;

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

  function createRgbSplitFilter() {
    const defs = ensureSvgDefs();
    const id = `rgb-split-glitch-${++filterCounter}`;
    const layerOpacity = 1;

    const filter = document.createElementNS("http://www.w3.org/2000/svg", "filter");
    filter.setAttribute("id", id);
    filter.setAttribute("x", "-12%");
    filter.setAttribute("y", "-12%");
    filter.setAttribute("width", "124%");
    filter.setAttribute("height", "124%");
    filter.setAttribute("color-interpolation-filters", "sRGB");

    const red = document.createElementNS("http://www.w3.org/2000/svg", "feColorMatrix");
    red.setAttribute("in", "SourceGraphic");
    red.setAttribute("type", "matrix");
    red.setAttribute(
      "values",
      `1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${layerOpacity} 0`
    );
    red.setAttribute("result", "r");

    const redOffset = document.createElementNS("http://www.w3.org/2000/svg", "feOffset");
    redOffset.setAttribute("in", "r");
    redOffset.setAttribute("dx", "0");
    redOffset.setAttribute("dy", "0");
    redOffset.setAttribute("result", "rOff");

    const green = document.createElementNS("http://www.w3.org/2000/svg", "feColorMatrix");
    green.setAttribute("in", "SourceGraphic");
    green.setAttribute("type", "matrix");
    green.setAttribute(
      "values",
      `0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 ${layerOpacity} 0`
    );
    green.setAttribute("result", "g");

    const blue = document.createElementNS("http://www.w3.org/2000/svg", "feColorMatrix");
    blue.setAttribute("in", "SourceGraphic");
    blue.setAttribute("type", "matrix");
    blue.setAttribute(
      "values",
      `0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 ${layerOpacity} 0`
    );
    blue.setAttribute("result", "b");

    const blueOffset = document.createElementNS("http://www.w3.org/2000/svg", "feOffset");
    blueOffset.setAttribute("in", "b");
    blueOffset.setAttribute("dx", "0");
    blueOffset.setAttribute("dy", "0");
    blueOffset.setAttribute("result", "bOff");

    const addRG = document.createElementNS("http://www.w3.org/2000/svg", "feComposite");
    addRG.setAttribute("in", "rOff");
    addRG.setAttribute("in2", "g");
    addRG.setAttribute("operator", "arithmetic");
    addRG.setAttribute("k1", "0");
    addRG.setAttribute("k2", "1");
    addRG.setAttribute("k3", "1");
    addRG.setAttribute("k4", "0");
    addRG.setAttribute("result", "rg");

    const addRGB = document.createElementNS("http://www.w3.org/2000/svg", "feComposite");
    addRGB.setAttribute("in", "rg");
    addRGB.setAttribute("in2", "bOff");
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

    filter.appendChild(red);
    filter.appendChild(redOffset);
    filter.appendChild(green);
    filter.appendChild(blue);
    filter.appendChild(blueOffset);
    filter.appendChild(addRG);
    filter.appendChild(addRGB);
    filter.appendChild(keepSourceAlpha);
    defs.appendChild(filter);

    return { id, redOffset, blueOffset };
  }

  function randomNoise(x, y) {
    const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function resolveNumber(value, fallback) {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function setupGlitch(element) {
    const intensity = resolveNumber(element.dataset.glitchIntensity, 0.08);
    const amplitude = resolveNumber(element.dataset.glitchAmplitude, 2.2);
    const amount = resolveNumber(element.dataset.glitchAmount, 1);
    const noiseWeight = resolveNumber(element.dataset.glitchNoiseWeight, 0.25);
    const { id, redOffset, blueOffset } = createRgbSplitFilter();

    element.style.setProperty("--glitch-filter", `url(#${id})`);
    element.dataset.glitchReady = "true";

    const startedAt = performance.now();

    function frame(now) {
      const timeX = (now - startedAt) * 0.001;

      let splitByWave = (1 + Math.sin(timeX * 6.0)) * 0.5;
      splitByWave *= 1 + Math.sin(timeX * 16.0) * 0.5;
      splitByWave *= 1 + Math.sin(timeX * 19.0) * 0.5;
      splitByWave *= 1 + Math.sin(timeX * 27.0) * 0.5;
      splitByWave = Math.pow(Math.max(splitByWave, 0), amplitude);
      splitByWave *= 0.05 * amount;

      const splitByNoise = intensity * randomNoise(timeX, 2);
      const splitAmount = splitByWave + splitByNoise * noiseWeight;

      const splitPx = Math.max(0, Math.min(splitAmount * MAX_SPLIT_PX, MAX_SPLIT_PX));
      const dim = Math.max(0.8, 1 - splitAmount * 0.35);

      redOffset.setAttribute("dx", splitPx.toFixed(4));
      blueOffset.setAttribute("dx", (-splitPx).toFixed(4));
      element.style.setProperty("--split-dim", dim.toFixed(4));

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function initAll() {
    const elements = document.querySelectorAll(SELECTOR);
    elements.forEach(setupGlitch);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();
