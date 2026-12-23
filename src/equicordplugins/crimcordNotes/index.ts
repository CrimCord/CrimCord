/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import * as DataStore from "@api/DataStore";
import { EquicordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

const text = (name: string) => ({ name, description: name, type: ApplicationCommandOptionType.STRING, required: true });

export default definePlugin({
    name: "CrimCordNotes",
    description: "Private notes for each channel, stored on your device.",
    authors: [EquicordDevs.nobody],
    commands: [{
        name: "note",
        description: "Private notes for each channel, stored on your device.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            { name: "save", description: "Save or replace an entry.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [text("name"), text("text")] },
            { name: "list", description: "Show saved entries.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [] },
            { name: "delete", description: "Delete an entry.", type: ApplicationCommandOptionType.SUB_COMMAND, options: [text("name")] },
        ],
        async execute(args, ctx) {
            const sub = args[0];
            const key = `CrimCordNotes:${ctx.channel.id}`;
            const items = await DataStore.get<Record<string, string>>(key) ?? {};
            const name = findOption<string>(sub.options ?? [], "name", "").trim();
            const reply = (content: string) => sendBotMessage(ctx.channel.id, { content });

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
