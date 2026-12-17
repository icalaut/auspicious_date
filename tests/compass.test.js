(function () {
  "use strict";
  const compass = globalThis.MountainCompass, search = globalThis.MoveInSearch, mountains = globalThis.Tongshu.MOUNTAINS;
  let count = 0;
  function equal(actual, expected, message) {
    count++;
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }
  function fails(fn, message) {
    count++;
    try { fn(); } catch (_) { return; }
    throw new Error(message);
  }
  equal(compass.directionForHeading(0), { facingDegree: 0, sittingDegree: 180, sitting: "午", facing: "子" }, "north-facing");
  equal(compass.directionForHeading(90), { facingDegree: 90, sittingDegree: 270, sitting: "酉", facing: "卯" }, "east-facing");
  equal(compass.directionForHeading(360), compass.directionForHeading(0), "360 wraps to north");
  fails(() => compass.directionForHeading(-1), "negative heading rejected");
  fails(() => compass.directionForHeading(NaN), "invalid heading rejected");
  for (let index = 0; index < 24; index++) {
    const center = index * 15;
    const lower = (center - 7.5 + 360) % 360;
    const upperInterior = (center + 7.49) % 360;
    const upper = (center + 7.5) % 360;
    equal(compass.directionForHeading(lower).facing, mountains[index], `mountain ${index} includes lower boundary`);
    equal(compass.directionForHeading(upperInterior).facing, mountains[index], `mountain ${index} includes upper interior`);
    equal(compass.directionForHeading(upper).facing, mountains[(index + 1) % 24], `mountain ${index} excludes upper boundary`);
    const direction = compass.directionForHeading(center);
    equal(direction.sitting, search.opposite(direction.facing), `mountain ${index} opposite sitting`);
    equal(search.houseDirection(direction.sitting, direction.sittingDegree).angle,
      direction.sittingDegree, `mountain ${index} measured angle is consistent`);
  }
  equal(compass.headingFromEvent({ webkitCompassHeading: 123.45, webkitCompassAccuracy: 5 }), 123.45, "iOS compass heading");
  equal(compass.headingFromEvent({ webkitCompassHeading: 90, webkitCompassAccuracy: -1 }), null, "unreliable iOS reading rejected");
  equal(compass.headingFromEvent({ type: "deviceorientationabsolute", alpha: 270 }), 90, "absolute alpha maps to east");
  equal(compass.headingFromEvent({ type: "deviceorientation", alpha: 270, absolute: true }), 90, "absolute orientation event");
  equal(compass.headingFromEvent({ type: "deviceorientation", alpha: 270, absolute: false }), null, "relative orientation rejected");
  equal(compass.headingFromEvent({ type: "deviceorientationabsolute", alpha: null }), null, "missing alpha rejected");

  function node() {
    return {
      attributes: {}, children: [], listeners: {}, textContent: "", disabled: false,
      setAttribute(name, value) { this.attributes[name] = String(value); },
      removeAttribute(name) { delete this.attributes[name]; },
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      addEventListener(name, callback) { this.listeners[name] = callback; }
    };
  }
  const ids = ["compass", "compass-dial", "compass-start", "compass-confirm", "compass-heading",
    "compass-sitting", "compass-accuracy", "compass-direction", "compass-rings", "compass-status"];
  const elements = Object.fromEntries(ids.map((id) => [id, node()]));
  elements.compass.open = true;
  const orientationListeners = {};
  globalThis.document = {
    hidden: false,
    getElementById: (id) => elements[id],
    createElementNS: () => node(),
    addEventListener() {}
  };
  globalThis.isSecureContext = true;
  globalThis.DeviceOrientationEvent = function () {};
  globalThis.addEventListener = (name, callback) => { orientationListeners[name] = callback; };
  globalThis.removeEventListener = (name) => { delete orientationListeners[name]; };
  globalThis.setTimeout = () => 1;
  globalThis.clearTimeout = () => {};
  let confirmed;
  compass.init((direction) => { confirmed = direction; });
  elements["compass-start"].listeners.click();
  const orientation = (heading, beta = 0) =>
    orientationListeners.deviceorientation({ webkitCompassHeading: heading, beta, gamma: 0 });
  const wheel = elements["compass-dial"].children[0];
  orientation(90);
  equal([wheel.attributes.transform, elements["compass-heading"].textContent, elements["compass-sitting"].textContent],
    ["rotate(-90 200 200)", "90.00°", "270.00°"], "dial and opposing readings follow east-facing heading");
  orientation(180);
  equal([wheel.attributes.transform, elements["compass-heading"].textContent, elements["compass-sitting"].textContent],
    ["rotate(-180 200 200)", "180.00°", "0.00°"], "dial and readings follow south-facing heading");
  orientation(90, 45);
  equal([wheel.attributes.transform, elements["compass-confirm"].disabled, elements["compass-sitting"].textContent],
    [undefined, true, "--.-°"], "tilt clears the dial and prevents confirmation");
  orientation(90);
  elements["compass-confirm"].listeners.click();
  equal(confirmed, { facingDegree: 90, sittingDegree: 270, sitting: "酉", facing: "卯" },
    "confirmation retains the measured house direction");
  print(`${count} compass checks passed`);
})();
