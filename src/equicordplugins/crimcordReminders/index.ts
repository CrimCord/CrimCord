/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";
import { showNotification } from "@api/Notifications";

const timers = new Set<ReturnType<typeof setTimeout>>();

export default definePlugin({
    name: "CrimCordReminders",
    description: "Set reminders with /remind. They are cleared if Discord restarts.",
    authors: [EquicordDevs.nobody],
    commands: [{
        name: "remind",
        description: "Remind yourself after some minutes.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            { name: "minutes", description: "Minutes from now (1 to 1440).", type: ApplicationCommandOptionType.INTEGER, required: true },
            { name: "text", description: "What to remind you about.", type: ApplicationCommandOptionType.STRING, required: true }
        ],
        execute(args, ctx) {
            const minutes = Math.min(1440, Math.max(1, Number(findOption(args, "minutes", 1))));
            const body = findOption<string>(args, "text", "");
            const timer = setTimeout(() => {
                timers.delete(timer);
                showNotification({ title: "CrimCord reminder", body });
            }, minutes * 60_000);
            timers.add(timer);
            sendBotMessage(ctx.channel.id, { content: `I'll remind you in ${minutes} min.` });
        }
    }],
    stop() {
        timers.forEach(clearTimeout);
        timers.clear();
    }
});
