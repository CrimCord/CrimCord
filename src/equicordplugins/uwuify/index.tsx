/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

const KAOMOJIS = ["(・`ω´・)", ";;w;;", "owo", "UwU", ">w<", "^w^"];

const SKIP_RE = /(https?:\/\/\S+|```[\s\S]*?```|`[^`]+`|<a?:\w+:\d+>|<[@#][!&]?\d+>)/g;

function uwuifySegment(text: string): string {
    return text
        .replace(/[rl]/g, "w")
        .replace(/[RL]/g, "W")
        .replace(/n([aeiou])/g, "ny$1")
        .replace(/N([aeiou])/g, "Ny$1")
        .replace(/N([AEIOU])/g, "NY$1")
        .replace(/ove/g, "uv")
        .replace(/!+/g, () => ` ${KAOMOJIS[Math.floor(Math.random() * KAOMOJIS.length)]}`);
}

function uwuify(message: string): string {
    return message
        .split(SKIP_RE)
        .map((part, i) => (i % 2 === 1 ? part : uwuifySegment(part)))
        .join("");
}

export default definePlugin({
    name: "Uwuify",
    description: "Uwufies your outgoing messages so everyone sees them.",
    authors: [EquicordDevs.nobody],
    onBeforeMessageSend(_channelId, msg) {
        if (!msg.content || msg.content.startsWith("/")) return;
        msg.content = uwuify(msg.content);
    },
});
