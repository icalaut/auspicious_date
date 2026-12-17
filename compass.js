(function (root) {
  "use strict";

  const mountains = root.Tongshu.MOUNTAINS;
  const rings = [
    { name: "地盤正針", offset: 0, inner: 78, outer: 106 },
    { name: "人盤中針", offset: -7.5, inner: 106, outer: 133 },
    { name: "天盤縫針", offset: 7.5, inner: 133, outer: 160 }
  ];
  const normalize = (value) => {
    const result = value % 360;
    return result === 0 ? 0 : result < 0 ? result + 360 : result;
  };
  const mountainAt = (heading, offset = 0) =>
    mountains[Math.floor(normalize(heading - offset + 7.5) / 15)];

  function directionForHeading(heading) {
    if (!Number.isFinite(heading) || heading < 0 || heading > 360) throw new Error("羅盤讀數無效。");
    const facingDegree = normalize(Math.round(normalize(heading) * 100) / 100);
    const sittingDegree = normalize(facingDegree + 180);
    const sitting = mountainAt(sittingDegree);
    const facing = mountainAt(facingDegree);
    return { facingDegree, sittingDegree, sitting, facing };
  }

  function headingFromEvent(event) {
    if (Number.isFinite(event.webkitCompassHeading)) {
      if (event.webkitCompassHeading < 0 || event.webkitCompassHeading > 360
          || (Number.isFinite(event.webkitCompassAccuracy) && event.webkitCompassAccuracy < 0)) return null;
      return normalize(event.webkitCompassHeading);
    }
    if (Number.isFinite(event.alpha) && event.alpha >= 0 && event.alpha <= 360
        && (event.absolute === true || event.type === "deviceorientationabsolute")) {
      return normalize(360 - event.alpha);
    }
    return null;
  }

  function renderDial(dial) {
    const ns = "http://www.w3.org/2000/svg";
    function shape(tag, attributes, text, parent = wheel) {
      const node = document.createElementNS(ns, tag);
      node.setAttribute("aria-hidden", "true");
      for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
      if (text !== undefined) node.textContent = text;
      parent.append(node);
      return node;
    }
    function point(degrees, radius) {
      const angle = degrees * Math.PI / 180;
      return [200 + Math.sin(angle) * radius, 200 - Math.cos(angle) * radius];
    }
    dial.replaceChildren();
    const wheel = document.createElementNS(ns, "g");
    wheel.setAttribute("aria-hidden", "true");
    wheel.setAttribute("class", "compass-wheel");
    dial.append(wheel);
    [160, 133, 106, 78].forEach((radius, index) =>
      shape("circle", { cx: 200, cy: 200, r: radius, class: `compass-band compass-band-${index}` }));
    [78, 106, 133, 160, 166, 192].forEach((radius) =>
      shape("circle", { cx: 200, cy: 200, r: radius, class: "compass-circle" }));
    rings.forEach((ring) => {
      mountains.forEach((mountain, index) => {
        const [x1, y1] = point(index * 15 + ring.offset - 7.5, ring.inner);
        const [x2, y2] = point(index * 15 + ring.offset - 7.5, ring.outer);
        shape("line", { x1, y1, x2, y2, class: "compass-line" });
        const [x, y] = point(index * 15 + ring.offset, (ring.inner + ring.outer) / 2);
        shape("text", { x, y, class: "compass-mountain", "data-ring": ring.name,
          transform: `rotate(${index * 15 + ring.offset} ${x} ${y})` }, mountain);
      });
    });
    for (let degree = 0; degree < 360; degree++) {
      const [x1, y1] = point(degree, 166);
      const [x2, y2] = point(degree, degree % 10 === 0 ? 174 : degree % 5 === 0 ? 171 : 169);
      shape("line", { x1, y1, x2, y2, class: "compass-line" });
      if (degree % 30 === 0) {
        const [x, y] = point(degree, 182);
        shape("text", { x, y, class: "compass-degree",
          transform: `rotate(${degree} ${x} ${y})` }, String(degree));
      }
    }
    [..."坎艮震巽離坤兌乾"].forEach((trigram, index) => {
      const degrees = index * 45;
      const [x, y] = point(degrees, 65);
      shape("text", { x, y, class: "compass-trigram",
        transform: `rotate(${degrees} ${x} ${y})` }, trigram);
      const [symbolX, symbolY] = point(degrees, 46);
      shape("text", { x: symbolX, y: symbolY, class: "compass-trigram-symbol",
        transform: `rotate(${degrees} ${symbolX} ${symbolY})` }, [..."☵☶☳☴☲☷☱☰"][index]);
    });
    shape("circle", { cx: 200, cy: 200, r: 26, class: "compass-hub" });
    shape("line", { x1: 200, y1: 5, x2: 200, y2: 395, class: "compass-crosshair" }, undefined, dial);
    shape("line", { x1: 5, y1: 200, x2: 395, y2: 200, class: "compass-crosshair" }, undefined, dial);
    shape("path", { d: "M 200 5 L 194 17 L 206 17 Z", class: "compass-pointer" }, undefined, dial);
    shape("circle", { cx: 200, cy: 200, r: 4, class: "compass-center" }, undefined, dial);
    return wheel;
  }

  function init(onConfirm) {
    const widget = document.getElementById("compass");
    const dial = document.getElementById("compass-dial");
    const start = document.getElementById("compass-start");
    const confirm = document.getElementById("compass-confirm");
    const headingText = document.getElementById("compass-heading");
    const sittingText = document.getElementById("compass-sitting");
    const accuracyText = document.getElementById("compass-accuracy");
    const directionText = document.getElementById("compass-direction");
    const ringText = document.getElementById("compass-rings");
    const status = document.getElementById("compass-status");
    const wheel = renderDial(dial);
    let active = false, current = null, timer = null, requestId = 0;

    function stop() {
      root.removeEventListener("deviceorientation", onOrientation);
      root.removeEventListener("deviceorientationabsolute", onOrientation);
      if (timer !== null) root.clearTimeout(timer);
      timer = null;
      active = false;
      current = null;
      confirm.disabled = true;
      start.disabled = false;
      start.textContent = "啟動";
    }
    function clearReading() {
      headingText.textContent = "--.-°";
      sittingText.textContent = "--.-°";
      accuracyText.textContent = "設備精度：尚無讀數";
      directionText.textContent = "等待羅盤讀數";
      ringText.textContent = "三盤山位：尚無讀數";
      dial.setAttribute("aria-label", "三合羅盤，北方朝上");
      wheel.removeAttribute("transform");
    }
    function onOrientation(event) {
      if (!active) return;
      const heading = headingFromEvent(event);
      if (heading === null) {
        if (Number.isFinite(event.webkitCompassHeading) && Number.isFinite(event.webkitCompassAccuracy)
            && event.webkitCompassAccuracy < 0) {
          current = null;
          confirm.disabled = true;
          clearReading();
          status.textContent = "羅盤精度不足；請校準裝置並重新讀取。";
        }
        return;
      }
      if ((Number.isFinite(event.beta) && Math.abs(event.beta) > 30)
          || (Number.isFinite(event.gamma) && Math.abs(event.gamma) > 30)) {
        current = null;
        confirm.disabled = true;
        clearReading();
        status.textContent = "請將手機水平放置，然後讀取方向。";
        return;
      }
      if (timer !== null) root.clearTimeout(timer);
      timer = root.setTimeout(() => {
        stop();
        clearReading();
        status.textContent = "羅盤讀數已中斷；請重新啟動或手動輸入坐向。";
      }, 8000);
      current = directionForHeading(heading);
      headingText.textContent = `${current.facingDegree.toFixed(2)}°`;
      sittingText.textContent = `${current.sittingDegree.toFixed(2)}°`;
      accuracyText.textContent = Number.isFinite(event.webkitCompassAccuracy)
        ? `設備報告精度：±${event.webkitCompassAccuracy.toFixed(1)}°`
        : "設備未提供羅盤精度。";
      directionText.textContent = `${current.sitting}山 ${current.facing}向；坐山 ${current.sittingDegree.toFixed(2)}°`;
      ringText.textContent = rings.map((ring) =>
        `${ring.name}：${mountainAt(current.facingDegree, ring.offset)}`).join("；");
      wheel.setAttribute("transform", `rotate(${-current.facingDegree} 200 200)`);
      dial.setAttribute("aria-label", `三合羅盤，向首 ${current.facingDegree.toFixed(2)} 度，${current.sitting}山 ${current.facing}向`);
      confirm.disabled = false;
      const ready = "讀數已就緒，保持手機水平並按「確認並填入」。";
      if (status.textContent !== ready) status.textContent = ready;
    }
    start.addEventListener("click", async () => {
      stop();
      clearReading();
      const request = ++requestId;
      if (!root.isSecureContext) {
        status.textContent = "方向感測器需要安全的瀏覽器環境（HTTPS 或 localhost）；請手動輸入坐向。";
        return;
      }
      if (typeof root.DeviceOrientationEvent !== "function") {
        status.textContent = "此裝置或瀏覽器不支援方向感測器；請手動輸入坐向。";
        return;
      }
      start.disabled = true;
      status.textContent = "正在申請方向感測器權限。";
      try {
        if (typeof root.DeviceOrientationEvent.requestPermission === "function"
            && await root.DeviceOrientationEvent.requestPermission(true) !== "granted") {
          if (request === requestId) {
            stop();
            status.textContent = "未取得方向感測器權限；請允許權限或手動輸入坐向。";
          }
          return;
        }
      } catch (error) {
        console.error("無法啟動方向感測器。", error);
        if (request === requestId) {
          stop();
          status.textContent = "無法啟動方向感測器；請檢查瀏覽器權限或手動輸入坐向。";
        }
        return;
      }
      if (request !== requestId || !widget.open || document.hidden) return;
      active = true;
      root.addEventListener("deviceorientation", onOrientation);
      root.addEventListener("deviceorientationabsolute", onOrientation);
      status.textContent = "正在等待羅盤讀數，請將手機水平放置。";
      timer = root.setTimeout(() => {
        if (!current) {
          stop();
          status.textContent = "未收到可靠的羅盤讀數；請檢查裝置及權限，或手動輸入坐向。";
        }
      }, 8000);
    });
    confirm.addEventListener("click", () => {
      if (!current || !active) return;
      const direction = current;
      onConfirm(direction);
      stop();
      status.textContent = `已填入 ${direction.sitting}山 ${direction.facing}向，坐山 ${direction.sittingDegree.toFixed(2)}°。`;
    });
    widget.addEventListener("toggle", () => {
      if (widget.open) return;
      requestId++;
      stop();
      clearReading();
      status.textContent = "按「啟動」並允許方向感測器。";
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      requestId++;
      stop();
      clearReading();
      status.textContent = "羅盤已停止；返回後請重新啟動。";
    });
  }

  root.MountainCompass = { directionForHeading, headingFromEvent, init };
})(globalThis);
