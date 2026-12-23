/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { EquicordDevs } from "@utils/constants";
import definePlugin, { OptionType, PluginNative } from "@utils/types";

const Native = VencordNative.pluginHelpers.CrimCordAi as PluginNative<
    typeof import("./native")
>;

const settings = definePluginSettings({
    apiKey: {
        type: OptionType.STRING,
        description: "Your Google AI Studio Gemini API key.",
        default: "",
        placeholder: "AIza...",
    },
    model: {
        type: OptionType.STRING,
        description: "Gemini model endpoint to use.",
        default: "gemini-helium",
    },
});

export default definePlugin({
    name: "CrimCordAi",
    description: "Adds an /ai ask command powered by the Gemini API.",
    authors: [EquicordDevs.nobody],
    settings,
    commands: [
        {
            name: "ai",
            description: "Ask CrimCord's built-in Gemini AI.",
            inputType: ApplicationCommandInputType.BUILT_IN,
            options: [
                {
                    name: "ask",
                    description: "Send a prompt to Gemini.",
                    type: ApplicationCommandOptionType.SUB_COMMAND,
                    options: [
                        {
                            name: "prompt",
                            description: "What do you want to ask?",
                            type: ApplicationCommandOptionType.STRING,
                            required: true,
                        },
                    ],
                },
            ],
            async execute(args, ctx) {
                const sub = args[0];
                if (sub?.name !== "ask" || !sub.options) return;

                const prompt = findOption<string>(sub.options, "prompt", "");
                if (!prompt.trim()) {
                    sendBotMessage(ctx.channel.id, { content: "Please enter a prompt." });
                    return;
                }

                const { apiKey, model } = settings.plain;
                const result = await Native.askGemini(apiKey, model, prompt);
                const content = result.text.length > 1900 ? `${result.text.slice(0, 1900)}...` : result.text;
                sendBotMessage(ctx.channel.id, { content });
            },
        },
    ],
});
