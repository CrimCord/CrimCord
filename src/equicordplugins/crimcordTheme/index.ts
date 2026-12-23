/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { EquicordDevs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

let style: HTMLStyleElement | undefined;

function apply() {
    if (!style) return;
    const value = settings.store.accent.trim();
    const accent = /^#[0-9a-f]{6}$/i.test(value) ? value : "#b3122e";
    style.textContent = `
        :root, .theme-dark, .theme-light {
            --brand-500: ${accent} !important;
            --brand-560: color-mix(in srgb, ${accent}, black 20%) !important;
            --background-brand: ${accent} !important;
            --control-brand-foreground: ${accent} !important;
            --text-link: color-mix(in srgb, ${accent}, white 35%) !important;
        }
        .theme-dark {
            --background-base-low: #170b0e !important;
            --background-base-lower: #12080a !important;
            --background-base-lowest: #0d0507 !important;
        }`;
}

const settings = definePluginSettings({
    accent: {
        type: OptionType.STRING,
        description: "Accent color as a hex code, like #b3122e.",
        default: "#b3122e",
        onChange: apply
    }
});

export default definePlugin({
    name: "CrimCordTheme",
    description: "A dark red CrimCord look with your own accent color.",
    authors: [EquicordDevs.nobody],
    settings,
    start() {
        style = document.head.appendChild(document.createElement("style"));
        apply();
    },
    stop() {
        style?.remove();
        style = undefined;
    }
});
