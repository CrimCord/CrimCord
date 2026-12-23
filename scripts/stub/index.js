const path = require("path");
const Module = require("module");

const resourcesDir = __dirname;
const originalApp = path.join(resourcesDir, "_app.asar");
const forkEntry = path.join(resourcesDir, "crimcord", "patcher.js");

try {
    require(forkEntry);
} catch (err) {
    console.error("[CrimCord] failed to load patcher, falling back:", err);
}

Module._load(originalApp, module, true);
