/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "CrimCordMock",
    description: "Send text in aLtErNaTiNg caps with /mock.",
    authors: [EquicordDevs.nobody],
    commands: [{
        name: "mock",
        description: "Send text in alternating caps.",
        inputType: ApplicationCommandInputType.BUILT_IN_TEXT,
        options: [{ name: "text", description: "Your text.", type: ApplicationCommandOptionType.STRING, required: true }],
        execute(args) {
            const content = [...findOption<string>(args, "text", "")]
                .map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase())
                .join("");
            return { content };
        }
    }]
});
