/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";

const GEMINI_HOST = "https://generativelanguage.googleapis.com";
const MODEL_RE = /^[a-zA-Z0-9._-]+$/;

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

export async function askGemini(
    _event: IpcMainInvokeEvent,
    apiKey: string,
    model: string,
    prompt: string,
): Promise<{ success: boolean; text: string }> {
    const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
    const cleanPrompt = typeof prompt === "string" ? prompt.trim() : "";
    const cleanModel = typeof model === "string" && MODEL_RE.test(model.trim())
        ? model.trim()
        : "gemini-helium";

    if (!cleanKey) {
        return { success: false, text: "Add your Gemini API key in CrimCordAi plugin settings first." };
    }

    if (!cleanPrompt || cleanPrompt.length > 8000) {
        return { success: false, text: "Prompt must be between 1 and 8000 characters." };
    }

    const url = new URL(
        `/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        GEMINI_HOST,
    );

    if (url.origin !== GEMINI_HOST) {
        return { success: false, text: "Invalid API endpoint." };
    }

    try {
        const res = await fetch(url.toString(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{ text: "You are the built-in AI assistant inside CrimCord. Keep answers concise and helpful for Discord." }],
                },
                contents: [{ role: "user", parts: [{ text: cleanPrompt }] }],
            }),
        });

        const data = (await res.json()) as GeminiResponse;

        if (!res.ok) {
            return { success: false, text: data.error?.message ?? `Gemini API returned HTTP ${res.status}.` };
        }

        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (!reply) {
            return { success: false, text: "Gemini returned an empty response." };
        }

        return { success: true, text: reply };
    } catch {
        return { success: false, text: "Could not reach the Gemini API. Check your key, model name, or internet connection." };
    }
}
