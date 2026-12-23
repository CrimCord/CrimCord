/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

let style: HTMLStyleElement | undefined;

function toggle() {
    if (style) {
        style.remove();
        style = undefined;
        return;
    }
    style = document.head.appendChild(document.createElement("style"));
    style.textContent = 'nav[class*="guilds_"], [class*="membersWrap_"] { display: none !important; }';
}

function onKey(e: KeyboardEvent) {
    if (e.altKey && !e.ctrlKey && e.code === "KeyZ") {
        e.preventDefault();
        toggle();
    }
}

export default definePlugin({
    name: "CrimCordFocus",
    description: "Press Alt+Z to hide or show the server list and member list.",
    authors: [EquicordDevs.nobody],
    start() {
        document.addEventListener("keydown", onKey);
    },
    stop() {
        document.removeEventListener("keydown", onKey);
        style?.remove();
        style = undefined;
    }
});
