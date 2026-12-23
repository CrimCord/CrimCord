import {
    addProfileBadge,
    BadgePosition,
    type ProfileBadge,
    removeProfileBadge,
} from "@api/Badges";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

export interface BadgeEntry {
    id: string;
    tooltip: string;
    iconSrc: string;
}

type BadgeRegistry = Record<string, BadgeEntry[]>;

const MAX_BADGES_PER_USER = 8;
const FETCH_TIMEOUT_MS = 8000;
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

const settings = definePluginSettings({
    badgesJson: {
        type: OptionType.STRING,
        description: 'JSON object mapping userId -> [{ "id", "tooltip", "iconSrc" }]',
        default: "{}",
    },
    remoteRegistryUrl: {
        type: OptionType.STRING,
        description: "Optional HTTPS JSON endpoint for CrimCord-only shared badges",
        default: "",
    },
    position: {
        type: OptionType.SELECT,
        description: "Where custom badges appear relative to built-in badges",
        options: [
            { label: "Start", value: BadgePosition.START, default: true },
            { label: "End", value: BadgePosition.END },
        ],
    },
});

function isSafeIconSrc(value: unknown): value is string {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    if (!trimmed) return false;

    const isHttps = /^https:\/\/[^\s"'<>]+$/i.test(trimmed);
    const isDataImage = /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed);
    return isHttps || isDataImage;
}

function sanitizeEntry(raw: unknown, fallbackIndex: number): BadgeEntry | null {
    if (!raw || typeof raw !== "object") return null;
    const obj = raw as Record<string, unknown>;

    const idRaw = typeof obj.id === "string" ? obj.id.trim() : `badge-${fallbackIndex}`;
    const id = idRaw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
    const tooltip = typeof obj.tooltip === "string" ? obj.tooltip.trim().slice(0, 80) : "";
    const iconSrc = isSafeIconSrc(obj.iconSrc) ? obj.iconSrc.trim() : "";

    if (!id || !tooltip || !iconSrc) return null;
    return { id, tooltip, iconSrc };
}

function parseRegistryJson(rawJson: string): BadgeRegistry {
    try {
        const parsed = JSON.parse(rawJson);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return {};
        }

        const out: BadgeRegistry = {};
        for (const [userId, entries] of Object.entries(parsed as Record<string, unknown>)) {
            const cleanUserId = userId.trim();
            if (!/^\d{15,22}$/.test(cleanUserId) || !Array.isArray(entries)) continue;

            const cleanEntries: BadgeEntry[] = [];
            for (let i = 0; i < entries.length && cleanEntries.length < MAX_BADGES_PER_USER; i++) {
                const entry = sanitizeEntry(entries[i], i);
                if (entry) cleanEntries.push(entry);
            }
            if (cleanEntries.length > 0) {
                out[cleanUserId] = cleanEntries;
            }
        }
        return out;
    } catch {
        return {};
    }
}

let remoteRegistry: BadgeRegistry = {};
let remoteEtag: string | null = null;
let refreshTimer: ReturnType<typeof setInterval> | null = null;
let activeController: AbortController | null = null;

function getMergedBadgesForUser(userId: string): BadgeEntry[] {
    const localRegistry = parseRegistryJson(settings.store.badgesJson);
    const merged = new Map<string, BadgeEntry>();

    for (const entry of remoteRegistry[userId] ?? []) {
        merged.set(entry.id, entry);
    }
    for (const entry of localRegistry[userId] ?? []) {
        // Local overrides remote if they share an id
        merged.set(entry.id, entry);
    }

    return Array.from(merged.values()).slice(0, MAX_BADGES_PER_USER);
}

async function fetchRemoteRegistry() {
    const url = settings.store.remoteRegistryUrl.trim();
    if (!url.startsWith("https://")) {
        remoteRegistry = {};
        remoteEtag = null;
        return;
    }

    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (remoteEtag) headers["If-None-Match"] = remoteEtag;

        const res = await fetch(url, {
            method: "GET",
            headers,
            signal: controller.signal,
            cache: "no-store",
        });

        if (res.status === 304) return;
        if (!res.ok) return;

        const text = await res.text();
        if (text.length > 512_000) return;

        remoteRegistry = parseRegistryJson(text);
        remoteEtag = res.headers.get("etag");
    } catch {
        // Keep last valid registry on timeout or network error
    } finally {
        clearTimeout(timeout);
        if (activeController === controller) {
            activeController = null;
        }
    }
}

const CrimCordProfileBadge: ProfileBadge = {
    get position() {
        return settings.store.position;
    },
    getBadges({ userId }) {
        const entries = getMergedBadgesForUser(userId);
        if (entries.length === 0) return [];

        return entries.map(entry => ({
            id: `crimcord-${userId}-${entry.id}`,
            description: entry.tooltip,
            iconSrc: entry.iconSrc,
            infoLabel: "CrimCord",
            props: {
                style: {
                    borderRadius: "50%",
                    objectFit: "contain",
                },
            },
        }));
    },
};

export default definePlugin({
    name: "CrimCordBadges",
    description: "Create custom local badges and load a CrimCord-only shared badge registry",
    authors: [{ name: "You", id: 0n }],
    settings,

    async start() {
        addProfileBadge(CrimCordProfileBadge);
        await fetchRemoteRegistry();

        refreshTimer = setInterval(() => {
            void fetchRemoteRegistry();
        }, REFRESH_INTERVAL_MS);
    },

    stop() {
        if (refreshTimer) {
            clearInterval(refreshTimer);
            refreshTimer = null;
        }
        activeController?.abort();
        activeController = null;
        remoteRegistry = {};
        remoteEtag = null;
        removeProfileBadge(CrimCordProfileBadge);
    },
});
