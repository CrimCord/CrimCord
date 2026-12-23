/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { EquicordDevs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";

const logger = new Logger("CrimCordAi");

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

interface GeminiResponse {
    candidates?: Array<{
        content?: {
            parts?: Array<{
                text?: string;
            }>;
        };
    }>;
    error?: {
        message?: string;
    };
}

let activeController: AbortController | undefined;

async function askGemini(prompt: string): Promise<string> {
    const { apiKey, model } = settings.plain;
    if (!apiKey.trim()) {
        return "Add your Gemini API key in CrimCordAi plugin settings first.";
    }

    activeController?.abort();
    activeController = new AbortController();

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.trim() || "gemini-helium")}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: activeController.signal,
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{ text: "You are the built-in AI assistant inside CrimCord. Keep answers concise and helpful for Discord." }],
                },
                contents: [{ role: "user", parts: [{ text: prompt }] }],
            }),
        });

        const data = (await res.json()) as GeminiResponse;

        if (!res.ok) {
            return data.error?.message ?? `Gemini API returned HTTP ${res.status}.`;
        }

        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
        return reply?.trim() || "Gemini returned an empty response.";
    } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
            return "Request cancelled.";
        }
        logger.error("Failed to query Gemini API", err);
        return "Could not reach the Gemini API. Check your key, model name, or CSP settings.";
    } finally {
        activeController = undefined;
    }
}

export default definePlugin({
    name: "CrimCordAi",
    description: "Adds an /ai ask command powered by the Gemini API.",
    authors: [EquicordDevs.Nobody],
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

                const answer = await askGemini(prompt);
                const content = answer.length > 1900 ? `${answer.slice(0, 1900)}...` : answer;
                sendBotMessage(ctx.channel.id, { content });
            },
        },
    ],
    stop() {
        activeController?.abort();
        activeController = undefined;
    },
});
