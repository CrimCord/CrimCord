/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "CrimCordDice",
    description: "Roll dice with /roll.",
    authors: [EquicordDevs.nobody],
    commands: [{
        name: "roll",
        description: "Roll a die and send the result.",
        inputType: ApplicationCommandInputType.BUILT_IN_TEXT,
        options: [{ name: "sides", description: "Number of sides (default 6).", type: ApplicationCommandOptionType.INTEGER }],
        execute(args) {
            const sides = Math.max(2, Number(findOption(args, "sides", 6)));
            return { content: `🎲 I rolled **${Math.floor(Math.random() * sides) + 1}** (d${sides})` };
        }
    }]
});
