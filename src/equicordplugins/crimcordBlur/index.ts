/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

function onKey(e: KeyboardEvent) {
    if (e.altKey && !e.ctrlKey && e.code === "KeyX") {
        e.preventDefault();
        const { style } = document.body;
        style.filter = style.filter ? "" : "blur(14px)";
    }
}

export default definePlugin({
    name: "CrimCordBlur",
    description: "Press Alt+X to blur or unblur the whole window.",
    authors: [EquicordDevs.nobody],
    start() {
        document.addEventListener("keydown", onKey);
    },
    stop() {
        document.removeEventListener("keydown", onKey);
        document.body.style.filter = "";
    }
});
