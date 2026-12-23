/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import * as DataStore from "@api/DataStore";
import { EquicordDevs } from "@utils/constants";
import { sendMessage } from "@utils/discord";
import definePlugin from "@utils/types";

const text = (name: string) => ({ name, description: name, type: ApplicationCommandOptionType.STRING, required: true });

export default definePlugin({
    name: "CrimCordTemplates",
    description: "Save messages you type often and send them.",
    authors: [EquicordDevs.nobody],
    commands: [{
        name: "template",
        description: "Save messages you type often and send them.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            { name: "save", description: "Save or replace an entry.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [text("name"), text("text")] },
            { name: "list", description: "Show saved entries.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [] },
            { name: "delete", description: "Delete an entry.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [text("name")] },
            { name: "use", description: "Send a saved template.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [text("name")] },
        ],
        async execute(args, ctx) {
            const sub = args[0];
            const key = "CrimCordTemplates";
            const items = await DataStore.get<Record<string, string>>(key) ?? {};
            const name = findOption<string>(sub.options ?? [], "name", "").trim();
            const reply = (content: string) => sendBotMessage(ctx.channel.id, { content });

                if (sub.name === "use") {
                    const text = items[name];
                    if (text) await sendMessage(ctx.channel.id, { content: text });
                    else reply("No template with that name.");
                    return;
                }
            if (sub.name === "save") {
                items[name] = findOption<string>(sub.options ?? [], "text", "");
                await DataStore.set(key, items);
                reply(`Saved **${name}**.`);
            } else if (sub.name === "delete") {
                delete items[name];
                await DataStore.set(key, items);
                reply(`Deleted **${name}**.`);
            } else {
                const list = Object.entries(items).map(([n, t]) => `**${n}**: ${t}`).join("\n");
                reply(list.slice(0, 1900) || "Nothing saved yet.");
            }
        }
    }]
});
